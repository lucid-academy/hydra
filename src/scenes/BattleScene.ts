// Battle screen: a board of hexes seen from a slant (a thick slab, as in Into the Breach) with the hydra in the middle.
// Runs the battle simulation in fixed ticks and draws it; taps and keys become commands to the simulation.
// The battle starts paused. Space / the Pause button stops and starts the ticks; orders can be given while paused.
// Controls: tap a head (or its card, or 1–9) to select it, then tap an enemy to make it attack.
// Skills: with one head selected, Q / W / E (or the skill buttons) pick a skill, then tap what it is aimed at.
// Several heads at once: Ctrl or Shift + tap on heads or cards (Shift + 1–9), or "All heads" (key A).
// With no head selected, tap a free hex to move the body there (right-click always moves it).
// The board is one painted surface (GAME_DESIGN.md §13) with a faint grid, reach is one line round the area,
// things stand on soft shadows, and torches light the board around them. In the battle for the lair, Broodlings
// fight beside the hydra; a boss (the Master of the Order) has his name and HP in the top bar.

import * as Phaser from 'phaser';
import { SCREEN } from '../scaling';
import {
  BODY_FOOT,
  FEET_BELOW_HEX_CENTER,
  HEX_COLUMN_WIDTH,
  HEX_ROW_HEIGHT,
  JAW_OVERLAP,
  JAW_OVERLAP_BY_CLASS,
  NECK_RING,
  TILE,
  TORCH_FLAME,
} from '../assets/battleArt';
import { battleTileKey, readPixels, tileVariant } from '../assets/terrainTiles';
import { GROUND_SHADING, groundTextureKey, paintBoard, rockTextureKey, variantKey } from '../assets/terrain';
import {
  applyCommand,
  autoResolve,
  battleResult,
  bodyDistance,
  boardHexes,
  canCauterize,
  cauterizeTicksFor,
  createBattle,
  enemyCan,
  hasStatus,
  dryingBrazier,
  isAcid,
  isClearOfMist,
  isOnBoard,
  skillCooldown,
  skillInSlot,
  stepBattle,
} from '../sim/battle';
import type { Ally, BattleEvent, BattleHead, BattleSetup, BattleState, Brazier, Enemy, HeadRecord, MistCloud, SkillAim, Walker } from '../sim/battle';
import { hexDistance, hexKey, hexToPixel, pixelToHex } from '../sim/hex';
import type { Hex, HexLayout } from '../sim/hex';
import { tileOn } from '../sim/turn';
import type { ShownLine } from '../sim/turn';
import { exposeBattleSummary, markReady } from '../testHooks';
import { Button } from '../ui/Button';
import { HeadCards } from '../ui/HeadCards';
import { SkillBar } from '../ui/SkillBar';
import { CodexPanel } from '../ui/CodexPanel';
import { discoverCombo, discoveredCombos } from '../ui/codexStore';
import { FONT } from '../ui/fonts';
import { heldLong, onKeyDown, wantsToAdd } from '../ui/keys';
import { color, getContext } from './context';
import { getRun, startNewRun } from './RunController';
import type { RunController } from './RunController';
import { hexEdges, hexOutlines, roundCorners } from './hexOutline';
import { playCue, setAmbience } from '../audio/SoundBoard';
import { FlameView } from './battleFlame';
import { GameMenu } from '../ui/GameMenu';
import { lineages } from './LineageKeeper';
import { LIGHT_TEXTURE, LIGHT_TEXTURE_SIZE, makeSoftTextures, MapLight, SHADOW_TEXTURE, SHADOW_TEXTURE_WIDTH } from './mapLight';
import type { Light } from './mapLight';
import { SceneKey } from './sceneKeys';
import { fitScreenCamera, useDensity } from './view';

/** Top bar above the board, panel with head cards below it. */
const ARENA_TOP = 16;
/** The Serpent's line over the battle (real time, so it reads the same at any battle speed). */
const SERPENT_LINE = { color: '#7fe0d6', inMs: 500, stayMs: 3200, outMs: 900 } as const;
const PANEL_TOP = 316;
/** Screen position of the board's middle hex, where the body starts. */
const LAYOUT: HexLayout = { columnWidth: HEX_COLUMN_WIDTH, rowHeight: HEX_ROW_HEIGHT, originX: 320, originY: 170 };
const SPEEDS = [1, 0.5] as const;
/** A battle on the surface: whether it is fought in mist or Exposed, in the top bar from here (screen units). */
const SURFACE_LINE_X = 352;
/** "The Flame keeps him standing" is said at most this often. */
const FLAME_KEEPS_EVERY_MS = 2500;
/** A boss's name in the top bar starts here, and his HP bar after it is this wide (screen units). */
const BOSS_BAR = { x: 112, width: 90 } as const;
/** The Menu button at the left end of the top bar. */
const MENU_BUTTON = { width: 36, height: 13, fontSize: '9px' } as const;
const DEFAULT_TEST_GROUP = 'burningDetail';
/** The skill buttons lie over the front edge of the board, in the middle (SkillBar is 372 wide). */
const SKILL_BAR = { x: 134, y: PANEL_TOP - 21 } as const;
/** A tap this close to a stump picks it (for skills aimed at stumps). */
const STUMP_TAP_RADIUS = 16;
/** Combo lines: one after another, each this long on screen. */
const COMBO_LINE_MS = 1300;
/** Statuses not called out over the human when they take hold (they come and go all the time). */
const QUIET_STATUSES = new Set(['soaked']);
/** After a combo the battle runs this many times slower for a moment, so the player can see it land. */
const COMBO_SLOWDOWN = 0.3;
const COMBO_SLOWDOWN_MS = 350;
/** A tap this close to the middle of a head (with its jaw) selects it (screen pixels). */
const HEAD_TAP_RADIUS = 18;
/** Soldier images: how far around their feet a tap still counts as tapping them. */
const SOLDIER_TAP = { halfWidth: 13, up: 38, down: 4 };
/** Necks are drawn as overlapping discs, one every few pixels, so long necks stay one smooth tube. */
const NECK_DISC_SPACING = 2.5;
/** How fast drawn heads follow where they should be (ms to cover most of the way). */
const HEAD_FOLLOW_MS = 90;
/** An attacking head lunges at its target for this long; its jaw opens and snaps shut in the same time. */
const HEAD_LUNGE_MS = 120;
/** How far the jaw opens in a bite: degrees it turns around its back end. */
const JAW_OPEN_DEGREES = 25;
/** A head that is hit jumps this many pixels away from the blow and comes back. */
const HEAD_RECOIL_PX = 3;
const HEAD_RECOIL_MS = 120;
/** How thick a neck is: its radius where it leaves the body and where it meets the head (screen pixels). */
const NECK_RADIUS = { body: 7.5, head: 5.5 } as const;
/**
 * A neck is drawn in layers of discs, colours taken from the body art: the dark net round its scales as the outline,
 * the bronze scales, a lit stripe on the upper left (where the light comes from) and the pale belly plates on the
 * side its head looks to. Each layer: its discs' radius and how far they are off the neck's middle, sideways
 * (towards where the head looks) and down, all as shares of the neck's radius.
 */
const NECK_LAYERS = [
  { color: 0x171510, size: 1, toward: 0, down: 0 },
  { color: 0x6e5228, size: 0.8, toward: 0, down: 0 },
  { color: 0x9a7a40, size: 0.26, toward: -0.3, down: -0.45 },
  { color: 0xc1b18e, size: 0.28, toward: 0.55, down: 0.35 },
] as const;

// Depths: board, then things on it sorted by how low on the screen they stand, then necks and heads, then UI.
// The light lies over everything on the board and under the bars and the UI, and the glow of torches over it.
const DEPTH = { tile: 0, grid: 0.5, mark: 1, shadow: 2, standing: 10, mist: 40, necks: 50, jaws: 50.5, heads: 51, light: 55, glow: 56, overlay: 60, text: 70, ui: 100 } as const;

/** The board's picture, and the faint line along the sides of its hexes (width in screen units). */
const BOARD_TEXTURE = 'battle_board';
const GRID = { width: 0.5, alpha: 0.16 } as const;
/** The lines round where the selected heads reach and round single hexes (as on the map, MapScene). */
const MARK_LINE = { rounding: 3, glowWidth: 4, glowAlpha: 0.2, width: 1.25 } as const;
/**
 * Soft shadows under soldiers and under the body (screen units). The body's is an oval round the foot of the mound,
 * its middle this far below the middle of the footprint, so it shows at the sides and in front.
 */
const SHADOW = { soldier: 24, broodling: 14, body: { width: 176, height: 100, below: 12 } } as const;
/** A cloud of Mist is soft patches this wide, one on each hex it covers, and soft puffs this big over them (screen units). */
const MIST_PATCH = 70;
/**
 * Censer smoke (M4): a grey-brown haze over the hexes it clears, fading as it ends; the swing itself is a ring of puffs
 * going out. Ground a brazier dried: a dusty orange patch on each hex. A brazier glows and lights the board like a torch.
 */
const SMOKE = { tint: '#a89c86', alpha: 0.32, ringMs: 900 } as const;
const DRY = { tint: '#b07a40', alpha: 0.32 } as const;
const BRAZIER_LIGHT = { radius: 70, strength: 0.38, flicker: 0.12, glowSize: 40, glowAlpha: 0.55, flameY: 16 } as const;
/** A Censer Priest swinging sways this many degrees; a Brazier Bearer setting one down stoops this many pixels. */
const CHANNEL_LOOK = { swingDegrees: 12, stoop: 2 } as const;
const MIST_PUFF = { width: 34, height: 16 } as const;
/**
 * Light: a soft light over the middle of the board (darker towards the edges); a burning torch lights this far
 * around its flame, flickering, and glows warm round the flame (glow this wide, this bright); an acid cloud glows a little.
 * Torchlight is the Order's orange: the pale yellow of fire turns green on the teal ground.
 */
const BATTLE_LIGHTS = {
  middle: { x: 320, y: 172, radius: 260, color: 0xf4f6e4, strength: 0.14 },
  torch: { radius: 80, strength: 0.42, flicker: 0.15, glowSize: 44, glowAlpha: 0.5 },
  acid: 0.18,
} as const;

interface Point {
  x: number;
  y: number;
}

/** How a head is drawn right now; it glides towards where the simulation says it should be. */
interface HeadView {
  sprite: Phaser.GameObjects.Image;
  /** The lower jaw, its own image so the mouth can open (empty while the head is a placeholder). */
  jaw: Phaser.GameObjects.Image;
  /** The point of the jaw image it turns around when the mouth opens, and how far it tucks under the head. */
  hinge: Point;
  overlap: number;
  x: number;
  y: number;
  lungeUntil: number;
  lungeTo: Point;
  /** Until when the head is jolted by a blow, and where the blow came from. */
  recoilUntil: number;
  recoilFrom: Point;
  phase: number;
}

/** A Broodling on the board. */
interface AllyView {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  lungeUntil: number;
  lungeTo: Point;
  phase: number;
  feet: Point;
}

/** A lit brazier on the board, with its glow and its shadow. */
interface BrazierView {
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  phase: number;
}

interface EnemyView {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  /** The warm glow round a burning torch (hidden while the soldier has none, or it is out). */
  glow: Phaser.GameObjects.Image;
  lungeUntil: number;
  lungeTo: Point;
  phase: number;
  /** Last feet position, for a fading body when it falls. */
  feet: Point;
}

export class BattleScene extends Phaser.Scene {
  private run!: RunController;
  private battle!: BattleState;
  private paused = true;
  /** False until the player starts the battle for the first time; the how-to-play hint shows until then. */
  private started = false;
  /** What the Serpent says when the fight begins (GAME_DESIGN.md §11: one short line, the battle goes on), or null. */
  private serpentLine: ShownLine | null = null;
  private speedIndex = 0;
  private accumulator = 0;
  /** Heads picked by the player; an order goes to all of them. */
  private selected = new Set<string>();
  private finished = false;
  /** Real milliseconds of combo slow-down left. */
  private slowdownLeft = 0;
  /** Ids of combos that fired in this battle, in order (for the smoke test). */
  private combosSeen: string[] = [];

  /** The line round where the selected heads reach (and rings on single hexes), its glow, and what they show. */
  private reach!: { glow: Phaser.GameObjects.Graphics; line: Phaser.GameObjects.Graphics; shown: string };
  private light!: MapLight;
  private bodyShadow!: Phaser.GameObjects.Image;
  private mistTiles = new Map<string, Phaser.GameObjects.Image>();
  /** Dusty patches on ground a brazier dried, one per hex (hidden elsewhere). */
  private dryTiles = new Map<string, Phaser.GameObjects.Image>();
  private braziers = new Map<number, BrazierView>();
  /** Puffs of each cloud, by cloudKey (so a cloud moved by Drift gets new puffs where it is now). */
  private mistPuffs = new Map<string, Phaser.GameObjects.Image[]>();
  private bodySprite!: Phaser.GameObjects.Image;
  private heads = new Map<string, HeadView>();
  private enemies = new Map<number, EnemyView>();
  private allies = new Map<number, AllyView>();
  /** Humans who left the board (a Tithe Collector with the tithe): they walk off instead of falling. */
  private escaped = new Set<number>();
  /** A boss's name and HP in the top bar (hidden without a boss). */
  private bossText!: Phaser.GameObjects.Text;
  private bossBar!: Phaser.GameObjects.Graphics;
  private stumpSprites = new Map<number, Phaser.GameObjects.Image>();
  /** The Eternal Flame, in the castle's cathedral (null in every other battle). */
  private flame: FlameView | null = null;
  private flameKeptSaidAt = -Infinity;
  private necks!: Phaser.GameObjects.Graphics;
  private overlay!: Phaser.GameObjects.Graphics;
  private cards!: HeadCards;
  private bodyHpText!: Phaser.GameObjects.Text;
  private pausedText!: Phaser.GameObjects.Text;
  private pausedFrame!: Phaser.GameObjects.Graphics;
  private hintText!: Phaser.GameObjects.Text;
  private skillBar!: SkillBar;
  private codex!: CodexPanel;
  /** The skill the player is aiming (picked with Q / W / E), or null. */
  private aiming: { headId: string; slot: number } | null = null;
  private pauseButton!: Button;
  private menu!: GameMenu;
  private speedButton!: Button;

  constructor() {
    super(SceneKey.Battle);
  }

  /** Current simulation tick, for the debug overlay. */
  get tick(): number | null {
    return this.battle && !this.finished ? this.battle.tick : null;
  }

  create(): void {
    const { data, params } = getContext(this);
    let run = getRun(this);
    if (!run || (!run.state.pendingBattle && params.scene === SceneKey.Battle)) {
      // ?scene=battle: a test battle without walking to an encounter.
      run = run ?? startNewRun(this);
      if (params.surface) run.surfaceForTest();
      if (params.castle !== null) run.startCastleTestBattle(params.castle, params.hp);
      if ((params.surface || params.castle !== null) && params.exposed) run.exposeForTest();
      if (params.castle === null) run.startTestBattle(params.group ?? DEFAULT_TEST_GROUP, params.hp, params.allies);
    }
    this.run = run;
    const setup = run.battleSetup();
    if (!setup) {
      this.scene.start(SceneKey.Map);
      return;
    }

    const test = params.scene === SceneKey.Battle;
    this.battle = createBattle(this.withTestHeads(setup, test ? params.heads : [], test ? params.level : null, params.ults), run.battleRules);
    this.aiming = null;
    this.serpentLine = (params.say ? run.serpentLineForTest(params.say) : null) ?? run.serpentLine();
    this.combosSeen = [];
    // Every battle starts paused: time to look around and give the first orders.
    this.paused = true;
    this.started = false;
    this.speedIndex = 0;
    this.accumulator = 0;
    this.selected = new Set();
    this.finished = false;
    this.slowdownLeft = 0;
    this.mistTiles = new Map();
    this.dryTiles = new Map();
    this.braziers = new Map();
    this.mistPuffs = new Map();
    this.heads = new Map();
    this.enemies = new Map();
    this.allies = new Map();
    this.escaped = new Set();
    this.stumpSprites = new Map();
    makeSoftTextures(this);

    fitScreenCamera(this);
    this.cameras.main.setBackgroundColor(color(data.palette.underground.black));
    // The board looks like the place of the encounter: its biome, and water if it was fought in water.
    const pending = run.state.pendingBattle!;
    const tile = tileOn(run.state, pending.layer, pending.at);
    // In the castle, the board is its yard or its cathedral (castle.json parts arena).
    const arena = pending.castlePart !== undefined ? data.castle.parts.list[pending.castlePart]?.arena : undefined;
    const biome = arena ?? tile?.biome ?? data.biomes.lairBiome;
    this.createBoard(biome, arena ? 'ground' : (tile?.terrain ?? 'mud'), arena !== undefined);

    this.bodySprite = this.add.image(0, 0, 'battle_body');
    this.bodySprite.setOrigin(BODY_FOOT.x / this.bodySprite.width, BODY_FOOT.y / this.bodySprite.height);
    this.bodyShadow = this.softShadow(SHADOW.body.width, SHADOW.body.height);
    this.light = new MapLight(this, { x: 0, y: 0, width: SCREEN.width, height: SCREEN.height }, DEPTH.light, 'battle_light');
    this.reach = {
      glow: this.add.graphics().setDepth(DEPTH.mark).setBlendMode(Phaser.BlendModes.ADD),
      line: this.add.graphics().setDepth(DEPTH.mark),
      shown: '',
    };
    this.necks = this.add.graphics().setDepth(DEPTH.necks);
    this.overlay = this.add.graphics().setDepth(DEPTH.overlay);
    this.flame = null;
    this.flameKeptSaidAt = -Infinity;
    if (this.battle.flame) {
      const { palette, castle } = data;
      this.flame = new FlameView(
        this,
        this.hexFeet(this.battle.flame.at),
        { fire: color(palette.order.fire), ember: color(palette.order.orange), text: palette.order.gold },
        castle.texts.flameLine,
        { standing: DEPTH.standing, glow: DEPTH.glow, overlay: DEPTH.overlay },
        this.softShadow(SHADOW.soldier),
      );
    }

    this.createUi();
    this.setUpInput();
    this.syncSprites();
    this.draw(0);
    if (setup.surface) {
      // A battle on the surface says in the top bar how it is fought: in the mist, or Exposed with the heads hitting softer.
      const { text } = data;
      const line = setup.surface.inMist ? text.battle.startInMist : text.battle.startExposed.replace('{n}', String(Math.round(Math.abs(setup.surface.damagePercent))));
      this.add
        .text(SURFACE_LINE_X, 3, line, { fontFamily: FONT.text, fontSize: '10px', color: setup.surface.inMist ? '#e4ece6' : '#ffcf5c' })
        .setDepth(DEPTH.ui + 1);
    }
    exposeBattleSummary(() => ({
      tick: this.battle.tick,
      outcome: this.battle.outcome,
      paused: this.paused,
      enemies: this.battle.enemies.map((e) => {
        const feet = this.enemies.get(e.id)?.feet ?? this.hexFeet(e.hex);
        return { id: e.id, typeId: e.typeId, x: feet.x, y: feet.y - 16 };
      }),
      heads: this.battle.heads.map((h) => ({ id: h.id, classId: h.classId, x: this.heads.get(h.id)?.x ?? 0, y: this.heads.get(h.id)?.y ?? 0 })),
      selected: [...this.selected],
      cards: this.cards.centers(),
      orders: Object.fromEntries(this.battle.heads.map((h) => [h.id, h.orderTargetId])),
      clouds: this.battle.clouds.length,
      combos: [...this.combosSeen],
      allies: this.battle.allies.length,
      // The Eternal Flame (castle's last battle): where it is (a tap there sends the body to lie down by it), how strong.
      flame: this.battle.flame && { ...this.hexCenter(this.battle.flame.at), strength: this.battle.flame.strength, out: this.battle.flame.out },
    }));
    setAmbience(this, 'battle');
    markReady(SceneKey.Battle);
  }

  /**
   * ?ults=1 unlocks ultimate skills; with ?scene=battle, ?heads=strangler,lantern gives the test battle these heads
   * (so classes that don't grow on the map yet can be tried), and ?level=3 makes its heads that level.
   */
  private withTestHeads(setup: BattleSetup, classes: readonly string[], level: number | null, ults: boolean): BattleSetup {
    const rules = this.run.battleRules;
    const valid = classes.filter((c) => c in rules.headClasses).slice(0, rules.maxHeads);
    const heads: readonly HeadRecord[] =
      valid.length === 0
        ? setup.heads
        : valid.map((classId, i) => {
            const { maxHp } = rules.headClasses[classId]!;
            return { id: `t${i + 1}`, name: rules.headNames[i % rules.headNames.length]!, classId, level: 1, hp: maxHp, maxHp };
          });
    if (level === null) return { ...setup, heads, ultimatesUnlocked: ults };
    // A head of that level, as it would have grown on the map (heads.json experience).
    const grow = 1 + ((level - 1) * rules.experience.maxHpPercentPerLevel) / 100;
    const levelled = heads.map((h) => ({ ...h, level, maxHp: Math.round(h.maxHp * grow), hp: Math.round(h.hp * grow) }));
    return { ...setup, heads: levelled, ultimatesUnlocked: ults };
  }

  // ------------------------------------------------------------ board

  /**
   * The board painted as one picture with a faint grid. A terrain with no texture file yet gets tiles instead, row by
   * row from the top: each row hides the walls of the row behind it, so only the front edge shows its walls.
   */
  private createBoard(biome: string, terrain: string, inCastle = false): void {
    const rules = this.run.battleRules;
    const painted = this.paintBoardPicture(biome, terrain);
    const cut = battleTileKey(biome, terrain, true);
    const tileKey = this.textures.exists(variantKey(cut, 0)) ? cut : battleTileKey(biome, terrain, false);
    const originY = TILE.faceHeight / 2 / (TILE.faceHeight + TILE.wallHeight);
    for (const h of boardHexes(rules)) {
      const p = this.hexCenter(h);
      if (!painted) {
        const variant = tileVariant(this.textures, tileKey, Math.imul(h.q + 64, 73856093) ^ Math.imul(h.r + 64, 19349663));
        this.add.image(p.x, p.y, variant).setOrigin(0.5, originY).setDepth(DEPTH.tile + p.y / 10000);
      }
      // Mist as soft patches that run into each other; marks are lines (drawMarks).
      const patch = this.add.image(p.x, p.y, LIGHT_TEXTURE).setScale(MIST_PATCH / LIGHT_TEXTURE_SIZE).setDepth(DEPTH.mark).setVisible(false);
      this.mistTiles.set(hexKey(h), patch);
      const dry = this.add.image(p.x, p.y, LIGHT_TEXTURE).setScale(MIST_PATCH / LIGHT_TEXTURE_SIZE).setTint(color(DRY.tint)).setDepth(DEPTH.mark).setVisible(false);
      this.dryTiles.set(hexKey(h), dry);
    }
    if (painted) this.drawGrid();
    // A few glowing spores in the dark around the board; in the castle, sparks from its fires.
    const { palette } = getContext(this).data;
    const g = this.add.graphics().setDepth(DEPTH.tile - 1);
    g.fillStyle(color(inCastle ? palette.order.orange : palette.underground.bioluminescence), 0.6);
    for (let i = 0; i < 40; i++) g.fillRect(Math.floor(((i * 173) % 640) + ((i * 7) % 5)), ARENA_TOP + ((i * 97) % 300), 1, 1);
  }

  /**
   * The whole board as one picture painted from the terrain's texture, without seams between hexes (false when
   * the terrain has no texture file yet: then the board is made of tiles).
   */
  private paintBoardPicture(biome: string, terrain: string): boolean {
    const faceKey = groundTextureKey(biome, terrain);
    if (!this.hasArt(faceKey)) return false;
    const face = readPixels(this, faceKey);
    const walls = this.hasArt(rockTextureKey(biome)) ? readPixels(this, rockTextureKey(biome)) : face;
    const density = face.density;
    const centres = boardHexes(this.run.battleRules).map((h) => this.hexCenter(h));
    const left = Math.min(...centres.map((c) => c.x)) - TILE.width / 2;
    const top = Math.min(...centres.map((c) => c.y)) - TILE.faceHeight / 2;
    const right = Math.max(...centres.map((c) => c.x)) + TILE.width / 2;
    const bottom = Math.max(...centres.map((c) => c.y)) + TILE.faceHeight / 2 + TILE.wallHeight;
    // Not a power of two: Phaser would make such a picture repeat, and its edges would show the opposite edge.
    const notPowerOfTwo = (n: number): number => ((n & (n - 1)) === 0 ? n + 2 : n);
    const size = { width: notPowerOfTwo(Math.ceil((right - left) * density)), height: notPowerOfTwo(Math.ceil((bottom - top) * density)) };
    const shape = { width: TILE.width * density, faceHeight: TILE.faceHeight * density, wallDepth: TILE.wallHeight * density };
    const at = centres.map((c) => ({ x: (c.x - left) * density, y: (c.y - top) * density }));
    const pixels = paintBoard(face, walls, at, size, shape, GROUND_SHADING);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    canvas.getContext('2d')!.putImageData(new ImageData(pixels.data, size.width, size.height), 0, 0);
    if (this.textures.exists(BOARD_TEXTURE)) this.textures.remove(BOARD_TEXTURE);
    const texture = this.textures.addCanvas(BOARD_TEXTURE, canvas);
    if (!texture) return false;
    useDensity(texture, density);
    this.add.image(left, top, BOARD_TEXTURE).setOrigin(0, 0).setDepth(DEPTH.tile);
    return true;
  }

  /** Is there a drawn image for this key (rather than a placeholder made in code)? */
  private hasArt(key: string): boolean {
    return (getContext(this).data.manifest.images[key]?.file ?? null) !== null;
  }

  /** A faint line along every side of the board's hexes, so the fields still read on the seamless board. */
  private drawGrid(): void {
    const { palette } = getContext(this).data;
    const grid = this.add.graphics().setDepth(DEPTH.grid);
    grid.lineStyle(GRID.width, color(palette.mist), GRID.alpha);
    for (const [a, b] of hexEdges(boardHexes(this.run.battleRules), LAYOUT)) grid.lineBetween(a.x, a.y, b.x, b.y);
  }

  /** A soft dark oval to stand on, this wide and (unless it is the usual half as tall) this tall (screen units). */
  private softShadow(width: number, height = width / 2): Phaser.GameObjects.Image {
    return this.add
      .image(0, 0, SHADOW_TEXTURE)
      .setScale(width / SHADOW_TEXTURE_WIDTH, height / (SHADOW_TEXTURE_WIDTH / 2))
      .setDepth(DEPTH.shadow);
  }

  private hexCenter(h: Hex): Point {
    return hexToPixel(LAYOUT, h);
  }

  private hexFeet(h: Hex): Point {
    const c = this.hexCenter(h);
    return { x: c.x, y: c.y + FEET_BELOW_HEX_CENTER };
  }

  /** How far into the current tick we are (0..1), so walking looks smooth between ticks. */
  private tickFraction(): number {
    if (this.paused || this.finished) return 0;
    return Math.min(1, this.accumulator / (1000 / this.run.battleRules.ticksPerSecond));
  }

  /** Where something walking between hexes is drawn right now, and how high it hops (0 when standing). */
  private walkerPosition(w: Walker, at: Hex): { point: Point; hop: number } {
    const to = this.hexCenter(at);
    const now = this.battle.tick + this.tickFraction();
    if (now >= w.stepEndTick || w.stepEndTick <= w.stepStartTick) return { point: to, hop: 0 };
    const from = this.hexCenter(w.stepFrom);
    const t = Math.max(0, (now - w.stepStartTick) / (w.stepEndTick - w.stepStartTick));
    return { point: { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }, hop: Math.sin(t * Math.PI) };
  }

  private bodyCenter(): Point {
    return this.walkerPosition(this.battle.body, this.battle.body.center).point;
  }

  /** Where a neck leaves the body: on the crown of the mound, in the neck's direction (NECK_RING). */
  private neckBase(body: Point, angle: number): Point {
    return {
      x: body.x + Math.cos(angle) * NECK_RING.halfWidth,
      y: body.y - NECK_RING.above + Math.sin(angle) * NECK_RING.halfDepth,
    };
  }

  // ------------------------------------------------------------ UI

  private createUi(): void {
    const { palette, text, heads } = getContext(this).data;
    const { width, height } = SCREEN;

    // The bars above and below the board are not interactive: the board's own tap area ends where they begin,
    // and an interactive bar could be counted as lying on top of the buttons and cards drawn on it.
    this.add.rectangle(0, 0, width, ARENA_TOP, color(palette.underground.black), 0.9).setOrigin(0, 0).setDepth(DEPTH.ui);
    this.bodyHpText = this.add.text(MENU_BUTTON.width + 10, 3, '', { fontFamily: FONT.text, fontSize: '10px', color: '#d8e4d0' }).setDepth(DEPTH.ui + 1);
    // Paused = the word in the top bar plus a gold frame around the board area, so nothing on the board is covered.
    this.pausedText = this.add
      .text(width / 2, 3, text.battle.paused, { fontFamily: FONT.text, fontSize: '10px', color: palette.order.gold })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.ui + 1);
    // A boss's name, then his HP bar (drawOverlay), between the body's HP and the word PAUSED.
    this.bossText = this.add
      .text(BOSS_BAR.x, 3, '', { fontFamily: FONT.title, fontSize: '10px', color: palette.order.fire })
      .setDepth(DEPTH.ui + 1);
    this.bossBar = this.add.graphics().setDepth(DEPTH.ui + 1);
    this.pausedFrame = this.add.graphics().setDepth(DEPTH.ui - 1);
    this.pausedFrame.lineStyle(2, color(palette.order.gold), 0.9);
    this.pausedFrame.strokeRect(1, ARENA_TOP + 1, width - 2, PANEL_TOP - ARENA_TOP - 2);

    // How to play, shown until the battle is started. It lies over the front wall of the board, where it covers nobody.
    this.hintText = this.add
      .text(width / 2, PANEL_TOP - 1, text.battle.hintSelectHead, {
        fontFamily: FONT.text,
        fontSize: '10px',
        color: '#e8f0e0',
        backgroundColor: '#000000bb',
        padding: { x: 5, y: 2 },
        align: 'center',
        wordWrap: { width: width - 40 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.ui + 1);

    this.add.rectangle(0, PANEL_TOP, width, height - PANEL_TOP, color(palette.underground.black)).setOrigin(0, 0).setDepth(DEPTH.ui);

    const buttonWidth = 70;
    this.cards = new HeadCards(
      this,
      {
        x: 2,
        y: PANEL_TOP + 2,
        width: width - buttonWidth - 8,
        maxCards: this.run.battleRules.maxHeads,
        classColors: Object.fromEntries(Object.entries(heads.classes).map(([id, c]) => [id, c.color])),
        classNames: Object.fromEntries(Object.entries(heads.classes).map(([id, c]) => [id, c.displayName])),
        levelText: getContext(this).data.text.battle.level,
      },
      (headId, add) => this.selectHead(headId, add),
    );

    const buttonStyle = {
      width: buttonWidth,
      height: 20,
      fill: color(palette.underground.deepTeal),
      border: color(palette.underground.bioluminescence),
      textColor: '#e8f0e0',
      fontSize: '10px',
    };
    this.pauseButton = new Button(this, width - buttonWidth / 2 - 3, PANEL_TOP + 12, text.battle.pauseButton, buttonStyle, () => this.togglePause());
    this.speedButton = new Button(this, width - buttonWidth / 2 - 3, PANEL_TOP + 33, '', buttonStyle, () => {
      this.speedIndex = (this.speedIndex + 1) % SPEEDS.length;
      this.updateButtons();
    });
    const allHeads = new Button(
      this,
      width - 40,
      ARENA_TOP / 2,
      text.battle.selectAllButton,
      { ...buttonStyle, width: 74, height: 13, fontSize: '10px' },
      () => this.selectAllHeads(),
    );
    this.codex = new CodexPanel(this);
    const codexButton = new Button(this, width - 120, ARENA_TOP / 2, text.battle.codexButton, { ...buttonStyle, width: 74, height: 13, fontSize: '10px' }, () => this.openCodex());
    const menuButton = new Button(this, MENU_BUTTON.width / 2 + 3, ARENA_TOP / 2, text.menu.button, { ...buttonStyle, ...MENU_BUTTON }, () => this.menu.open());
    for (const b of [this.pauseButton, this.speedButton, allHeads, codexButton, menuButton]) b.setDepth(DEPTH.ui + 2);
    // For testing only (balance.json testTools): play the whole fight at once.
    if (getContext(this).data.balance.testTools.autoResolveButton) {
      new Button(this, width - 200, ARENA_TOP / 2, text.battle.autoButton, { ...buttonStyle, width: 74, height: 13, fontSize: '10px' }, () => this.autoResolve()).setDepth(DEPTH.ui + 2);
    }
    // The menu pauses the battle; Quit leaves it (the battle starts over when the game goes on).
    this.menu = new GameMenu(this, DEPTH.ui + 50, {
      seed: lineages(this).lineage()?.seed ?? getContext(this).seed,
      inBattle: true,
      onOpen: () => {
        if (!this.paused) this.togglePause();
      },
      onQuit: () => this.scene.start(SceneKey.Title),
    });
    this.skillBar = new SkillBar(
      this,
      SKILL_BAR.x,
      SKILL_BAR.y,
      (slot) => this.startSkill(slot),
      (slot) => this.swapSkill(slot),
    );
    this.updateButtons();
  }

  /** Test tool: the sim plays the rest of the battle at once; update() then shows the end panel. */
  private autoResolve(): void {
    if (this.finished || this.battle.outcome) return;
    const rules = this.run.battleRules;
    const tools = getContext(this).data.balance.testTools;
    autoResolve(this.battle, rules, Math.round(tools.autoResolveMaxSeconds * rules.ticksPerSecond), tools.autoResolveNeverLoses);
  }

  /** The codex of combos; the battle pauses while it is open. */
  private openCodex(): void {
    if (this.finished || this.codex.isOpen) return;
    const { combos, text } = getContext(this).data;
    if (!this.paused) this.togglePause();
    const found = discoveredCombos();
    const entries = combos.combos.map((c) => ({ name: c.displayName, description: c.description, found: found.has(c.id) }));
    const t = text.battle;
    this.codex.open(entries, { title: t.codexTitle, count: t.codexCount, unknown: t.codexUnknown, close: t.codexClose }, { x: SCREEN.width / 2, y: (ARENA_TOP + PANEL_TOP) / 2 }, () => {});
  }

  /** The one picked head, or null when none or several are picked. */
  private singleSelected(): BattleHead | null {
    if (this.selected.size !== 1) return null;
    const [id] = this.selected;
    return this.battle.heads.find((h) => h.id === id) ?? null;
  }

  /** Q / W / E or a skill button: a skill that needs no aim is ordered at once; the others wait for a tap on their target. */
  private startSkill(slot: number): void {
    if (this.finished) return;
    const head = this.singleSelected();
    if (!head) return;
    const skill = skillInSlot(this.battle, head, slot, this.run.battleRules);
    if (!skill) return;
    if (this.aiming && this.aiming.headId === head.id && this.aiming.slot === slot) {
      this.aiming = null; // the same key again: never mind
      return;
    }
    if (skill.target === 'none') {
      this.aiming = null;
      applyCommand(this.battle, { type: 'useSkill', headId: head.id, slot, aim: { kind: 'none' } }, this.run.battleRules);
      return;
    }
    this.aiming = { headId: head.id, slot };
  }

  /** Before the battle: the ⇄ next to Q or W puts the class's third skill in that slot. */
  private swapSkill(slot: number): void {
    const head = this.singleSelected();
    if (!head || this.battle.tick > 0) return;
    const own = this.run.battleRules.headClasses[head.classId]!.skills;
    const spare = own.find((id) => !head.skills.includes(id));
    if (!spare) return;
    const skills = [...head.skills];
    skills[slot] = spare;
    applyCommand(this.battle, { type: 'chooseSkills', headId: head.id, skills }, this.run.battleRules);
    this.aiming = null;
  }

  /** A tap while aiming a skill: its target, if the tap found one of the right kind. Any other tap just stops aiming. */
  private aimAt(at: Point, tappedHex: Hex): void {
    const aiming = this.aiming!;
    this.aiming = null;
    const rules = this.run.battleRules;
    const head = this.battle.heads.find((h) => h.id === aiming.headId);
    const skill = head ? skillInSlot(this.battle, head, aiming.slot, rules) : null;
    if (!head || !skill) return;
    let aim: SkillAim | null = null;
    switch (skill.target) {
      case 'enemy': {
        const enemy = this.enemyAt(at, tappedHex);
        if (enemy) aim = { kind: 'enemy', enemyId: enemy.id };
        break;
      }
      case 'hex':
        if (isOnBoard(tappedHex, rules)) aim = { kind: 'hex', at: tappedHex };
        break;
      case 'head': {
        const target = this.headAt(at);
        if (target) aim = { kind: 'head', headId: target.id };
        break;
      }
      case 'stump': {
        const body = this.bodyCenter();
        let best: number | null = null;
        let bestDistance = STUMP_TAP_RADIUS;
        for (const stump of this.battle.stumps) {
          if (stump.cauterized) continue;
          const p = this.neckBase(body, stump.anchorAngle);
          const d = Math.hypot(p.x - at.x, p.y - at.y);
          if (d <= bestDistance) {
            best = stump.id;
            bestDistance = d;
          }
        }
        if (best !== null) aim = { kind: 'stump', stumpId: best };
        break;
      }
      case 'none':
        aim = { kind: 'none' };
        break;
    }
    if (aim) applyCommand(this.battle, { type: 'useSkill', headId: head.id, slot: aiming.slot, aim }, rules);
  }

  /** The hint under the board: how to play before the start, how to aim while aiming. */
  private updateHint(): void {
    const { text, heads } = getContext(this).data;
    let message: string | null = null;
    if (!this.finished && this.aiming) {
      const head = this.battle.heads.find((h) => h.id === this.aiming!.headId);
      const skill = head ? skillInSlot(this.battle, head, this.aiming.slot, this.run.battleRules) : null;
      if (skill) {
        const template = { enemy: text.battle.aimEnemy, hex: text.battle.aimHex, head: text.battle.aimHead, stump: text.battle.aimStump, none: '' }[skill.target];
        message = template.replace('{skill}', heads.skills[skill.id]?.displayName ?? skill.id);
      }
    } else if (!this.started && !this.finished) {
      message = this.singleSelected() ? text.battle.hintSkills : text.battle.hintSelectHead;
    }
    const barShown = this.singleSelected() !== null && !this.finished;
    if (message) {
      if (this.hintText.text !== message) this.hintText.setText(message);
      this.hintText.setY(barShown ? SKILL_BAR.y - 2 : PANEL_TOP - 1);
    }
    this.hintText.setVisible(message !== null && message !== '');
  }

  private updateButtons(): void {
    const { text } = getContext(this).data;
    this.pauseButton.setLabel(this.paused ? text.battle.resumeButton : text.battle.pauseButton);
    this.speedButton.setLabel(`${text.battle.speed} ${SPEEDS[this.speedIndex]}×`);
    this.pausedText.setVisible(this.paused && !this.finished);
    this.pausedFrame.setVisible(this.paused && !this.finished);
  }

  private togglePause(): void {
    if (this.finished) return;
    if (this.codex?.isOpen) this.codex.close();
    this.paused = !this.paused;
    if (!this.paused && !this.started) {
      this.started = true;
      this.sayTheSerpent();
    }
    this.updateButtons();
  }

  /** The Serpent's line over the battle as it begins: it fades in, stays a moment and fades away. */
  private sayTheSerpent(): void {
    const line = this.serpentLine;
    if (!line) return;
    this.serpentLine = null;
    const words = this.add
      .text(SCREEN.width / 2, ARENA_TOP + 30, line.text, {
        fontFamily: FONT.story,
        fontStyle: 'italic',
        fontSize: '13px',
        color: SERPENT_LINE.color,
        stroke: '#05090a',
        strokeThickness: 4,
        align: 'center',
        wordWrap: { width: 420 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.text)
      .setAlpha(0);
    this.tweens.chain({
      targets: words,
      tweens: [
        { alpha: 1, duration: SERPENT_LINE.inMs },
        { alpha: 0, delay: SERPENT_LINE.stayMs, duration: SERPENT_LINE.outMs },
      ],
      onComplete: () => words.destroy(),
    });
  }

  /** A plain tap picks one head (or lets go of it); with `add` (Ctrl, Shift) the head joins the picked ones or leaves them. */
  private selectHead(headId: string, add: boolean): void {
    if (add) {
      if (this.selected.has(headId)) this.selected.delete(headId);
      else this.selected.add(headId);
      return;
    }
    const onlyThisOne = this.selected.size === 1 && this.selected.has(headId);
    this.selected = onlyThisOne ? new Set() : new Set([headId]);
  }

  private selectAllHeads(): void {
    if (!this.finished) this.selected = new Set(this.battle.heads.map((h) => h.id));
  }

  // ------------------------------------------------------------ input

  private setUpInput(): void {
    this.input.mouse?.disableContextMenu();
    onKeyDown(this, (event) => {
      // Key codes, not characters: Shift + 1 still counts as 1 on every keyboard layout.
      const digit = /^Digit([1-9])$/.exec(event.code);
      // Esc: stop aiming, then let go of the heads, then the menu.
      if (this.menu.visible) {
        if (event.key === 'Escape') this.menu.close();
        return;
      }
      if (event.code === 'Space') this.togglePause();
      else if (event.key === 'Escape') {
        if (this.aiming) this.aiming = null;
        else if (this.selected.size > 0) this.selected = new Set();
        else this.menu.open();
      } else if (event.code === 'KeyQ') this.startSkill(0);
      else if (event.code === 'KeyW') this.startSkill(1);
      else if (event.code === 'KeyE') this.startSkill(2);
      else if (event.code === 'KeyA') this.selectAllHeads();
      else if (digit) {
        const head = this.battle.heads[Number(digit[1]) - 1];
        this.aiming = null;
        if (head) this.selectHead(head.id, event.shiftKey);
      }
    });

    // The board area: buttons, cards and the top bar lie above it and catch their own taps first.
    const zone = this.add.zone(0, ARENA_TOP, SCREEN.width, PANEL_TOP - ARENA_TOP).setOrigin(0, 0).setDepth(DEPTH.tile).setInteractive();
    zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.finished) this.handleTap({ x: pointer.worldX, y: pointer.worldY }, pointer.rightButtonReleased(), wantsToAdd(pointer), heldLong(pointer));
    });
  }

  /** `add`: Ctrl or Shift held. `held`: a finger held down a while, which adds a head too, but still orders an attack. */
  private handleTap(at: Point, rightButton: boolean, add: boolean, held = false): void {
    const rules = this.run.battleRules;
    const tappedHex = pixelToHex(LAYOUT, at.x, at.y);
    if (this.aiming) {
      if (!rightButton) this.aimAt(at, tappedHex);
      else this.aiming = null;
      return;
    }
    // A tap on the burning Eternal Flame sends the body to lie down by it and smother it, even with a head hanging over
    // it (heads reach up there all the time; that one can still be picked by its card).
    const flame = this.battle.flame;
    if (flame && !flame.out && hexKey(tappedHex) === hexKey(flame.at)) {
      applyCommand(this.battle, { type: 'moveBody', to: flame.at }, rules);
      return;
    }
    if (!rightButton) {
      // With heads picked, a tap on an enemy is an order, even if a head hangs right next to it;
      // with none picked, a tap picks a head.
      const enemy = this.enemyAt(at, tappedHex);
      if (enemy && this.selected.size > 0 && !add) {
        for (const headId of this.selected) applyCommand(this.battle, { type: 'attack', headId, enemyId: enemy.id }, rules);
        return;
      }
      const head = this.headAt(at);
      if (head) {
        this.selectHead(head.id, add || held);
        return;
      }
      if (enemy) return;
      // A tap that missed everything while heads are selected only lets go of them:
      // on a phone it is usually a missed enemy, and the body must not wander off because of it.
      if (this.selected.size > 0) {
        this.selected = new Set();
        return;
      }
    }
    if (isOnBoard(tappedHex, rules)) applyCommand(this.battle, { type: 'moveBody', to: tappedHex }, rules);
    this.selected = new Set();
  }

  private headAt(at: Point): BattleHead | null {
    let best: BattleHead | null = null;
    let bestDistance = HEAD_TAP_RADIUS;
    for (const head of this.battle.heads) {
      const view = this.heads.get(head.id);
      if (!view) continue;
      const shape = this.headShape(view);
      const d = Math.hypot(shape.x - at.x, shape.y - at.y);
      if (d <= bestDistance) {
        best = head;
        bestDistance = d;
      }
    }
    return best;
  }

  /** The soldier drawn under the pointer (the one in front, if they overlap), or the one standing on the tapped hex. */
  private enemyAt(at: Point, tappedHex: Hex): Enemy | null {
    let best: Enemy | null = null;
    let bestFeetY = -Infinity;
    for (const enemy of this.battle.enemies) {
      const feet = this.enemies.get(enemy.id)?.feet ?? this.hexFeet(enemy.hex);
      const inside = Math.abs(at.x - feet.x) <= SOLDIER_TAP.halfWidth && at.y >= feet.y - SOLDIER_TAP.up && at.y <= feet.y + SOLDIER_TAP.down;
      if (inside && feet.y > bestFeetY) {
        best = enemy;
        bestFeetY = feet.y;
      }
    }
    return best ?? this.battle.enemies.find((e) => e.hex.q === tappedHex.q && e.hex.r === tappedHex.r) ?? null;
  }

  // ------------------------------------------------------------ simulation loop

  override update(time: number, delta: number): void {
    if (!this.battle) return;
    const rules = this.run.battleRules;
    if (!this.paused && !this.finished) {
      const stepMs = 1000 / rules.ticksPerSecond;
      const slow = this.slowdownLeft > 0 ? COMBO_SLOWDOWN : 1;
      this.slowdownLeft = Math.max(0, this.slowdownLeft - delta);
      // ?speed=4 fast-forwards battles (for tests).
      const fastForward = getContext(this).params.speed ?? 1;
      // Never try to catch up more than a quarter second (e.g. after the tab was hidden).
      this.accumulator = Math.min(this.accumulator + delta * SPEEDS[this.speedIndex]! * slow * fastForward, 250 * fastForward);
      while (this.accumulator >= stepMs && !this.battle.outcome) {
        stepBattle(this.battle, rules);
        this.showEvents(this.battle.events, time);
        this.accumulator -= stepMs;
      }
    }
    for (const id of this.selected) if (!this.battle.heads.some((h) => h.id === id)) this.selected.delete(id);
    if (this.aiming && !this.selected.has(this.aiming.headId)) this.aiming = null;
    this.syncSprites();
    this.draw(delta);
    if (this.battle.outcome && !this.finished) this.finish();
  }

  // ------------------------------------------------------------ drawing

  /** Creates and removes images so there is exactly one set per head, enemy, stump and cloud. */
  private syncSprites(): void {
    const { heads } = getContext(this).data;
    const body = this.bodyCenter();

    const headIds = new Set(this.battle.heads.map((h) => h.id));
    for (const [id, view] of this.heads) {
      if (headIds.has(id)) continue;
      view.sprite.destroy();
      view.jaw.destroy();
      this.heads.delete(id);
    }
    for (const head of this.battle.heads) {
      if (this.heads.has(head.id)) continue;
      const base = this.neckBase(body, head.anchorAngle);
      // A class with its own drawn head shows it as drawn (GAME_DESIGN.md §13); the others share one grey head tinted
      // in the class's colour.
      const own = `battle_head_${head.classId}`;
      const hasOwn = this.hasArt(own);
      const headKey = hasOwn ? own : 'battle_head';
      const sprite = this.add.image(base.x, base.y, headKey).setDepth(DEPTH.heads);
      const jaw = this.add.image(base.x, base.y, `${headKey}_jaw`).setDepth(DEPTH.jaws);
      if (!hasOwn) {
        const tint = color(heads.classes[head.classId]?.color ?? '#cccccc');
        sprite.setTint(tint);
        jaw.setTint(tint);
      }
      const hinge = jawHinge(this.textures, `${headKey}_jaw`);
      jaw.setOrigin(hinge.x / jaw.width, hinge.y / jaw.height);
      // New heads start at the stump and grow out from there.
      this.heads.set(head.id, {
        sprite,
        jaw,
        hinge,
        overlap: (hasOwn ? JAW_OVERLAP_BY_CLASS[head.classId] : undefined) ?? JAW_OVERLAP,
        x: base.x,
        y: base.y,
        lungeUntil: 0,
        lungeTo: base,
        recoilUntil: 0,
        recoilFrom: base,
        phase: this.heads.size * 1.7 + head.anchorAngle,
      });
    }

    const enemyIds = new Set(this.battle.enemies.map((e) => e.id));
    for (const [id, view] of this.enemies) {
      if (enemyIds.has(id)) continue;
      if (this.escaped.has(id)) this.walkOff(view);
      else this.fallDown(view);
      this.enemies.delete(id);
    }
    const allyIds = new Set(this.battle.allies.map((a) => a.id));
    for (const [id, view] of this.allies) {
      if (allyIds.has(id)) continue;
      this.fallDown(view);
      this.allies.delete(id);
    }
    for (const ally of this.battle.allies) {
      if (this.allies.has(ally.id)) continue;
      const feet = this.hexFeet(ally.hex);
      const sprite = this.add.image(feet.x, feet.y, 'battle_broodling').setOrigin(0.5, 1);
      const shadow = this.softShadow(SHADOW.broodling).setPosition(feet.x, feet.y);
      this.allies.set(ally.id, { sprite, shadow, lungeUntil: 0, lungeTo: feet, phase: ally.id * 1.9, feet });
    }
    for (const enemy of this.battle.enemies) {
      if (this.enemies.has(enemy.id)) continue;
      const key = `battle_enemy_${enemy.typeId}`;
      const feet = this.hexFeet(enemy.hex);
      const sprite = this.add.image(feet.x, feet.y, this.textures.exists(key) ? key : 'battle_enemy_manAtArms').setOrigin(0.5, 1);
      const shadow = this.softShadow(SHADOW.soldier).setPosition(feet.x, feet.y);
      const glow = this.add
        .image(feet.x, feet.y, LIGHT_TEXTURE)
        .setScale(BATTLE_LIGHTS.torch.glowSize / LIGHT_TEXTURE_SIZE)
        .setTint(color(getContext(this).data.palette.order.orange))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.glow)
        .setVisible(false);
      this.enemies.set(enemy.id, { sprite, shadow, glow, lungeUntil: 0, lungeTo: feet, phase: enemy.id * 2.3, feet });
    }

    const brazierIds = new Set(this.battle.braziers.map((b) => b.id));
    for (const [id, view] of this.braziers) {
      if (brazierIds.has(id)) continue;
      this.putOut(view);
      this.braziers.delete(id);
    }
    for (const brazier of this.battle.braziers) if (!this.braziers.has(brazier.id)) this.braziers.set(brazier.id, this.brazierView(brazier));

    const stumpIds = new Set(this.battle.stumps.map((s) => s.id));
    for (const [id, sprite] of this.stumpSprites) {
      if (stumpIds.has(id)) continue;
      sprite.destroy();
      this.stumpSprites.delete(id);
    }
    for (const stump of this.battle.stumps) {
      if (!this.stumpSprites.has(stump.id)) this.stumpSprites.set(stump.id, this.add.image(0, 0, 'battle_stump').setDepth(DEPTH.necks - 1));
    }

    const cloudIds = new Set(this.battle.clouds.map(cloudKey));
    for (const [id, puffs] of this.mistPuffs) {
      if (cloudIds.has(id)) continue;
      for (const puff of puffs) puff.destroy();
      this.mistPuffs.delete(id);
    }
    for (const cloud of this.battle.clouds) {
      if (this.mistPuffs.has(cloudKey(cloud))) continue;
      const puffs = boardHexes(this.run.battleRules)
        .filter((h) => hexDistance(h, cloud.center) <= cloud.radius)
        .map((h) => {
          const p = this.hexCenter(h);
          // Soft puffs like the soft patches under them, unless there is a drawn puff.
          const puff = !this.hasArt('battle_mist_puff')
            ? this.add.image(p.x, p.y - 10, LIGHT_TEXTURE).setScale(MIST_PUFF.width / LIGHT_TEXTURE_SIZE, MIST_PUFF.height / LIGHT_TEXTURE_SIZE)
            : this.add.image(p.x, p.y - 10, 'battle_mist_puff');
          return puff.setDepth(DEPTH.mist).setAlpha(0).setData('x0', p.x).setData('hex', hexKey(h));
        });
      this.mistPuffs.set(cloudKey(cloud), puffs);
    }
  }

  private brazierView(brazier: Brazier): BrazierView {
    const feet = this.hexFeet(brazier.at);
    const sprite = this.add.image(feet.x, feet.y, 'battle_brazier').setOrigin(0.5, 1).setDepth(DEPTH.standing + feet.y / 1000);
    const shadow = this.softShadow(SHADOW.broodling).setPosition(feet.x, feet.y);
    const glow = this.add
      .image(feet.x, feet.y - BRAZIER_LIGHT.flameY, LIGHT_TEXTURE)
      .setScale(BRAZIER_LIGHT.glowSize / LIGHT_TEXTURE_SIZE)
      .setTint(color(getContext(this).data.palette.order.orange))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.glow);
    return { sprite, glow, shadow, phase: brazier.id * 1.3 };
  }

  /** A brazier that went out tips over and fades, with a puff of smoke. */
  private putOut(view: BrazierView): void {
    view.glow.destroy();
    this.smokeRing({ x: view.sprite.x, y: view.sprite.y - 8 }, 0);
    this.tweens.add({ targets: view.sprite, angle: 70, alpha: 0, duration: 500, onComplete: () => view.sprite.destroy() });
    this.tweens.add({ targets: view.shadow, alpha: 0, duration: 500, onComplete: () => view.shadow.destroy() });
  }

  /** Puffs of censer smoke going out from `at` over `radius` hexes (0: one puff on the spot). */
  private smokeRing(at: Point, radius: number): void {
    const count = radius === 0 ? 1 : 10;
    const reach = radius * TILE.width;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const puff = this.add
        .image(at.x, at.y, LIGHT_TEXTURE)
        .setScale(MIST_PUFF.width / LIGHT_TEXTURE_SIZE, MIST_PUFF.height / LIGHT_TEXTURE_SIZE)
        .setTint(color(SMOKE.tint))
        .setAlpha(0.7)
        .setDepth(DEPTH.mist);
      this.tweens.add({
        targets: puff,
        x: at.x + Math.cos(angle) * reach,
        y: at.y + Math.sin(angle) * reach * 0.55 - (radius === 0 ? 12 : 0),
        alpha: 0,
        duration: SMOKE.ringMs,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private draw(delta: number): void {
    const rules = this.run.battleRules;
    const now = this.time.now;
    const body = this.bodyCenter();
    this.bodySprite.setPosition(Math.round(body.x), Math.round(body.y)).setDepth(DEPTH.standing + body.y / 1000);
    this.bodyShadow.setPosition(body.x, body.y + SHADOW.body.below);

    for (const enemy of this.battle.enemies) this.drawEnemy(enemy, body, now);
    for (const ally of this.battle.allies) this.drawAlly(ally, now);
    this.drawMist(now);
    this.drawHeads(body, now, delta);

    for (const stump of this.battle.stumps) {
      const p = this.neckBase(body, stump.anchorAngle);
      this.stumpSprites.get(stump.id)?.setPosition(Math.round(p.x), Math.round(p.y)).setTexture(stump.cauterized ? 'battle_scar' : 'battle_stump');
    }

    this.drawMarks();
    this.drawOverlay(body);
    this.drawLights(now);
    const { text } = getContext(this).data;
    this.bodyHpText.setText(`${text.battle.body} ${Math.max(0, Math.ceil(this.battle.body.hp))}/${this.battle.body.maxHp}`);
    const boss = this.battle.enemies.find((e) => rules.enemyTypes[e.typeId]!.boss);
    this.bossText.setText(boss ? (getContext(this).data.enemies.types[boss.typeId]?.displayName ?? boss.typeId) : '');
    this.cards.update(
      this.battle.heads.map((h) => ({ ...h, charge: 1 - h.cooldown / rules.headClasses[h.classId]!.attack.cooldownTicks })),
      this.selected,
    );
    this.drawSkillBar();
    this.updateHint();
  }

  private drawSkillBar(): void {
    const rules = this.run.battleRules;
    const { heads } = getContext(this).data;
    const head = this.finished ? null : this.singleSelected();
    if (!head) {
      this.skillBar.show([], false);
      return;
    }
    const slots = this.battle.ultimatesUnlocked ? [0, 1, 2] : [0, 1];
    const infos = slots.flatMap((slot) => {
      const skill = skillInSlot(this.battle, head, slot, rules);
      if (!skill) return [];
      const waiting = head.pendingSkill?.slot === slot;
      return [
        {
          name: heads.skills[skill.id]?.displayName ?? skill.id,
          cooling: skillCooldown(head, skill.id) / skill.cooldownTicks,
          aiming: waiting || (this.aiming?.headId === head.id && this.aiming.slot === slot),
          unusable: (skill.needsHeld && head.holdingId === null) || (skill.usesMeal && head.meals <= 0),
        },
      ];
    });
    this.skillBar.show(infos, this.battle.tick === 0);
  }

  private drawEnemy(enemy: Enemy, body: Point, now: number): void {
    const view = this.enemies.get(enemy.id);
    if (!view) return;
    const { point, hop } = this.walkerPosition(enemy, enemy.hex);
    let x = point.x;
    let y = point.y + FEET_BELOW_HEX_CENTER;
    view.feet = { x, y };
    view.shadow.setPosition(Math.round(x), Math.round(y));
    // Standing still they shift their weight a little; walking they hop; attacking they lunge.
    y -= hop > 0 ? Math.round(hop * 3) : Math.sin(now / 280 + view.phase) > 0.6 ? 1 : 0;
    // Kneeling in a trance sits a little lower; stunned, they sway.
    const rules = this.run.battleRules;
    if (hasStatus(enemy, 'entranced')) y += 3;
    const reeling = hop === 0 && !enemyCan(enemy, 'canWalk', rules) && !enemyCan(enemy, 'canAttack', rules) && !hasStatus(enemy, 'entranced');
    const channel = enemy.channel ?? null;
    if (channel?.kind === 'brazier') y += CHANNEL_LOOK.stoop;
    const swinging = channel?.kind === 'censer' ? Math.sin(now / 110 + view.phase) * CHANNEL_LOOK.swingDegrees : 0;
    view.sprite.setAngle(reeling ? Math.sin(now / 120 + view.phase) * 6 : swinging);
    if (now < view.lungeUntil) {
      x += Math.sign(view.lungeTo.x - x) * 3;
      y += Math.sign(view.lungeTo.y - y) * 2;
    }
    const facingLeft = hop > 0 ? this.hexCenter(enemy.hex).x < this.hexCenter(enemy.stepFrom).x : x > body.x;
    view.sprite
      .setPosition(Math.round(x), Math.round(y))
      .setFlipX(facingLeft)
      .setDepth(DEPTH.standing + view.feet.y / 1000);
  }

  /** A Broodling: hops when it walks, lunges when it bites, wriggles a little when it stands. */
  private drawAlly(ally: Ally, now: number): void {
    const view = this.allies.get(ally.id);
    if (!view) return;
    const { point, hop } = this.walkerPosition(ally, ally.hex);
    let x = point.x;
    let y = point.y + FEET_BELOW_HEX_CENTER;
    view.feet = { x, y };
    view.shadow.setPosition(Math.round(x), Math.round(y));
    y -= hop > 0 ? Math.round(hop * 4) : Math.sin(now / 200 + view.phase) > 0.7 ? 1 : 0;
    if (now < view.lungeUntil) {
      x += Math.sign(view.lungeTo.x - x) * 3;
      y += Math.sign(view.lungeTo.y - y) * 2;
    }
    const facingLeft = hop > 0 ? this.hexCenter(ally.hex).x < this.hexCenter(ally.stepFrom).x : view.lungeTo.x < x;
    view.sprite
      .setPosition(Math.round(x), Math.round(y))
      .setFlipX(facingLeft)
      .setDepth(DEPTH.standing + view.feet.y / 1000);
  }

  private drawHeads(body: Point, now: number, delta: number): void {
    const rules = this.run.battleRules;
    const follow = 1 - Math.exp(-Math.max(delta, 1) / HEAD_FOLLOW_MS);
    this.necks.clear();
    for (const head of this.battle.heads) {
      const view = this.heads.get(head.id);
      if (!view) continue;
      const base = this.neckBase(body, head.anchorAngle);
      const target = head.targetId !== null ? this.enemies.get(head.targetId) : undefined;
      // A head holding a human (Strangler) is out there with it, like a biting head.
      const melee = rules.headClasses[head.classId]!.attack.melee || (head.holdingId !== null && head.holdingId === head.targetId);
      let want: Point;
      let facing = Math.cos(head.anchorAngle) >= 0 ? 1 : -1;
      if (target && melee) {
        // Biting: right beside the enemy, at chest height, on the side facing the body.
        const side = target.feet.x >= body.x ? 1 : -1;
        want = { x: target.feet.x - side * 17, y: target.feet.y - 21 };
        facing = side;
      } else if (target) {
        // Spitting or breathing from the body: leaning towards the enemy.
        const dx = target.feet.x - base.x;
        const dy = target.feet.y - base.y;
        const d = Math.hypot(dx, dy) || 1;
        want = { x: base.x + (dx / d) * 22, y: base.y + (dy / d) * 12 - 20 };
        facing = dx >= 0 ? 1 : -1;
      } else {
        // Resting: raised above its side of the body, swaying a little.
        want = {
          x: base.x + Math.cos(head.anchorAngle) * 16 + Math.sin(now / 700 + view.phase) * 2,
          y: base.y + Math.sin(head.anchorAngle) * 8 - 22 + Math.cos(now / 900 + view.phase) * 1.5,
        };
      }
      view.x += (want.x - view.x) * follow;
      view.y += (want.y - view.y) * follow;
      let x = view.x;
      let y = view.y;
      // How far into its bite the head is: 0 at rest, 1 with the mouth wide open, half way through the lunge.
      let bite = 0;
      if (now < view.lungeUntil) {
        const dx = view.lungeTo.x - x;
        const dy = view.lungeTo.y - y;
        const d = Math.hypot(dx, dy) || 1;
        x += (dx / d) * 6;
        y += (dy / d) * 6;
        bite = Math.sin((1 - (view.lungeUntil - now) / HEAD_LUNGE_MS) * Math.PI);
      }
      if (now < view.recoilUntil) {
        const dx = x - view.recoilFrom.x;
        const dy = y - view.recoilFrom.y;
        const d = Math.hypot(dx, dy) || 1;
        const jolt = HEAD_RECOIL_PX * Math.sin(((view.recoilUntil - now) / HEAD_RECOIL_MS) * Math.PI);
        x += (dx / d) * jolt;
        y += (dy / d) * jolt;
      }
      x = Math.round(x);
      y = Math.round(y);
      this.drawNeck(base, { x, y }, facing);
      view.sprite.setPosition(x, y).setFlipX(facing < 0);
      // The jaw hangs under the head and turns around its back end; mirrored (negative scale) when facing left,
      // so it still turns around that end. Its image is as wide as the head's, centred under it.
      view.jaw
        .setPosition(x + facing * (view.hinge.x - view.jaw.width / 2), y + view.sprite.height / 2 - view.overlap + view.hinge.y)
        .setScale(facing, 1)
        .setAngle(facing * bite * JAW_OPEN_DEGREES);
    }
  }

  /** The middle of a drawn head with its jaw, and how far it reaches from there sideways and up and down. */
  private headShape(view: HeadView): { x: number; y: number; halfWidth: number; halfHeight: number } {
    const top = view.y - view.sprite.height / 2;
    const bottom = view.y + view.sprite.height / 2 - view.overlap + view.jaw.height;
    return { x: view.x, y: (top + bottom) / 2, halfWidth: view.sprite.width / 2, halfHeight: (bottom - top) / 2 };
  }

  /**
   * A neck as a chain of discs rising from the body in an arc, thinner towards the head, in the layers of NECK_LAYERS;
   * `facing` is where the head looks (1 right, -1 left).
   */
  private drawNeck(from: Point, to: Point, facing: number): void {
    const bend = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 18 };
    const length = Math.hypot(bend.x - from.x, bend.y - from.y) + Math.hypot(to.x - bend.x, to.y - bend.y);
    const discs = Math.max(8, Math.ceil(length / NECK_DISC_SPACING));
    const spine = Array.from({ length: discs + 1 }, (_, i) => {
      const t = i / discs;
      return {
        x: (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * bend.x + t * t * to.x,
        y: (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * bend.y + t * t * to.y,
        radius: NECK_RADIUS.body + (NECK_RADIUS.head - NECK_RADIUS.body) * t,
      };
    });
    for (const layer of NECK_LAYERS) {
      this.necks.fillStyle(layer.color);
      for (const p of spine) {
        const x = p.x + facing * layer.toward * p.radius;
        const y = p.y + layer.down * p.radius;
        this.necks.fillCircle(Math.round(x), Math.round(y), p.radius * layer.size);
      }
    }
  }

  /** Mist: tinted hexes under each cloud, and puffs drifting over it (yellow-green when it has turned to acid). */
  private drawMist(now: number): void {
    const { palette } = getContext(this).data;
    const rules = this.run.battleRules;
    const cover = new Map<string, { alpha: number; acid: boolean }>();
    // Censer smoke and braziers keep the Mist off their hexes.
    const cleared = new Set(boardHexes(rules).filter((h) => isClearOfMist(this.battle, h)).map(hexKey));
    for (const cloud of this.battle.clouds) {
      const acid = isAcid(this.battle, cloud);
      // Thins out over its last second.
      const fade = Math.max(0, Math.min(1, (cloud.untilTick - this.battle.tick) / rules.ticksPerSecond));
      for (const h of boardHexes(rules)) {
        if (hexDistance(h, cloud.center) > cloud.radius || cleared.has(hexKey(h))) continue;
        const prev = cover.get(hexKey(h));
        cover.set(hexKey(h), { alpha: Math.max(prev?.alpha ?? 0, fade), acid: (prev?.acid ?? false) || acid });
      }
      (this.mistPuffs.get(cloudKey(cloud)) ?? []).forEach((puff, i) => {
        const drift = Math.round(Math.sin(now / 900 + i * 1.3 + cloud.id) * 3);
        puff
          .setX((puff.getData('x0') as number) + drift)
          .setTint(color(acid ? palette.underground.bioluminescence : palette.mist))
          .setAlpha(cleared.has(puff.getData('hex') as string) ? 0 : (acid ? 0.55 : 0.45) * fade);
      });
    }
    // Where censer smoke hangs: a grey-brown haze, thinning over its last second.
    const smoke = new Map<string, number>();
    for (const s of this.battle.smokes) {
      const fade = Math.max(0, Math.min(1, (s.untilTick - this.battle.tick) / rules.ticksPerSecond));
      for (const h of boardHexes(rules)) if (hexDistance(h, s.center) <= s.radius) smoke.set(hexKey(h), Math.max(smoke.get(hexKey(h)) ?? 0, fade));
    }
    for (const [key, tile] of this.mistTiles) {
      const c = cover.get(key);
      const haze = smoke.get(key);
      tile.setVisible(c !== undefined || haze !== undefined);
      if (c) tile.setTint(color(c.acid ? palette.underground.bioluminescence : palette.mist)).setAlpha((c.acid ? 0.35 : 0.28) * c.alpha);
      else if (haze !== undefined) tile.setTint(color(SMOKE.tint)).setAlpha(SMOKE.alpha * haze);
    }
    for (const [key, tile] of this.dryTiles) {
      const [q, r] = key.split(',').map(Number);
      tile.setVisible(dryingBrazier(this.battle, { q: q!, r: r! }) !== null).setAlpha(DRY.alpha);
    }
  }

  /**
   * Hex outlines: one line round where the selected heads reach, and a ring round each enemy they can take (orange) or
   * were sent at (red), and round where the body is going. Drawn again only when one of them changes.
   */
  private drawMarks(): void {
    const rules = this.run.battleRules;
    const center = this.battle.body.center;
    const picked = this.finished ? [] : this.battle.heads.filter((h) => this.selected.has(h.id));
    const rangeOf = (h: BattleHead): number => rules.headClasses[h.classId]!.attack.range;
    const ordered = new Set(picked.map((h) => h.orderTargetId));
    const rings: Array<{ hex: Hex; tint: number }> = [];
    if (picked.length > 0) {
      for (const enemy of this.battle.enemies) {
        if (ordered.has(enemy.id)) rings.push({ hex: enemy.hex, tint: 0xff5030 });
        else if (picked.some((h) => bodyDistance(center, enemy.hex) <= rangeOf(h))) rings.push({ hex: enemy.hex, tint: 0xffa030 });
      }
    }
    const target = this.finished ? null : this.battle.body.moveTarget;
    if (target) rings.push({ hex: target, tint: 0xe8f0e0 });
    // While aiming a skill, its own reach.
    const aimedHead = this.aiming ? this.battle.heads.find((h) => h.id === this.aiming!.headId) : undefined;
    const aimedSkill = aimedHead ? skillInSlot(this.battle, aimedHead, this.aiming!.slot, rules) : null;
    const aimReach = aimedSkill && (aimedSkill.target === 'enemy' || aimedSkill.target === 'hex') ? aimedSkill.range : null;
    const reach = aimReach ?? (picked.length > 0 ? Math.max(...picked.map(rangeOf)) : 0);
    const shown = `${hexKey(center)}|${reach}|${rings.map((r) => `${hexKey(r.hex)}:${r.tint}`).join(',')}`;
    const view = this.reach;
    if (shown === view.shown) return;
    view.shown = shown;
    view.glow.clear();
    view.line.clear();
    const stroke = (outline: Array<{ x: number; y: number }>, tint: number, alpha: number): void => {
      const points = roundCorners(outline, MARK_LINE.rounding).map((p) => new Phaser.Math.Vector2(p.x, p.y));
      view.glow.lineStyle(MARK_LINE.glowWidth, tint, MARK_LINE.glowAlpha).strokePoints(points, true, true);
      view.line.lineStyle(MARK_LINE.width, tint, alpha).strokePoints(points, true, true);
    };
    if (reach > 0) {
      // With the body's own hexes, so the line goes only round the outside.
      const area = boardHexes(rules).filter((h) => bodyDistance(center, h) <= reach);
      const tint = color(getContext(this).data.palette.underground.bioluminescence);
      for (const outline of hexOutlines(area, LAYOUT)) stroke(outline, tint, 0.85);
    }
    for (const ring of rings) stroke(hexOutlines([ring.hex], LAYOUT)[0]!, ring.tint, 0.95);
  }

  /** Torches light the board warm around them, acid clouds glow a little, and the board darkens towards its edges. */
  private drawLights(now: number): void {
    const { palette } = getContext(this).data;
    const rules = this.run.battleRules;
    const lights: Light[] = [{ ...BATTLE_LIGHTS.middle }];
    const { torch } = BATTLE_LIGHTS;
    for (const enemy of this.battle.enemies) {
      const view = this.enemies.get(enemy.id);
      if (!view) continue;
      const burning = canCauterize(this.battle, enemy, rules);
      view.glow.setVisible(burning);
      if (!burning) continue;
      const flicker = 1 - torch.flicker * (0.5 + 0.5 * Math.sin(now / 90 + view.phase) * Math.sin(now / 37 + view.phase * 2));
      const flame = { x: view.sprite.x + (view.sprite.flipX ? -TORCH_FLAME.x : TORCH_FLAME.x), y: view.sprite.y - TORCH_FLAME.y };
      view.glow.setPosition(flame.x, flame.y).setAlpha(torch.glowAlpha * flicker);
      lights.push({ ...flame, radius: torch.radius, color: color(palette.order.orange), strength: torch.strength * flicker });
    }
    for (const beacon of this.battle.beacons) {
      const p = this.hexCenter(beacon.at);
      lights.push({ x: p.x, y: p.y - 18, radius: 70, color: 0xcfe8ff, strength: 0.35 });
    }
    for (const view of this.braziers.values()) {
      const flicker = 1 - BRAZIER_LIGHT.flicker * (0.5 + 0.5 * Math.sin(now / 80 + view.phase) * Math.sin(now / 41 + view.phase * 2));
      view.glow.setAlpha(BRAZIER_LIGHT.glowAlpha * flicker);
      lights.push({ x: view.glow.x, y: view.glow.y, radius: BRAZIER_LIGHT.radius, color: color(palette.order.orange), strength: BRAZIER_LIGHT.strength * flicker });
    }
    const flame = this.flame && this.battle.flame ? this.flame.update(this.battle.flame, now) : null;
    if (flame) lights.push(flame);
    for (const cloud of this.battle.clouds) {
      if (!isAcid(this.battle, cloud)) continue;
      const c = this.hexCenter(cloud.center);
      lights.push({ x: c.x, y: c.y, radius: (cloud.radius + 1) * TILE.width, color: color(palette.underground.bioluminescence), strength: BATTLE_LIGHTS.acid });
    }
    this.light.draw(lights);
  }

  /** HP bars, status marks, the selection ring, the order line, stump timers. */
  private drawOverlay(body: Point): void {
    const g = this.overlay;
    const rules = this.run.battleRules;
    const { combos } = getContext(this).data;
    g.clear();

    for (const enemy of this.battle.enemies) {
      const view = this.enemies.get(enemy.id);
      if (!view) continue;
      const top = view.feet.y - 44;
      hpBar(g, view.feet.x, top, 18, enemy.hp / enemy.maxHp, 0xd04030);
      if (enemy.armorBroken) {
        g.lineStyle(1, 0xd9a93b);
        g.strokeRect(Math.round(view.feet.x - 10) - 0.5, Math.round(top) - 1.5, 21, 5);
      }
      // One small square per status above the HP bar; grey = torch out.
      const marks = enemy.statuses.map((s) => color(combos.statuses[s.id]?.color ?? '#ffffff'));
      if (this.battle.tick < enemy.torchOutUntilTick) marks.push(0x777777);
      // Blessed by a censer: a gold mark.
      if (enemy.boost && this.battle.tick < enemy.boost.untilTick) marks.push(color(getContext(this).data.palette.order.gold));
      marks.forEach((fill, i) => {
        const x = Math.round(view.feet.x - 9 + i * 5);
        const y = Math.round(top - 6);
        g.fillStyle(0x000000);
        g.fillRect(x, y, 4, 4);
        g.fillStyle(fill);
        g.fillRect(x + 1, y + 1, 2, 2);
      });
      if (enemy.cauterizingStumpId !== null) {
        const stump = this.battle.stumps.find((s) => s.id === enemy.cauterizingStumpId);
        if (stump) hpBar(g, view.feet.x, view.feet.y + 3, 18, stump.cauterizeProgress / cauterizeTicksFor(this.battle, enemy, rules), 0xffa030);
      }
      // A swing of the censer or a brazier being set down: how far along it is (stop it before it fills).
      if (enemy.channel) {
        const type = rules.enemyTypes[enemy.typeId]!;
        const total = enemy.channel.kind === 'censer' ? (type.censer?.swingTicks ?? 1) : (type.braziers?.setDownTicks ?? 1);
        hpBar(g, view.feet.x, view.feet.y + 3, 18, 1 - (enemy.channel.untilTick - this.battle.tick) / total, color(SMOKE.tint));
      }
      // A Tithe Collector counting what the hydra has.
      const collectTicks = rules.enemyTypes[enemy.typeId]!.collectTicks;
      if (collectTicks !== null && !enemy.collected && (enemy.collectProgress ?? 0) > 0) {
        hpBar(g, view.feet.x, view.feet.y + 3, 18, (enemy.collectProgress ?? 0) / collectTicks, color(getContext(this).data.palette.order.gold));
      }
    }
    for (const ally of this.battle.allies) {
      const view = this.allies.get(ally.id);
      if (view) hpBar(g, view.feet.x, view.feet.y - 18, 12, ally.hp / ally.maxHp, 0x7fc05a);
    }
    // The boss's HP, in the top bar beside his name.
    const boss = this.battle.enemies.find((e) => rules.enemyTypes[e.typeId]!.boss);
    this.bossBar.clear();
    if (boss) {
      const x = Math.round(this.bossText.x + this.bossText.width + 6);
      this.bossBar.fillStyle(0x3a1a14);
      this.bossBar.fillRect(x - 1, 5, BOSS_BAR.width + 2, 6);
      this.bossBar.fillStyle(color(getContext(this).data.palette.order.fire));
      this.bossBar.fillRect(x, 6, Math.round(BOSS_BAR.width * Math.max(0, boss.hp / boss.maxHp)), 4);
    }
    for (const head of this.battle.heads) {
      const view = this.heads.get(head.id);
      if (!view) continue;
      const shape = this.headShape(view);
      hpBar(g, shape.x, shape.y - shape.halfHeight - 4, 20, head.hp / head.maxHp, 0x7fc05a);
      if (!this.selected.has(head.id)) continue;
      g.lineStyle(1, 0xc6e04a);
      g.strokeEllipse(Math.round(shape.x), Math.round(shape.y), shape.halfWidth * 2 + 6, shape.halfHeight * 2 + 6);
      const ordered = head.orderTargetId !== null ? this.enemies.get(head.orderTargetId) : undefined;
      if (ordered) {
        g.lineStyle(1, 0xff5030, 0.7);
        g.lineBetween(shape.x, shape.y, ordered.feet.x, ordered.feet.y - 16);
      }
    }
    // Acid pools: the hexes they cover; beacons: a pale light on their hex.
    for (const pool of this.battle.pools) {
      for (const h of boardHexes(rules)) {
        if (hexDistance(h, pool.center) > pool.radius) continue;
        const p = this.hexCenter(h);
        g.fillStyle(color(combos.statuses[pool.status]?.color ?? '#b7d13a'), 0.22);
        g.fillEllipse(p.x, p.y, TILE.width * 0.8, TILE.width * 0.42);
      }
    }
    for (const beacon of this.battle.beacons) {
      const p = this.hexCenter(beacon.at);
      const pulse = 0.6 + 0.4 * Math.sin(this.time.now / 160);
      g.fillStyle(0xcfe8ff, 0.5 * pulse);
      g.fillCircle(p.x, p.y - 18, 4);
      g.lineStyle(1, 0xcfe8ff, 0.7);
      g.lineBetween(p.x, p.y - 14, p.x, p.y);
    }
    // Regrowth timer under each open stump.
    for (const stump of this.battle.stumps) {
      if (stump.cauterized) continue;
      const p = this.neckBase(body, stump.anchorAngle);
      hpBar(g, p.x, p.y + 6, 12, 1 - (stump.regrowAtTick - this.battle.tick) / rules.regrowTicks, 0xc6e04a);
    }
  }

  private fallDown(view: EnemyView | AllyView): void {
    view.shadow.destroy();
    if ('glow' in view) view.glow.destroy();
    this.tweens.add({ targets: view.sprite, alpha: 0, y: view.sprite.y + 4, duration: 500, onComplete: () => view.sprite.destroy() });
  }

  /** Off the edge of the board, still standing: away from the body, fading. */
  private walkOff(view: EnemyView): void {
    view.shadow.destroy();
    view.glow.destroy();
    const away = view.sprite.x >= this.bodyCenter().x ? 1 : -1;
    this.tweens.add({ targets: view.sprite, alpha: 0, x: view.sprite.x + away * 20, duration: 700, onComplete: () => view.sprite.destroy() });
  }

  private showEvents(events: readonly BattleEvent[], now: number): void {
    const { text, combos, palette } = getContext(this).data;
    const body = this.bodyCenter();
    const above = { x: body.x, y: body.y - 40 };
    for (const event of events) {
      this.soundOf(event);
      switch (event.type) {
        case 'hit':
          this.showHit(event, now);
          break;
        case 'severed':
          this.floatText(above, text.battle.severed.replace('{name}', event.name), '#ff8060');
          this.cameras.main.shake(120, 0.004);
          break;
        case 'regrown':
          this.floatText(above, text.battle.regrown, '#c6e04a');
          break;
        case 'cauterized':
          this.floatText(above, text.battle.cauterized, '#ffcf5c');
          break;
        case 'combo': {
          const name = combos.combos.find((c) => c.id === event.comboId)?.displayName ?? event.comboId;
          const at = this.hexFeet(event.at);
          this.floatText({ x: at.x, y: at.y - 50 }, name, palette.order.gold, '12px');
          this.slowdownLeft = COMBO_SLOWDOWN_MS;
          this.combosSeen.push(event.comboId);
          this.sayComboLines(event);
          if (discoverCombo(event.comboId)) this.floatText({ x: at.x, y: at.y - 64 }, text.battle.codexNew, '#f2ead0', '9px');
          break;
        }
        case 'skill': {
          const view = this.heads.get(event.headId);
          if (!view) break;
          const name = event.worked ? (getContext(this).data.heads.skills[event.skillId]?.displayName ?? event.skillId) : text.battle.skillFizzled;
          this.floatText({ x: view.x, y: view.y - 22 }, name, event.worked ? '#c6e04a' : '#9fb0a0');
          break;
        }
        case 'status': {
          if (QUIET_STATUSES.has(event.status)) break;
          const status = combos.statuses[event.status];
          const feet = this.enemies.get(event.enemyId)?.feet ?? this.hexFeet(event.at);
          if (status) this.floatText({ x: feet.x, y: feet.y - 56 }, status.displayName, status.color, '9px');
          break;
        }
        case 'devoured': {
          const at = this.hexFeet(event.at);
          this.floatText({ x: at.x, y: at.y - 30 }, text.battle.eaten, '#d98a6a');
          break;
        }
        case 'collected': {
          const at = this.enemies.get(event.enemyId)?.feet ?? this.hexFeet(event.at);
          this.floatText({ x: at.x, y: at.y - 50 }, text.battle.collected, palette.order.gold);
          break;
        }
        case 'escaped': {
          this.escaped.add(event.enemyId);
          const at = this.hexFeet(event.at);
          this.floatText({ x: at.x, y: at.y - 50 }, text.battle.escaped, palette.order.orange);
          break;
        }
        case 'allyKilled': {
          const at = this.hexFeet(event.at);
          this.floatText({ x: at.x, y: at.y - 24 }, text.battle.allyKilled, '#ff8060', '9px');
          break;
        }
        case 'mood':
        case 'badIdea': {
          const head = this.battle.heads.find((h) => h.id === event.headId);
          const view = this.heads.get(event.headId);
          if (!head || !view) break;
          const template = event.type === 'badIdea' ? text.battle.badIdea : event.mood === 'rage' ? text.battle.rage : text.battle.grief;
          this.floatText({ x: view.x, y: view.y - 24 }, template.replace('{name}', head.name), event.type === 'badIdea' ? '#d28fa4' : '#e3d6b4');
          break;
        }
        case 'rummage': {
          const view = this.heads.get(event.headId);
          if (view) this.floatText({ x: view.x, y: view.y - 24 }, text.battle.rummage[event.find] ?? event.find, '#d28fa4');
          break;
        }
        case 'censer': {
          const at = this.enemies.get(event.enemyId)?.feet ?? this.hexFeet(event.at);
          if (event.what === 'swung') {
            this.smokeRing({ x: at.x, y: at.y - 10 }, event.radius);
            this.floatText({ x: at.x, y: at.y - 50 }, text.battle.censerSwung, palette.order.gold);
          } else if (event.what === 'interrupted') this.floatText({ x: at.x, y: at.y - 50 }, text.battle.censerInterrupted, '#e3d6b4', '9px');
          else if (event.what === 'cracked') this.floatText({ x: at.x, y: at.y - 50 }, text.battle.censerCracked, '#e3d6b4');
          break;
        }
        case 'brazier': {
          const at = this.hexFeet(event.at);
          if (event.what === 'lit') this.floatText({ x: at.x, y: at.y - 40 }, text.battle.brazierLit, palette.order.orange, '9px');
          else if (event.what === 'out') this.floatText({ x: at.x, y: at.y - 40 }, text.battle.brazierOut, '#c6e04a', '9px');
          break;
        }
        case 'flame': {
          // The Eternal Flame doused (a skill, a man thrown at it), or out at last.
          const fire = this.flame?.fire ?? this.hexFeet(event.at);
          const words = getContext(this).data.castle.texts;
          if (event.what === 'doused') this.floatText({ x: fire.x, y: fire.y - 14 }, words.flameDoused, '#c6e04a', '9px');
          else {
            this.smokeRing(fire, 1);
            this.floatText({ x: fire.x, y: fire.y - 20 }, words.flameOut, palette.order.gold, '12px');
          }
          break;
        }
        case 'flameKeeps': {
          // Said once in a while, not at every blow that would have felled him.
          const view = this.enemies.get(event.enemyId);
          if (now - this.flameKeptSaidAt < FLAME_KEEPS_EVERY_MS) break;
          this.flameKeptSaidAt = now;
          if (view) this.floatText({ x: view.feet.x, y: view.feet.y - 56 }, getContext(this).data.castle.texts.flameKeeps, palette.order.fire, '9px');
          break;
        }
        default:
          break;
      }
    }
  }

  /** The sound of a moment of the battle (sounds.json cues.battle). */
  private soundOf(event: BattleEvent): void {
    let cue: string | null = null;
    if (event.type === 'hit') {
      if ((event.attacker === 'head' || event.attacker === 'combo') && event.targetKind === 'enemy') cue = 'headHits';
      else if (event.attacker === 'enemy' && (event.targetKind === 'head' || event.targetKind === 'body')) cue = 'hydraHurt';
    } else if (event.type === 'brazier') cue = event.what === 'out' ? 'brazierOut' : null;
    else if (event.type === 'flame') cue = event.what === 'out' ? 'flameOut' : 'flameDoused';
    else if (['severed', 'regrown', 'cauterized', 'combo', 'skill', 'devoured', 'enemyKilled'].includes(event.type)) cue = event.type;
    if (cue) playCue(this, 'battle', cue);
  }

  /**
   * What the heads (or the human) say when a combo goes off (combos.json "lines"), one line after another, over the
   * speaker: a head of the named class, preferably one that took part; "any": the heads that took part, in turn.
   */
  private sayComboLines(event: Extract<BattleEvent, { type: 'combo' }>): void {
    const lines = getContext(this).data.combos.combos.find((c) => c.id === event.comboId)?.lines ?? [];
    if (lines.length === 0) return;
    const taking = event.headIds.map((id) => this.battle.heads.find((h) => h.id === id)).filter((h): h is BattleHead => h !== undefined);
    const used = new Set<string>();
    lines.forEach((line, i) => {
      let at: Point | null = null;
      if (line.speaker === 'enemy') {
        const feet = event.enemyId !== null ? this.enemies.get(event.enemyId)?.feet : undefined;
        const p = feet ?? this.hexFeet(event.at);
        at = { x: p.x, y: p.y - 64 };
      } else {
        const pool = line.speaker === 'any' ? taking : [...taking, ...this.battle.heads].filter((h) => h.classId === line.speaker);
        const head = pool.find((h) => !used.has(h.id)) ?? pool[0];
        const view = head ? this.heads.get(head.id) : undefined;
        if (head && view) {
          used.add(head.id);
          at = { x: view.x, y: view.y - 30 };
        }
      }
      if (!at) return;
      const words = this.add
        .text(Math.round(at.x), Math.round(at.y), line.text, {
          fontFamily: FONT.story,
          fontStyle: 'italic',
          fontSize: '10px',
          color: '#f2ead0',
          stroke: '#05090a',
          strokeThickness: 3,
          align: 'center',
          wordWrap: { width: 160 },
        })
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.text + 1)
        .setAlpha(0);
      this.tweens.chain({
        targets: words,
        tweens: [
          { alpha: 1, delay: i * COMBO_LINE_MS, duration: 150 },
          { alpha: 0, delay: COMBO_LINE_MS - 300, duration: 150 },
        ],
        onComplete: () => words.destroy(),
      });
    });
  }

  /** Who hit whom: the attacker lunges, the one hit flashes. */
  private showHit(event: Extract<BattleEvent, { type: 'hit' }>, now: number): void {
    const hitAt = this.hexFeet(event.at);
    if (event.attacker === 'head' && typeof event.attackerId === 'string') {
      const view = this.heads.get(event.attackerId);
      if (view) Object.assign(view, { lungeUntil: now + HEAD_LUNGE_MS, lungeTo: { x: hitAt.x, y: hitAt.y - 16 } });
    }
    if (event.attacker === 'ally' && typeof event.attackerId === 'number') {
      const view = this.allies.get(event.attackerId);
      if (view) Object.assign(view, { lungeUntil: now + 120, lungeTo: { x: hitAt.x, y: hitAt.y } });
    }
    const headHit = event.targetKind === 'head' ? this.heads.get(event.targetId as string) : undefined;
    const allyHit = event.targetKind === 'ally' ? this.allies.get(event.targetId as number) : undefined;
    if (event.attacker === 'enemy' && typeof event.attackerId === 'number') {
      const view = this.enemies.get(event.attackerId);
      const target = headHit ? { x: headHit.x, y: headHit.y } : allyHit ? allyHit.feet : this.bodyCenter();
      if (view) Object.assign(view, { lungeUntil: now + 120, lungeTo: target });
      if (view && headHit) Object.assign(headHit, { recoilUntil: now + HEAD_RECOIL_MS, recoilFrom: { x: view.feet.x, y: view.feet.y - 20 } });
    }
    const sprite =
      event.targetKind === 'enemy'
        ? this.enemies.get(event.targetId as number)?.sprite
        : event.targetKind === 'head'
          ? headHit?.sprite
          : event.targetKind === 'ally'
            ? allyHit?.sprite
            : this.bodySprite;
    if (sprite) this.flash(sprite);
    if (headHit) this.flash(headHit.jaw);
  }

  private flash(sprite: Phaser.GameObjects.Image): void {
    const originalTint = sprite.tint;
    sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(70, () => {
      if (!sprite.active) return;
      sprite.setTintMode(Phaser.TintModes.MULTIPLY).setTint(originalTint);
    });
  }

  private floatText(at: Point, message: string, textColor: string, fontSize = '10px'): void {
    const label = this.add
      .text(Math.round(at.x), Math.round(at.y), message, {
        fontFamily: FONT.callout,
        fontSize,
        color: textColor,
        backgroundColor: '#000000aa',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.text);
    this.tweens.add({ targets: label, y: label.y - 16, alpha: 0, delay: 700, duration: 700, onComplete: () => label.destroy() });
  }

  // ------------------------------------------------------------ end of battle

  private finish(): void {
    this.finished = true;
    this.updateButtons();
    this.drawMarks();
    const { palette, text } = getContext(this).data;
    const { width } = SCREEN;
    const won = this.battle.outcome === 'won';
    playCue(this, 'battle', won ? 'won' : 'lost');
    const result = battleResult(this.battle, this.run.battleRules);

    const panel = this.add.container(width / 2, ARENA_TOP + 110).setDepth(DEPTH.ui + 10);
    const box = this.add.rectangle(0, 0, 300, 90, color(palette.underground.black), 0.95).setStrokeStyle(1, color(won ? palette.underground.bioluminescence : palette.order.bannerRed));
    const title = this.add
      .text(0, -22, won ? text.battle.victoryTitle : text.battle.defeatTitle, {
        fontFamily: FONT.title,
        fontSize: '13px',
        color: won ? '#e8f0e0' : palette.order.fire,
        align: 'center',
        wordWrap: { width: 280 },
      })
      .setOrigin(0.5);
    const button = new Button(
      this,
      0,
      22,
      text.battle.continueButton,
      { width: 120, height: 24, fill: color(palette.underground.deepTeal), border: color(palette.underground.bioluminescence), textColor: '#ffffff', fontSize: '11px' },
      () => {
        this.run.finishBattle(result);
        this.scene.start(SceneKey.Map);
      },
    );
    panel.add([box, title, button]);
  }
}

/**
 * The point a lower jaw turns around: the top of its back end (its leftmost drawn column), in screen units from the
 * image's corner. Images have more pixels per unit (useDensity), so their pixels are counted and then divided.
 */
function jawHinge(textures: Phaser.Textures.TextureManager, key: string): Point {
  const frame = textures.getFrame(key);
  const density = frame.source.resolution || 1;
  for (let x = 0; x < frame.cutWidth; x++) {
    for (let y = 0; y < frame.cutHeight; y++) if ((textures.getPixelAlpha(x, y, key) ?? 0) > 0) return { x: x / density, y: y / density };
  }
  return { x: frame.width / 2, y: 0 }; // an empty jaw (the placeholder head has its jaw drawn in)
}

function cloudKey(cloud: MistCloud): string {
  return `${cloud.id}@${hexKey(cloud.center)}`;
}

function hpBar(g: Phaser.GameObjects.Graphics, cx: number, y: number, width: number, share: number, fill: number): void {
  const x = Math.round(cx - width / 2);
  g.fillStyle(0x000000, 0.8);
  g.fillRect(x - 1, Math.round(y) - 1, width + 2, 4);
  g.fillStyle(fill);
  g.fillRect(x, Math.round(y), Math.round(width * Math.max(0, Math.min(1, share))), 2);
}
