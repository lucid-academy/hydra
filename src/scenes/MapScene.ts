// Strategic map: the underground or the surface (the map the hydra is on) seen from a slant (like the battle board),
// drawn from the run state. Going up or down a Passage starts the scene again on the other map.
// The ground painted as one surface in each biome's look (mapGround.ts, GAME_DESIGN.md §13), rock raised into blocks,
// under soft darkness and light (mapLight.ts), decorations in clumps, and things standing on their hexes:
// the lair, encounters, shrines, places, thresholds and finds. Hints float over known hexes: draughts near hidden
// thresholds, and echoes at the edge of the known map. Drag to look around; tap a highlighted hex to move there,
// a closed threshold to go and deal with it, and the place the hydra stands on to open its panel.
// Things cast soft shadows, and one line goes around where the hydra can go. On the surface, mist lies over the ground
// and the light follows the day and the night.

import * as Phaser from 'phaser';
import type { GameData } from '../data';
import { cityArt, HUSHED_CITY, landBiome } from '../assets/cityArt';
import { MAP_COLUMN_WIDTH, MAP_FEET_BELOW_HEX_CENTER, MAP_GATE_FEET_BELOW_HEX_CENTER, MAP_ROW_HEIGHT, MAP_TILE } from '../assets/mapArt';
import type { DecorationKind } from '../assets/mapArt';
import { HEX_DIRECTIONS, hex, hexAdd, hexDistance, hexEquals, hexKey, hexNeighbors, hexToPixel, pixelToHex } from '../sim/hex';
import type { Hex, HexLayout } from '../sim/hex';
import { laneFlow } from '../sim/map';
import type { Layer, LayerMap, MapObject, RaidMark, Tile, Visibility } from '../sim/map';
import { Rng } from '../sim/rng';
import { depthNow, encountersRevealed, hasMist, hiddenUnlessWithin, interestOf, isNight, knownDraughts, levelOf, mapOf, mistAt, questSealedEvents, silentNow, sporeCloudKeys, visibilityOf } from '../sim/turn';
import type { UndergroundLevel } from '../sim/turn';
import type { RunEvent } from '../sim/turn';
import { SCREEN } from '../scaling';
import { exposeInspectable, exposeMapBusy, exposeRaidShow, exposeMapLoad, exposeMapMist, exposeReachable, exposeRunSummary, markReady } from '../testHooks';
import { color, getContext } from './context';
import { hexOutlines } from './hexOutline';
import { biomeTestColor } from '../ui/testColors';
import { MapReach } from './mapReach';
import { landCard } from './landCard';
import { onKeyDown } from '../ui/keys';
import { MapGround } from './mapGround';
import { OrderTokens } from './mapOrder';
import { WormTokens } from './mapWorms';
import { WorldEventMarks } from './mapWorldEvents';
import { WallMotion } from './wallMotion';
import { holesHere } from '../sim/turn/breakthroughs';
import { setCampMotion } from './campMotion';
import { MapLife } from './mapLife';
import { idleHydra, printOffsets } from './mapHydra';
import { STANDING, footfallsBetween, gaitPose } from './hydraGait';
import type { GaitPose } from './hydraGait';
import { TrackMarks } from './mapTracks';
import { stepOptions } from './hexKeys';
import type { StepKey } from './hexKeys';
import { biomeScenery, framesOf, hasPicture, mapObjectScale, sceneryKit, softPatchesKey } from './mapScenery';
import type { BiomeScenery } from './mapScenery';
import { planCityBuildings } from './cityBuildings';
import { planScenery, planSurfaceScenery } from './sceneryPlan';
import type { ScenePiece, SceneryKit } from './sceneryPlan';
import { LIGHT_TEXTURE, LIGHT_TEXTURE_SIZE, MapLight, SHADOW_TEXTURE, SHADOW_TEXTURE_WIDTH, SURFACE_AMBIENT, makeSoftTextures } from './mapLight';
import type { Light } from './mapLight';
import { MapMist } from './mapMist';
import { playRaid, waterlineOrigin } from './mapRaid';
import { lineages } from './LineageKeeper';
import { getRun, startNewRun } from './RunController';
import type { RunController } from './RunController';
import { SceneKey } from './sceneKeys';
import { MapInterest } from './mapInterest';
import { subjectKeys } from '../sim/codex';
import { wormAt } from '../sim/turn/worms';
import { HD_DENSITY, pageScale, pinnedToScreen, useDensity, viewScale } from './view';
import { FONT } from '../ui/fonts';
import { playCue, setAmbience, setSilence, soundBoard } from '../audio/SoundBoard';
import { saveSettings } from '../save/settings';
import type { MapView, Settings } from '../save/settings';

/** What lies under a marked part of the screen (describeForTest). */
export interface TestSpot {
  hex: { q: number; r: number };
  known: string;
  biome: string | null;
  terrain: string | null;
  object: Record<string, unknown> | null;
  objectPicture: string | null;
  pictures: string[];
}

const LAYOUT: HexLayout = { columnWidth: MAP_COLUMN_WIDTH, rowHeight: MAP_ROW_HEIGHT, originX: 0, originY: 0 };
const WORLD_MARGIN = 60;
/** Pointer must move this far (in screen units) before a press counts as a drag, not a tap. */
const DRAG_THRESHOLD = 6;
/**
 * As in Heroes, the map scrolls while the mouse rests at the edge of the screen: within `band` screen units of it,
 * at `speed` screen units a second. Shift + arrows scroll by `keyStep` screen units a press.
 */
const EDGE_SCROLL = { band: 4, speed: 260, keyStep: 60 } as const;
/** A finger held this long without moving looks closer at what is under it (the Codex), as a right click does. */
const LOOK_CLOSER_MS = 450;
/**
 * The walk is one smooth curve through the hexes, not a line from hex to hex: it speeds up over the first steps' time
 * and slows down over the last ones (how fast and how heavy: src/data/hydraWalk.json). While it walks, the camera
 * keeps it in the middle `freeShare` of the view, moving only when it would leave that.
 */
const WALK = { freeShare: 0.5 } as const;
/** Below this page zoom (small screens, e.g. phones) the map camera zooms in 2×, so hexes are big enough for fingers. */
const SMALL_SCREEN_ZOOM = 2;
/**
 * The player's zoom of the map (wheel, pinch, keys), within these bounds. The wheel zooms by how far it turns
 * (`perWheelPixel`: a usual notch of 100 px is about 1.2 times; a touchpad's small turns zoom a little), a key press
 * `keyStep` times; both glide there, closing this share of the way in each `easeMs`.
 */
const MAP_ZOOM = { min: 0.4, max: 3, perWheelPixel: 0.0018, maxWheelPixels: 240, pixelsPerWheelLine: 33, keyStep: 1.25, easeMs: 70 } as const;
/** The zoom is saved this long after the wheel or fingers last changed it. */
const ZOOM_SAVE_DELAY_MS = 600;
/** Switching between the Near and Far views (GAME_DESIGN.md §5.9) takes this long. */
const VIEW_SWITCH_MS = 350;
/**
 * Zoomed out, the things worth finding (places, the Order's people, shrines) grow against the ground, so they don't
 * vanish (GAME_DESIGN.md §5.9): by one over the zoom, up to this much.
 */
const ICON_GROWTH_MAX = 1.6;
/** A zoom up to this much closer than the Far view still counts as Far. */
const FAR_VIEW_LEEWAY = 1.25;
/** The player's own zoom, kept for the rest of the game (null: the usual one). */
let playerZoom: number | null = null;
/** Hexes seen before but out of sight now are drawn this much darker. */
const REMEMBERED_TINT = 0x808080;
/** A grand building of the city not yet reached: a dark outline against the dark (GAME_DESIGN.md §5.1). */
const FAR_TINT = 0x1c2a2e;
const FAR_ALPHA = 0.85;
/** A shrine that has given its blessing, remains already searched. */
const SPENT_TINT = 0x5a5a5a;
/** Size of a curio's picture on the map unless curios.json says (like a story prop among the scenery). */
const CURIO_SCALE = 0.62;
/** Encounters the mycelium tells about, out of sight: drawn faint, in its colour. */
const WHISPERED_TINT = 0xc89ad8;
const WHISPERED_ALPHA = 0.55;
const BIOME_LABEL_MS = 2600;
/** A land an earlier hydra found gets the same full-screen card, held this share of the time of a new one's. */
const BIOME_KNOWN_SHARE = 1.25;
/** Going back into a land this hydra has already been in: the same card, held this long (a tap skips it). */
const BIOME_RETURN_MS = 1700;
/** A land with its own rule (GAME_DESIGN.md §9.2) keeps its card up this much longer, to read the rule. */
const BIOME_RULE_EXTRA_MS = 1600;
/**
 * The moment a new land comes into sight (GAME_DESIGN.md §9.2): its light sweeps out from the hydra this many hexes
 * (one sweep, two for a land no hydra has found, the second this much later), and its ground she sees lights up hex by
 * hex, `perHexMs` later for each hex further, each glow this big (times a hex's width) with a mote rising off it. The
 * name of a land found for the first time closes its letters up from `letterSpacing[0]` to `[1]` px.
 */
const LAND_REVEAL = {
  sweepHexes: 9,
  sweepMs: 1700,
  secondSweepMs: 350,
  sweepAlpha: 0.38,
  maxHexes: 90,
  firstHexMs: 150,
  perHexMs: 110,
  hexMs: 900,
  hexGlowSize: 1.6,
  hexAlpha: 0.42,
  moteRise: 14,
  letterSpacing: [14, 0] as const,
  titleMs: 1600,
} as const;
/** With another new land's card waiting behind it (a step through two lands), a card stays up only this share as long. */
const BIOME_LABEL_QUEUED_SHARE = 0.6;
/** Rock in front of the hydra, a closed threshold, an encounter or a shrine turns this see-through. */
const SEE_THROUGH = { alpha: 0.55 } as const;
/** Open thresholds lie flat on their floor, except these, which stand (the timber frame of the Old Workings). */
const STANDING_OPEN_THRESHOLDS: readonly string[] = ['oldWorkings'];

// Ground lies flat at the bottom; everything that stands up is sorted by how low on the screen it stands.
// The faint reach line and lighting cover the scenery. Surface glows and hazards sit above them.
/** How a raided settlement looks until it has a ruin picture of its own (deeds.json raids). */
/** The frame of a settlement's picture with its top cut off, for a ruin without a picture of its own. */
const RUIN_FRAME = 'ruin';
const RAID_LOOK = { ruinTint: 0x5e524a, drownedTint: 0x5a6e74, emptiedTint: 0xb4aca4, bogScale: 1.3, roofsGone: 0.45 } as const;
/** Two tints laid one over the other, channel by channel. */
const multiplyTint = (a: number, b: number) =>
  (((((a >> 16) & 255) * ((b >> 16) & 255)) / 255) << 16) | (((((a >> 8) & 255) * ((b >> 8) & 255)) / 255) << 8) | ((((a & 255) * (b & 255)) / 255) | 0);
/** Trampled and drowned settlements are ruins; emptied and spared ones still stand. */
/** Burnt fields round a settlement that fell in a rampage. */
const SCORCH = { alpha: 0.7 } as const;
const isRuin = (object: Extract<MapObject, { kind: 'settlement' }>) => object.raided === 'trampled' || object.raided === 'drowned';
/** ?worldEvent=: how long after the map opens the event happens (game time, which runs slow in a headless browser). */
const WORLD_EVENT_TEST_DELAY_MS = 400;

const DEPTH = { ground: 0, shadow: 1, darkness: 2, decal: 4, mark: 5, standing: 10, reachOver: 20, light: 29, glow: 30, hint: 40 } as const;
/**
 * The hydra is sorted as if its feet were this much further forward, so it stands over everything on its own hex
 * (the rim of its lair's pool is 6 px in front of its feet) but still behind the next row (MAP_ROW_HEIGHT further).
 */
const TOKEN_IN_FRONT = 7;
/** A world event this many hexes away or farther: the camera goes to show it. */
const WORLD_EVENT_PAN_FROM = 7;

/**
 * With a mouse: the way to the hex under the pointer, as dots this far apart (starting this far from the hydra),
 * and a ring this big around the hex at its end (screen units).
 */
const PATH_DOTS = { spacing: 5.5, radius: 0.95, start: 8, ringWidth: 20, ringHeight: 12, stroke: 0.75, alpha: 0.94, colour: 0xffe6a8 } as const;
/** Shadows under things standing on the ground, this share of their width (screen units, within min and max). */
const CONTACT_SHADOW = { share: 0.6, min: 8, max: 40 } as const;
/**
 * A travel plan (as in Heroes): dots to the hex picked, bright as far as the hydra gets this turn and faint after,
 * a bigger dot where each turn ends, and how many turns the journey takes by the ring at its end.
 */
const JOURNEY = { laterAlpha: 0.5, turnEndRadius: 2.1 } as const;
/**
 * Places stand on a wider, fainter patch of shadow too (this share of their width, this dark), so they sit in the
 * ground rather than on it.
 */
const PLACE_FOOTING = { share: 1.15, alpha: 0.55, max: 60 } as const;
/**
 * Things standing in sight are lit a little less than full white, a touch cool, so bright art (salt, bone, stone)
 * sits in the dark of the underground like the ground does. The hydra keeps its own colours.
 */
const AMBIENT_TINT = 0xd4d6de;
/**
 * Things standing in a biome take on a little of its ground's colour (this share), as if lit by the light bouncing off
 * it, so a pink statue on grey salt or a green stump on brown roots sits in the land instead of on top of it (Piotr,
 * 2026-12-23: objects stand out instead of blending in).
 */
const BIOME_GRADE = 0.28;
/** Decorations that lie flat, with no shadow. */
const FLAT_DECORATIONS: readonly DecorationKind[] = ['puddle'];
/**
 * Light: the hydra's own (reach and colour), how far the light of a glow reaches (times the glow's size) and how
 * strong it is (times the glow's brightness), and the faint light the mycelium gives encounters it tells about.
 */
const LIGHTS = {
  hydra: { radius: 120, color: 0xf4f6e4, strength: 0.24 },
  underground: { ambient: 0x526174, haloScale: 0.75, haloAlpha: 0.72 },
  /** In daylight on the surface the hydra gives hardly any light of her own. */
  hydraInDaylight: 0.04,
  glowReach: 2.2,
  glowStrength: 0.5,
  whispered: { radius: 24, strength: 0.3 },
} as const;

/** Lights over places: colour, size, brightness, and how high above the feet. */
/** The Serpent's teal on an event's standing stone (and on a door of the Hushed). */
const EVENT_GLOW = '#5fd8c8';
/** A fresh Cinder Bore glows on every hex that still burns, flickering (one flicker lasts `flickerMs`, give or take). */
const HEAT = { tint: '#ff7a2a', scale: 0.55, alpha: 0.75, flickerMs: 520 };
/** The light rising out of a known chasm (its colour: depths.json chasms glow), breathing slowly. */
const CHASM_GLOW = { scale: 0.5, alpha: 0.16, breatheMs: 2600 };
const PLACE_GLOWS: Readonly<Record<string, { tint: string; scale: number; alpha: number; height: number }>> = {
  // A pale green-gold light in its crown, so the brown oak stands out from the brown roots (Piotr, 2026-12-23).
  sunkenOak: { tint: '#cfe07a', scale: 0.85, alpha: 0.65, height: 24 },
  drownedChapel: { tint: '#7fd0e0', scale: 0.7, alpha: 0.4, height: 29 },
  ossuaryCathedral: { tint: '#e0b060', scale: 0.7, alpha: 0.45, height: 24 },
  saltSaint: { tint: '#f0d8d0', scale: 0.6, alpha: 0.35, height: 29 },
  motherCap: { tint: '#c65bd6', scale: 1, alpha: 0.55, height: 22 },
  undertow: { tint: '#7fd0e0', scale: 0.6, alpha: 0.4, height: 6 },
  brineLake: { tint: '#e0f0f0', scale: 0.7, alpha: 0.3, height: 6 },
  ninefoldCamp: { tint: '#e0782c', scale: 0.6, alpha: 0.55, height: 10 },
  myceliumWhisper: { tint: '#c65bd6', scale: 0.7, alpha: 0.5, height: 6 },
  silentBell: { tint: '#7fe0d6', scale: 0.5, alpha: 0.3, height: 21 },
  hushedStair: { tint: '#7fe0d6', scale: 0.65, alpha: 0.45, height: 16 },
};

/**
 * Each biome's own light in its chambers (GAME_DESIGN.md §9.2, §13): a faint wash of its glow colour once any of the
 * chamber is known, as wide as this per hex of the chamber (at least `minRadius`). A chamber of a biome not found yet,
 * within `teaserReach` hexes of what the hydra sees, glows faintly through the dark, so a new land calls from the edge.
 */
const BIOME_LIGHT = { strength: 0.34, radiusPerHex: 4, minRadius: 40, teaserReach: 5, teaserAlpha: 0.12, teaserSize: 0.7, teaserPulseMs: 2200 } as const;
/**
 * Hexes this far outside the view (world units) are skipped when drawing: things stand up from their feet, so more is
 * kept below the view than above it. The check runs again after the view moves this far.
 */
const CULL = { side: 120, above: 60, below: 200, step: 24 } as const;
/**
 * Fast lanes: a few calm flecks drifting with a current (Piotr, 2026-12-23: the old ones looked like a motorway). Each hex
 * of a current gets a fleck with `fleckChance`, fading to `fleckAlpha` (from, to), sliding `drift` of a hex in `fleckMs`
 * (from, to), turned up to `wander` radians off the flow, resting `restMs` between drifts; the current's picture is
 * drawn `artScale` (from, to). How strong an old corridor's slabs show (drawn in code, or map_corridor).
 */
const LANES = {
  fleckChance: 0.8,
  fleckAlpha: [0.35, 0.55] as const,
  fleckMs: [3400, 5200] as const,
  drift: 0.6,
  wander: 0.3,
  restMs: [600, 2600] as const,
  artScale: [0.3, 0.42] as const,
  corridorAlpha: 0.5,
  corridorArtAlpha: 0.9,
} as const;
/** Code-drawn pictures of the lanes, until (or besides) art for them. */
const CURRENT_TEXTURE = 'map_lane_current';
const CORRIDOR_TEXTURE = 'map_lane_corridor';
/** Big clumps (map_clump_*) stand on a shadow this share of their width. */
const BIG_CLUMP_SHADOW = 0.7;
/** On the surface: trees on every forest hex (from, to), and how often an open hex gets a lone decoration. */
const SURFACE_DECOR = { trees: [2, 3] as const, loneChance: 0.12 };
/**
 * Spore clouds of the Fungal Deeps (GAME_DESIGN.md §9.2), drawn over the hexes the hydra sees now: a few soft puffs
 * per hex, of the biome's glow greyed (`grey` of the way to `greyTint`), each a little bigger or smaller (`sizes`, times
 * a hex's width) and off the hex's middle by up to `spread` px, drifting sideways.
 */
const SPORES = {
  // Keep the denser layer at the feet. Only a thin veil passes in front of the hydra.
  layers: [
    { depth: DEPTH.decal, alpha: 0.46, drift: 5 },
    { depth: DEPTH.light - 1, alpha: 0.2, drift: -5 },
  ],
  sizes: [1.3, 2], spread: 6, grey: 0.6, greyTint: '#a89cb0', driftMs: 3600,
} as const;
/** Hidden in the roots or under a spore cloud (GAME_DESIGN.md §9.2), the hydra shows this faded. */
const HIDDEN_ALPHA = 0.82;

/** The map the last map scene showed, so going up or down a Passage fades the new one in. */
let shownLayer: Layer | null = null;

/** A stretch of the hydra's way: the hexes, how long a step takes, and whether she walks it (heavy steps, tracks) or a current carries her (she only rocks, by `sway` degrees). */
interface WalkLeg {
  hexes: Hex[];
  stepMs: number;
  onFoot: boolean;
  sway: number;
}

/** A light over something: its picture, how bright it is when seen, and the light it casts on the ground around it. */
type Glow = { image: Phaser.GameObjects.Image; alpha: number; groundY: number; radius: number; color: number };

/** A chamber's own light, and its glow through the dark while it is not found yet. */
interface ChamberGlow {
  x: number;
  y: number;
  center: Hex;
  biome: string;
  hexes: string[];
  color: number;
  radius: number;
  /** How strong its light is: BIOME_LIGHT.strength, scaled by the biome's scenery.chamberLight. */
  strength: number;
  teaser: Phaser.GameObjects.Image | null;
}

/** Everything drawn for one hex, so it can be shown, dimmed, redrawn or hidden together. */
interface HexView {
  tile: Tile;
  groundKey: string;
  props: Phaser.GameObjects.Image[];
  propGlows: Glow[];
  objectKey: string | null;
  object: Phaser.GameObjects.Image | null;
  objectGlows: (Glow & { dx: number; height: number })[];
  /** Soft shadows under the props and the object. */
  shadows: Phaser.GameObjects.Image[];
  /** The object's shadow, and for a place the wider patch it stands on. */
  objectShadows: Phaser.GameObjects.Image[];
  /** People standing by the object: the guard of a burning Flame Shrine. */
  objectExtras: Phaser.GameObjects.Image[];
  /** A big clump standing on this hex (the Big World's scenery). */
  clump?: Phaser.GameObjects.Image;
  /** An encounter out of sight that the mycelium tells about. */
  whispered: boolean;
  /** A grand building of the Hushed city, seen from afar as a dark outline before she has been there. */
  far?: Phaser.GameObjects.Image;
}

export class MapScene extends Phaser.Scene {
  private run!: RunController;
  /** The ground, painted as one surface with soft darkness (GAME_DESIGN.md §13), and the light over it. */
  private ground!: MapGround;
  private light!: MapLight;
  /** The line around everywhere the hydra can go, a soft glow and a thin line over it. */
  private reach!: MapReach;
  /** The way to the hex under the mouse. */
  private path!: Phaser.GameObjects.Graphics;
  private pathWeight = 1;
  /** The travel plan: the hex picked with a first click (the second one sets off), its dots and the turns it takes. */
  private journey: Hex | null = null;
  private journeyDots!: Phaser.GameObjects.Graphics;
  private journeyTurns!: Phaser.GameObjects.Text;
  private tokenShadow!: Phaser.GameObjects.Image;
  private views = new Map<string, HexView>();
  /** Events whose sites are steps of a quest waiting for her (quests.json): a wax seal floats over them. */
  private questSeals: ReadonlySet<string> = new Set();
  /** Hexes skipped when drawing, as off screen; and the view they were worked out for. */
  private culled = new Set<string>();
  private culledFor = { x: Number.NaN, y: Number.NaN, width: 0, height: 0 };
  private token!: Phaser.GameObjects.Image;
  private idle!: ReturnType<typeof idleHydra>;
  private walls?: WallMotion;
  /** The hydra's pose in her walk (legs, nod), for the idle animation to draw; STANDING when still. */
  private gait: GaitPose = STANDING;
  private tracks!: TrackMarks;
  /** Glow round what gives something, a claw mark on what the hydra has used up. */
  private interest!: MapInterest;
  /** How much bigger the hydra and the things worth finding are drawn now (the Far view grows them). */
  private iconScale = 1;
  /** The Big World pictures each biome has, as found when the map was drawn. */
  private scenery = new Map<string, BiomeScenery>();
  private tints = new Map<string, number>();
  /** The view the player last switched to (until the wheel or fingers zoom the map again). */
  private chosenView: MapView | null = null;
  private animating = false;
  /**
   * Raids still to be played out (raidShow.json), by hex key: until a raid's show ends its settlement is drawn
   * standing. They wait for the raid's event panel to close.
   */
  private readonly raidsToShow = new Map<string, { at: Hex; mark: RaidMark }>();
  private press: { x: number; y: number; dragging: boolean } | null = null;
  /** The mouse is over the game (edge scrolling waits while it is outside the window). */
  private pointerInside = false;
  /** How far, in half hexes, the hydra has wandered sideways while walking straight up or down by keys (hexKeys.ts). */
  private stepDrift = 0;
  /** Where a gliding zoom (wheel, keys) is heading, and the screen point that stays put; null when still. */
  private zoomGoal: { zoom: number; x: number; y: number } | null = null;
  /** Waits to save the zoom until the wheel or fingers stop. */
  private zoomSave: number | null = null;
  /** How far apart two fingers pinching the map were at the last move, or null. */
  private pinch: number | null = null;
  /** Catches presses on the map: it covers the whole screen, which depends on the camera's zoom. */
  private inputZone!: Phaser.GameObjects.Zone;
  /** Biome names waiting to be shown, one after another (two at once would overlap). */
  private biomeNames: { biome: string; returning: boolean }[] = [];
  /** The land the hydra stood in at the last look, to show the land's card whenever she crosses into another. */
  private lastBiome: string | null = null;
  /** The land whose card is on screen now. */
  private cardBiome: string | null = null;
  private card: ReturnType<typeof landCard> | null = null;

  /** The HUD and its controls step aside for the full illustration. */
  get showingVista(): boolean {
    return this.card?.full ?? false;
  }
  /** Ends the land's card on screen at once (a tap skips it), or null when none is shown. */
  private endBiomeName: (() => void) | null = null;
  /** The battle is about to start: the map takes no more taps. */
  private leaving = false;
  /** Draught wisps and echo marks on the map, by hex key. */
  private draughts = new Map<string, Phaser.GameObjects.Image>();
  private echoes = new Map<string, Phaser.GameObjects.Image>();
  /** Glows over hexes of a Cinder Bore that still burn, by hex key. */
  private heat = new Map<string, Glow>();
  private chasmGlows = new Map<string, Glow>();
  /** The Order's people walking the map. */
  private order!: OrderTokens;
  private worms!: WormTokens;
  /** Signs of world events announced here, and their short effects (mapWorldEvents.ts). */
  private worldMarks!: WorldEventMarks;
  /** Animated scenery, fireflies, drips and spores (underground only). */
  private life: MapLife | null = null;
  private chamberGlows: ChamberGlow[] = [];
  /** The map drawn: the one the hydra was on when the scene started. */
  private layer: Layer = 'underground';
  private city: GameData['depths']['levels'][number]['city'];
  private artData!: GameData;
  /** Clouds of mist over the surface, by hex key. */
  private mist: MapMist | null = null;
  private spores = new Map<string, Phaser.GameObjects.Image[]>();

  constructor() {
    super(SceneKey.Map);
  }

  create(): void {
    const firstTime = !getRun(this);
    this.run = getRun(this) ?? startNewRun(this);
    if (this.run.state.over) {
      // She has died: the Book of Lineages, and her heiress.
      this.scene.start(SceneKey.Generation);
      return;
    }
    this.interest = new MapInterest(this);
    const { near, reveal, say, vista, event, flags, conditions, alert, units, surface, night } = getContext(this).params;
    if (firstTime && surface) this.run.surfaceForTest();
    const previewBreach = near === 'cinderBreakthrough' || near === 'greatCinderkin';
    const startDepth = getContext(this).params.depth ?? (previewBreach ? 4 : null);
    if (firstTime && !surface && startDepth !== null) this.run.depthForTest(startDepth);
    if (firstTime && getContext(this).params.castle !== null) this.run.castleForTest(getContext(this).params.castle!);
    if (firstTime && night) this.run.nightForTest();
    if (firstTime && getContext(this).params.wind !== null) this.run.windForTest(getContext(this).params.wind!);
    if (firstTime && getContext(this).params.mutations.length > 0) this.run.mutationsForTest(getContext(this).params.mutations);
    if (firstTime && (getContext(this).params.verses.length > 0 || getContext(this).params.resonance !== null)) this.run.songForTest(getContext(this).params.verses, getContext(this).params.resonance);
    const stakes = getContext(this).params;
    if (firstTime && (stakes.fraying !== null || stakes.relics.length > 0 || stakes.obsessions.length > 0)) this.run.stakesForTest(stakes.fraying, stakes.relics, stakes.obsessions);
    if (firstTime && (getContext(this).params.heads.length > 0 || getContext(this).params.level !== null)) this.run.headsForTest(getContext(this).params.heads, getContext(this).params.level);
    if (firstTime && flags.length > 0) this.run.flagsForTest(flags);
    if (firstTime && conditions.length > 0) this.run.conditionsForTest(conditions);
    if (firstTime && alert !== null) this.run.alertForTest(alert);
    if (firstTime && near) this.run.placeNear(near);
    if (firstTime && surface && getContext(this).params.exposed) this.run.exposeForTest();
    if (firstTime && surface && getContext(this).params.raided) {
      const raids = this.run.raidForTest(getContext(this).params.raided!);
      // ?raidShow=1: the nearest one is played out instead (screenshots of a raid).
      if (getContext(this).params.raidShow && raids[0]) this.raidsToShow.set(hexKey(raids[0].at), raids[0]);
    }
    if (firstTime && units.length > 0) this.run.unitsForTest(units);
    if (firstTime && reveal) this.run.revealAll();
    if (firstTime && event) this.run.eventForTest(event);
    if (firstTime && say) this.run.sayForTest(say, lineages(this).motherFacts());
    this.layer = this.run.state.hydra.layer;
    const { data } = getContext(this);
    this.city = this.layer === 'deep' ? data.depths.levels.find((l) => l.level === depthNow(this.run.state))?.city : undefined;
    this.artData = this.city ? cityArt(data) : data;
    this.views = new Map();
    this.culled = new Set();
    this.culledFor = { x: Number.NaN, y: Number.NaN, width: 0, height: 0 };
    this.mist = null;
    this.spores = new Map();
    this.zoomSave = null;
    this.zoomGoal = null;
    this.draughts = new Map();
    this.echoes = new Map();
    this.heat = new Map();
    this.chasmGlows = new Map();
    this.animating = false;
    this.run.animating = false;
    this.iconScale = 1;
    this.chosenView = null;
    this.press = null;
    this.biomeNames = [];
    this.lastBiome = null;
    this.cardBiome = null;
    // Preview only the artwork. Never record the land in the hydra's story or her Book.
    if (firstTime && vista && landBiome(data, vista)) this.biomeNames.push({ biome: vista, returning: false });
    // A resumed run already knows its visited city, even if saved on another level. Gallery links open on the streets.
    if (!this.run.lastEvents.length && data.depths.levels.some((l) => l.city && this.run.state.depths.levels[String(l.level)])) {
      this.run.knownBiomes.add(HUSHED_CITY);
    } else if (this.city && !this.run.knownBiomes.has(HUSHED_CITY)) {
      this.run.knownBiomes.add(HUSHED_CITY);
      if (this.run.lastEvents.some((e) => e.type === 'climbed')) this.biomeNames.push({ biome: HUSHED_CITY, returning: false });
    }
    this.card = null;
    this.endBiomeName = null;
    this.leaving = false;
    this.cameras.main.setBackgroundColor(color(getContext(this).data.palette.underground.black));
    // Coming up or down a Passage, the new map fades in.
    this.cameras.main.resetFX();
    if (shownLayer !== null && shownLayer !== this.layer) this.cameras.main.fadeIn(300, 5, 9, 10);
    shownLayer = this.layer;

    makeSoftTextures(this);
    this.drawMap();
    const words = getContext(this).data.text.hud;
    this.order = new OrderTokens(this, {
      feet: (h) => this.tokenPosition(h),
      depth: (feetY) => this.standingDepth(feetY),
      shadow: (x, feetY, width) => this.contactShadow(x, feetY, width),
      hintDepth: DEPTH.hint,
      words: { lastSeen: words.lastSeen, lastSeenOne: words.lastSeenOne, lastSeenNow: words.lastSeenNow },
    }, this.layer);
    this.worms = new WormTokens(this, {
      feet: (h) => this.tokenPosition(h),
      depth: (feetY) => this.standingDepth(feetY),
      shadow: (x, feetY, width) => this.contactShadow(x, feetY, width),
      glow: (x, y, tint, size, alpha) =>
        this.add.image(x, y, LIGHT_TEXTURE).setTint(tint).setScale(size / LIGHT_TEXTURE_SIZE).setBlendMode(Phaser.BlendModes.ADD).setAlpha(alpha).setDepth(DEPTH.decal + 0.6),
    });
    this.worldMarks = new WorldEventMarks(this, {
      centre: (h) => hexToPixel(LAYOUT, h),
      known: (h) => this.known.has(hexKey(h)),
      depth: { ground: DEPTH.decal + 0.7, glow: DEPTH.glow, hint: DEPTH.hint },
    });
    this.token = this.add.image(0, 0, 'map_hydra').setOrigin(0.5, 1).setTint(color(getContext(this).data.palette.hydraMapTint));
    this.walls = this.onSurface ? undefined : new WallMotion(
      this, this.shown, this.known, h => this.tokenPosition(h), y => this.standingDepth(y), this.run.state.turn,
    );
    const walkFeel = getContext(this).data.hydraWalk.walk;
    this.idle = idleHydra(this.token, walkFeel);
    this.gait = STANDING;
    // Over the ground's patches; marks on ground that falls out of sight are hidden with it.
    this.tracks = new TrackMarks(this, DEPTH.decal + 0.5, getContext(this).data.hydraWalk.tracks, (key) => this.known.get(key) === 'visible');
    this.tokenShadow = this.contactShadow(0, 0, this.token.width);
    this.placeToken(this.run.state.hydra.position);
    this.life = this.onSurface
      ? null
      : new MapLife(this, LAYOUT, { dust: DEPTH.light - 1, glow: DEPTH.glow }, (h) => {
          const key = hexKey(h);
          return this.known.get(key) === 'visible' ? (this.shown.tiles.get(key) ?? null) : null;
        });
    this.setUpCamera();
    this.setUpInput();
    const onResize = (): void => this.fitCameraZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, onResize));

    const onChanged = (): void => {
      if (!this.animating && !this.showNextRaid()) this.refresh();
    };
    const onEvents = (events: RunEvent[]): void => this.animate(events);
    this.run.on('changed', onChanged);
    this.run.on('events', onEvents);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.run.off('changed', onChanged);
      this.run.off('events', onEvents);
      this.ground.destroy();
      this.light.destroy();
      this.reach.destroy();
      this.worldMarks.destroy();
    });

    this.refresh();
    // Dripping caves below (each biome its own), wind up there (the scene starts again after a Passage).
    this.playAmbience();
    this.scene.launch(SceneKey.Hud);
    // ?worldEvent=: a world event happens just after the map opens, once the view has settled on her.
    const worldEvent = getContext(this).params.worldEvent;
    if (firstTime && worldEvent) {
      const id = worldEvent.replace(/^warn:/, '');
      this.time.delayedCall(WORLD_EVENT_TEST_DELAY_MS, () => this.run.worldEventForTest(id === 'draw' ? null : id, worldEvent.startsWith('warn:')));
    }
    this.exposeTestHooks();
    markReady(SceneKey.Map);
  }

  // ------------------------------------------------------------ building the map

  /** The map drawn, and what the hydra knows of it. */
  private get shown(): LayerMap {
    return mapOf(this.run.state, this.layer);
  }

  private get known(): Visibility {
    return visibilityOf(this.run.state, this.layer);
  }

  /** The underground level drawn (level -1 under the surface), with its hints. */
  private get level(): UndergroundLevel {
    return levelOf(this.run.state, this.layer);
  }

  private get onSurface(): boolean {
    return this.layer === 'surface';
  }

  private get cityArtId(): string | null {
    return this.city ? HUSHED_CITY : null;
  }

  private drawMap(): void {
    this.scenery = new Map();
    makeLaneTextures(this);
    this.chamberGlows = this.onSurface ? [] : this.planChamberGlows();
    const carried = this.onSurface ? new Map<string, Hex>() : this.carriedAlong();
    const data = this.artData;
    const kits = new Map<string, SceneryKit>();
    const kitOf = (district: string): SceneryKit => {
      const biome = this.cityArtId ?? district;
      if (!kits.has(biome)) kits.set(biome, sceneryKit(this, data, biome, this.onSurface ? 1 : depthNow(this.run.state)));
      return kits.get(biome)!;
    };
    const map = this.level.map;
    const surfaceKit = this.onSurface ? kitOf(data.biomes.surfaceBiome) : null;
    const scenery = surfaceKit
      ? planSurfaceScenery(this.shown.tiles, this.run.state.seed, surfaceKit, data.biomes.sceneryLayout)
      : planScenery({ tiles: map.tiles, chambers: map.layout.chambers, lair: this.layer === 'underground' ? map.lair : null }, this.run.state.seed ^ (this.layer === 'underground' ? 0 : 0x6d3e), kitOf, data.biomes.sceneryLayout, new Set(carried.keys()));
    this.ground = new MapGround(
      this,
      this.shown,
      data,
      LAYOUT,
      this.run.state.seed,
      { ground: DEPTH.ground, darkness: DEPTH.darkness, standing: (y) => this.standingDepth(y) },
      getContext(this).params.terraces,
      this.onSurface ? null : (data.depths.chasms.levels.find((c) => c.level === depthNow(this.run.state))?.glow ?? null),
      this.cityArtId,
    );
    this.light = new MapLight(this, this.ground.area, DEPTH.light);
    this.reach = new MapReach(this, DEPTH.mark, DEPTH.reachOver, getContext(this).data.palette.underground.bioluminescence);
    this.path = this.add.graphics().setDepth(DEPTH.mark);
    this.setJourney(null);
    this.journeyDots = this.add.graphics().setDepth(DEPTH.mark);
    this.journeyTurns = this.add
      .text(0, 0, '', { fontFamily: FONT.title, fontSize: '10px', color: '#ffe6a8', stroke: '#081211', strokeThickness: 2 })
      .setOrigin(0, 1)
      .setDepth(DEPTH.hint)
      .setVisible(false);
    for (const tile of this.shown.tiles.values()) {
      const { x, y } = hexToPixel(LAYOUT, tile.hex);
      const view: HexView = {
        tile,
        groundKey: this.groundKey(tile),
        props: [],
        propGlows: [],
        objectKey: null,
        object: null,
        objectGlows: [],
        shadows: [],
        objectShadows: [],
        objectExtras: [],
        whispered: false,
      };
      if (tile.terrain !== 'rock' && !tile.object) {
        const key = hexKey(tile.hex);
        if (!surfaceKit) this.drawLane(view, x, y, carried.get(key));
        else if (!tile.lane && (tile.terrain === 'forest' || tile.terrain === 'water' || !surfaceKit.props.some(p => p.frame !== undefined))) {
          this.decorateSurface(view, x, y);
        }
        for (const piece of scenery.byHex.get(key) ?? []) this.drawPiece(view, x, y, piece);
      }
      this.views.set(hexKey(tile.hex), view);
      this.syncObject(view);
    }
    if (!this.onSurface) this.drawCityBuildings();
  }

  /** On a city level (depths.json levels[].city), a building on each block between the streets (cityBuildings.ts). */
  private drawCityBuildings(): void {
    if (!this.city) return;
    const { data } = getContext(this);
    const classes = this.city.buildings.map((b) => ({ ...b, images: b.images.filter((key) => hasPicture(this, data, key)) }));
    const widthOf = (key: string) => (data.manifest.images[key] as { width?: number } | undefined)?.width ?? 64;
    const buildings = planCityBuildings(this.level.map.tiles, this.run.state.seed, { classes }, (h) => hexToPixel(LAYOUT, h), widthOf);
    for (const b of buildings) {
      const view = this.views.get(hexKey(b.hex));
      if (!view) continue;
      const { x, y } = hexToPixel(LAYOUT, b.hex);
      const feet = y + MAP_FEET_BELOW_HEX_CENTER;
      const image = this.add.image(x + b.dx, feet, b.image).setOrigin(0.5, 1).setScale(b.scale).setFlipX(b.flip).setDepth(this.standingDepth(feet));
      if (b.far) view.far = image;
      else view.props.push(image);
    }
  }

  /** The chambers' own lights (and the lair swamp's), in their biome's glow colour. */
  private planChamberGlows(): ChamberGlow[] {
    const { biomes } = this.artData;
    const map = this.level.map;
    const lairSwamp = [...map.tiles.values()].filter((t) => t.region === 'lair' && t.terrain !== 'rock').map((t) => t.hex);
    return [...map.layout.chambers.map((c) => c.hexes), lairSwamp].flatMap((hexes) => {
      if (hexes.length === 0) return [];
      const points = hexes.map((h) => hexToPixel(LAYOUT, h));
      const x = points.reduce((sum, p) => sum + p.x, 0) / points.length;
      const y = points.reduce((sum, p) => sum + p.y, 0) / points.length;
      const center = pixelToHex(LAYOUT, x, y);
      const biome = this.cityArtId ?? map.tiles.get(hexKey(hexes[0]!))?.biome ?? '';
      const glow = biomes.biomes[biome]?.colors.glow;
      if (!glow) return [];
      return [
        {
          x,
          y,
          center,
          biome,
          hexes: hexes.map(hexKey),
          color: color(glow),
          radius: Math.max(BIOME_LIGHT.minRadius, hexes.length * BIOME_LIGHT.radiusPerHex),
          strength: BIOME_LIGHT.strength * this.sceneryOf(biome).chamberLight,
          teaser: null,
        },
      ];
    });
  }

  /** The background sound of where the hydra is: underground, of the biome she is in; hushed in a place of silence. */
  private playAmbience(): void {
    const { hydra } = this.run.state;
    const below = hydra.layer !== 'surface';
    setAmbience(this, below ? 'underground' : 'surface', below ? this.shown.tiles.get(hexKey(hydra.position))?.biome : undefined);
    setSilence(this, below && silentNow(this.run.state, this.run.rules));
  }

  /** Chambers of biomes not found yet glow through the dark near what the hydra sees; found ones stop. */
  private refreshChamberTeasers(): void {
    const known = this.known;
    const reach = this.run.state.hydra.sightRange + BIOME_LIGHT.teaserReach;
    const here = this.run.state.hydra.position;
    for (const chamber of this.chamberGlows) {
      const wanted = !this.run.knownBiomes.has(chamber.biome) && !chamber.hexes.some((k) => known.has(k)) && hexDistance(chamber.center, here) <= reach;
      if (!wanted) {
        if (chamber.teaser) {
          this.tweens.killTweensOf(chamber.teaser);
          chamber.teaser.destroy();
          chamber.teaser = null;
        }
        continue;
      }
      if (chamber.teaser) continue;
      const scale = (chamber.radius * 2 * BIOME_LIGHT.teaserSize) / LIGHT_TEXTURE_SIZE;
      chamber.teaser = this.add
        .image(chamber.x, chamber.y, LIGHT_TEXTURE)
        .setTint(chamber.color)
        .setScale(scale, scale * 0.6)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.glow)
        .setAlpha(0);
      this.tweens.add({ targets: chamber.teaser, alpha: { from: BIOME_LIGHT.teaserAlpha * 0.4, to: BIOME_LIGHT.teaserAlpha }, duration: BIOME_LIGHT.teaserPulseMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  /** The same map always looks the same: each hex picks its tile variant and decorations from this. */
  private hexSeed(h: Hex): number {
    return (this.run.state.seed ^ Math.imul(h.q + 64, 73856093) ^ Math.imul(h.r + 64, 19349663)) >>> 0;
  }

  /** Ground of a hex as drawn: a closed threshold is drawn as the floor it will have, with its obstacle on it. */
  private groundKey(tile: Tile): string {
    const object = tile.object;
    const terrain = object?.kind === 'threshold' && object.state === 'closed' ? object.floor : tile.terrain;
    return terrain === 'rock' ? `map_rock_${tile.biome}` : `map_ground_${tile.biome}_${terrain}`;
  }

  /** AMBIENT_TINT, shaded toward the biome's ground colour (BIOME_GRADE), once per biome. */
  private ambientTint(biome: string): number {
    let tint = this.tints.get(biome);
    if (tint === undefined) {
      const ground = this.artData.biomes.biomes[biome]?.colors.ground;
      tint = ground ? gradeTint(AMBIENT_TINT, ground, BIOME_GRADE) : AMBIENT_TINT;
      this.tints.set(biome, tint);
    }
    return tint;
  }

  /** The Big World pictures a biome has (worked out once per map scene). */
  private sceneryOf(biome: string): BiomeScenery {
    let scenery = this.scenery.get(biome);
    if (!scenery) {
      scenery = biomeScenery(this, this.artData, biome);
      this.scenery.set(biome, scenery);
    }
    return scenery;
  }

  /** One piece of the scenery laid out by sceneryPlan.ts: a flat patch, a prop, or a big clump against the back wall. */
  private drawPiece(view: HexView, x: number, y: number, piece: ScenePiece): void {
    const data = this.artData;
    if (piece.layer === 'patch') {
      view.props.push(
        this.add.image(x + piece.dx, y + piece.dy, softPatchesKey(this, piece.image), piece.frame).setScale(piece.scale).setFlipX(piece.flip).setAlpha(data.biomes.sceneryLayout.patchAlpha).setDepth(DEPTH.decal),
      );
      return;
    }
    if (piece.layer === 'clump') {
      const feet = y + MAP_FEET_BELOW_HEX_CENTER;
      const clump = this.add.image(x, feet, piece.image).setOrigin(0.5, 1).setScale(piece.scale).setFlipX(piece.flip).setDepth(this.standingDepth(feet));
      view.props.push(clump);
      view.clump = clump;
      view.shadows.push(this.add.image(x, feet - 1, SHADOW_TEXTURE).setScale((clump.displayWidth * BIG_CLUMP_SHADOW) / SHADOW_TEXTURE_WIDTH).setAlpha(PLACE_FOOTING.alpha).setDepth(DEPTH.shadow));
      return;
    }
    const px = x + piece.dx;
    const py = y + piece.dy;
    const prop = this.add.image(px, py, piece.image, piece.frame).setOrigin(0.5, 1).setScale(piece.scale).setFlipX(piece.flip).setDepth(this.standingDepth(py));
    view.props.push(prop);
    if (!piece.flat) view.shadows.push(this.contactShadow(px, py, prop.displayWidth));
    if (piece.glow) {
      const id = this.cityArtId ?? view.tile.biome;
      const biome = data.biomes.biomes[id];
      const { propGlow } = this.sceneryOf(id);
      // The lantern hangs off one side of the post. Follow it when the sprite is flipped.
      const lantern = piece.image === 'map_props_surface' && piece.frame === 2;
      const gx = lantern ? px + (piece.flip ? -1 : 1) * prop.displayWidth * (26 / 144) : px;
      const gy = py - (lantern ? prop.displayHeight * (96 / 168) : Math.min(9, prop.displayHeight / 2));
      if (biome) view.propGlows.push(this.glow(gx, gy, biome.colors.glow, propGlow.scale, propGlow.alpha, py));
    }
  }

  /** Where a place's current (the Undertow) carries the hydra from each hex of its way, but the last (it lets go there). */
  private carriedAlong(): Map<string, Hex> {
    const next = new Map<string, Hex>();
    for (const tile of this.shown.tiles.values()) {
      const path = tile.object?.kind === 'place' ? tile.object.carryPath : null;
      if (path) path.slice(0, -1).forEach((h, i) => next.set(hexKey(h), path[i + 1]!));
    }
    return next;
  }

  /**
   * A fast lane (GAME_DESIGN.md §5.2): flecks of foam sliding the way a current flows (map_current once drawn), or
   * the worn slabs of an old corridor. The way a place's current carries the hydra (`carriedTo`) gets flecks too.
   */
  private drawLane(view: HexView, x: number, y: number, carriedTo?: Hex): void {
    const lane = view.tile.lane;
    if (!lane && !carriedTo) return;
    const rng = new Rng(this.hexSeed(view.tile.hex) ^ 0x1a4e);
    if (lane === 'corridor') {
      // Piotr's slabs (map_corridor, a set) once drawn, else the ones made in code.
      const art = framesOf(this, getContext(this).data, 'map_corridor');
      const slabs = (art > 0 ? this.add.image(x, y, 'map_corridor', rng.int(0, art - 1)) : this.add.image(x, y, CORRIDOR_TEXTURE).setFlipY(rng.chance(0.5)))
        .setPosition(x + rng.int(-2, 2), y + rng.int(-1, 1))
        .setFlipX(rng.chance(0.5))
        .setAlpha(art > 0 ? LANES.corridorArtAlpha : LANES.corridorAlpha)
        .setDepth(DEPTH.decal);
      view.props.push(slabs);
      return;
    }
    const flow = lane ? laneFlow(view.tile) : null;
    const toHex = flow !== null ? hexAdd(view.tile.hex, HEX_DIRECTIONS[flow]!) : carriedTo;
    if (!toHex) return;
    const to = hexToPixel(LAYOUT, toHex);
    const angle = Math.atan2(to.y - y, to.x - x);
    const art = hasPicture(this, getContext(this).data, 'map_current');
    const frames = art ? Math.max(1, this.textures.get('map_current').frameTotal - 1) : 1;
    if (!rng.chance(LANES.fleckChance)) return;
    const between = ([from, to]: readonly [number, number]) => from + (to - from) * rng.next();
    const turn = angle + (rng.next() * 2 - 1) * LANES.wander;
    const reach = { x: Math.cos(turn) * Math.hypot(to.x - x, to.y - y) * LANES.drift, y: Math.sin(turn) * Math.hypot(to.x - x, to.y - y) * LANES.drift };
    const fleck = (art ? this.add.image(x, y, 'map_current', rng.int(0, frames - 1)) : this.add.image(x, y, CURRENT_TEXTURE)).setRotation(turn).setAlpha(0).setDepth(DEPTH.decal);
    if (art) fleck.setScale(between(LANES.artScale));
    view.props.push(fleck);
    const side = rng.int(-5, 5);
    const from = { x: x - reach.x * 0.5 + side * Math.sin(turn), y: y - reach.y * 0.5 - side * Math.cos(turn) * 0.6 };
    const ms = Math.round(between(LANES.fleckMs));
    this.tweens.add({
      targets: fleck,
      props: {
        x: { from: from.x, to: from.x + reach.x, ease: 'Sine.easeInOut' },
        y: { from: from.y, to: from.y + reach.y, ease: 'Sine.easeInOut' },
        alpha: { from: 0, to: between(LANES.fleckAlpha), yoyo: true, duration: ms / 2, ease: 'Sine.easeInOut' },
      },
      duration: ms,
      delay: rng.int(0, ms),
      repeat: -1,
      repeatDelay: Math.round(between(LANES.restMs)),
    });
  }

  /** On the surface: trees in the woods, now and then something lying in a field, reeds by the river. */
  private decorateSurface(view: HexView, x: number, y: number): void {
    const biome = getContext(this).data.biomes.biomes[view.tile.biome];
    const rng = new Rng(this.hexSeed(view.tile.hex));
    const put = (key: string, px: number, py: number, shadow: boolean, scale = 1): void => {
      const prop = this.add.image(px, py, key).setOrigin(0.5, 1).setScale(scale).setDepth(this.standingDepth(py));
      view.props.push(prop);
      if (shadow) view.shadows.push(this.contactShadow(px, py, prop.displayWidth));
    };
    if (view.tile.terrain === 'forest') {
      // Leave space between the two rear trunks. A short sapling may grow in front.
      const count = rng.int(...SURFACE_DECOR.trees);
      for (let i = 0; i < count; i++) {
        const px = x + (i === 0 ? -7 : i === 1 ? 7 : 0) + rng.int(-2, 2);
        const py = y + (i === 2 ? 6 : rng.int(-4, 2));
        put('map_tree', px, py, true, i === 2 ? 0.63 : rng.int(76, 110) / 100);
      }
      return;
    }
    if (!biome || biome.decorations.length === 0 || !rng.chance(SURFACE_DECOR.loneChance)) return;
    const kind = view.tile.terrain === 'water' ? 'reeds' : rng.pick(biome.decorations.filter((k) => k !== 'reeds'));
    if (!kind) return;
    // At village scale a full-height sprout would be as tall as a cottage.
    const scale = (kind === 'sprout' ? rng.int(36, 54) : rng.int(55, 80)) / 100;
    put(`map_deco_${kind}`, x + rng.int(-9, 9), y + rng.int(-4, 5), !FLAT_DECORATIONS.includes(kind), scale);
  }

  /** Image key of an object as it is now, or null when nothing is drawn (a hidden threshold looks like plain rock). */
  private objectKey(object: MapObject | null): string | null {
    if (!object) return null;
    const { world, biomes } = getContext(this).data;
    switch (object.kind) {
      case 'encounter':
        return `map_encounter_${Math.min(3, object.tier)}`;
      case 'muck':
      case 'moisture':
        return object.rich ? `map_${object.kind}_rich` : `map_${object.kind}`;
      case 'threshold':
        return object.state === 'hidden' ? null : object.state === 'closed' ? `map_threshold_${object.thresholdId}` : `map_threshold_${object.thresholdId}_open`;
      case 'place':
        return this.landmarkPicture(world.places[object.placeId]?.type === 'landmark' ? world.places[object.placeId]?.biome : undefined) ?? `map_place_${object.placeId}`;
      case 'lair':
        return this.landmarkPicture(biomes.lairBiome) ?? 'map_lair';
      case 'event': {
        if (object.done) return null;
        // An event put there by name may have its own figure (cultists at a camp, a Cinderkin), when its image is loaded.
        const figure = object.eventId ? this.run.rules.story.events.find((e) => e.id === object.eventId)?.mapFigure : null;
        if (figure && this.textures.exists(figure)) return figure;
        // A site left to chance shows its kind (events.json markers): its own picture, or a stand-in until it has one.
        const marker = object.marker ? getContext(this).data.events.markers?.[object.marker] : undefined;
        if (marker && typeof marker !== 'string') return hasPicture(this, getContext(this).data, marker.image) ? marker.image : marker.fallback;
        return 'map_event';
      }
      case 'flameShrine':
        return object.burning ? 'map_flame_shrine' : 'map_flame_shrine_out';
      case 'settlement': {
        // A ruin (deeds.json raids) has its own picture once Piotr draws it; until then the standing one, darkened.
        // A drowned one or an emptied village may have its own (docs/ASSETS.md); a drowned one falls back to the ruin.
        const data = getContext(this).data;
        const own = `map_settlement_${object.settlementId}_${object.raided}`;
        if ((object.raided === 'drowned' || object.raided === 'emptied') && hasPicture(this, data, own)) return own;
        const ruin = `map_settlement_${object.settlementId}_ruin`;
        if (isRuin(object) && hasPicture(this, data, ruin)) return ruin;
        return `map_settlement_${object.settlementId}`;
      }
      case 'find':
        return object.looted ? null : 'map_find';
      case 'curio': {
        // One of its biome's pictures (curios.json), as `sheet:frame`.
        const curio = getContext(this).data.curios.curios[object.curioId];
        if (!curio) return null;
        const sheet = `map_props_${curio.biome}`;
        return hasPicture(this, getContext(this).data, sheet) ? `${sheet}:${curio.picture - 1}` : 'map_event';
      }
      case 'passage':
        // A bog or a fungal chimney the hydra made (GAME_DESIGN.md §5.6) looks the same from both sides.
        if (object.made === 'bog') return 'map_bog';
        if (object.made === 'chimney') return 'map_fungal_chimney';
        // Up here a Passage is a crack in the ground; below, a shaft of light from one.
        return this.onSurface ? 'map_passage_down' : 'map_passage';
      case 'mistSource':
        return `map_mist_source_${object.sourceId}`;
      case 'sporeBed':
        return 'map_spore_bed';
      case 'castle':
        return this.run.state.surface.castle.opened ? 'map_castle_open' : 'map_castle';
      case 'stairs':
        // Down: an arch over steps into the dark; up: steps with daylight of the level above on them.
        return object.shaft ? 'map_cinder_shaft' : object.down ? 'map_stairs_down' : 'map_stairs_up';
      default:
        return `map_${object.kind}`;
    }
  }

  /** A biome's big landmark picture (map_landmark_<biome>, the Big World), once it exists. */
  private landmarkPicture(biome: string | undefined): string | null {
    if (!biome) return null;
    const key = `map_landmark_${biome}`;
    return hasPicture(this, getContext(this).data, key) ? key : null;
  }

  /** Redraws the object on a hex if it has changed (taken, opened...), with its light if it has one. */
  private syncObject(view: HexView): void {
    const object = this.shownObject(view);
    const key = this.objectKey(object);
    const sealed = object?.kind === 'event' && !object.done && object.eventId !== null && this.questSeals.has(object.eventId);
    // A shrine lit again may have a guard of another tier.
    const looks =
      object?.kind === 'flameShrine' && object.burning
        ? `${key}#${object.tier}`
        : object?.kind === 'mistSource' && object.awake
          ? `${key}#awake`
          : object?.kind === 'settlement' && object.raided
            ? `${key}#${object.raided}${object.scorched ? '#scorched' : ''}`
            : key;
    const drawn = sealed && looks ? `${looks}#quest` : looks;
    if (drawn === view.objectKey) return;
    view.object?.destroy();
    for (const shadow of view.objectShadows.splice(0)) shadow.destroy();
    for (const glow of view.objectGlows.splice(0)) glow.image.destroy();
    for (const extra of view.objectExtras.splice(0)) extra.destroy();
    view.object = null;
    view.objectKey = drawn;
    if (!object || !key) return;

    const { palette } = getContext(this).data;
    const { x, y } = hexToPixel(LAYOUT, view.tile.hex);
    if (object.kind === 'threshold' && object.state === 'open' && !STANDING_OPEN_THRESHOLDS.includes(object.thresholdId)) {
      // An open threshold lies flat on its floor, under whatever walks over it.
      view.object = this.add.image(x, y + MAP_GATE_FEET_BELOW_HEX_CENTER, key).setOrigin(0.5, 1).setDepth(DEPTH.decal);
      return;
    }
    const feet = object.kind === 'lair' ? y + 9 : object.kind === 'threshold' ? y + MAP_GATE_FEET_BELOW_HEX_CENTER : y + MAP_FEET_BELOW_HEX_CENTER;
    const [texture, frame] = key.includes(':') ? [key.slice(0, key.indexOf(':')), Number(key.slice(key.indexOf(':') + 1))] : [key, undefined];
    view.object = this.add.image(x, feet, texture, frame).setOrigin(0.5, 1).setScale(mapObjectScale(key, 1)).setDepth(this.standingDepth(feet));
    // Same-row rock blocks are sorted by the front edge of the hex. Keep the
    // landmark visible beside one, while letting the next row occlude it.
    if (object.kind === 'event' && texture.startsWith('map_landmark_')) {
      view.object.setDepth(this.standingDepth(y + MAP_TILE.faceHeight / 2) + 0.0001);
    }
    if (texture.startsWith('map_cultists')) setCampMotion(view.object, this.hexSeed(view.tile.hex) >>> 0);
    if (object.kind === 'curio') {
      // As big as the same picture among the scenery: the biome's propScales shrink a helmet next to a bush.
      const { curios, biomes } = getContext(this).data;
      const curio = curios.curios[object.curioId];
      const size = curio ? (biomes.biomes[curio.biome]?.scenery?.propScales?.[String(curio.picture)] ?? 1) : 1;
      view.object.setData('scale', curio?.scale ?? CURIO_SCALE * size);
    }
    // A closed threshold fills its hex, so it has no shadow of its own.
    if (object.kind !== 'threshold') view.objectShadows.push(this.contactShadow(x, feet, view.object.displayWidth));
    if (object.kind === 'place') {
      const width = Math.min(view.object.displayWidth * PLACE_FOOTING.share, PLACE_FOOTING.max);
      view.objectShadows.push(this.add.image(x, feet - 1, SHADOW_TEXTURE).setScale(width / SHADOW_TEXTURE_WIDTH).setAlpha(PLACE_FOOTING.alpha).setDepth(DEPTH.shadow));
    }
    const light = (tint: string, scale: number, alpha: number, height: number, dx = 0) => {
      view.objectGlows.push({ ...this.glow(x, feet, tint, scale, alpha, feet), dx, height });
    };
    if (object.kind === 'lair') light(palette.underground.bioluminescence, 1.1, 0.34, 9);
    if (object.kind === 'shrine' && !object.used) light('#7fe0d6', 0.9, 0.55, 40);
    if (object.kind === 'event') light(EVENT_GLOW, 0.4, 0.35, 12);
    if (object.kind === 'moisture') light('#7fd0e0', object.rich ? 0.57 : 0.43, 0.34, 4);
    // Under the sky a Passage is only a crack; its glow is for the dark.
    if (object.kind === 'passage' && !this.onSurface) {
      light('#d0e4dc', 0.8, 0.35, 8);
      view.objectExtras.push(this.add.image(x, feet, 'map_passage_light').setOrigin(0.5, 1).setDepth(this.standingDepth(feet)).setBlendMode(Phaser.BlendModes.SCREEN));
    }
    if (object.kind === 'stairs' && !object.down) {
      light('#d0e4dc', 0.8, 0.35, 8);
      view.objectExtras.push(this.add.image(x, feet, 'map_passage_light').setOrigin(0.5, 1).setDepth(this.standingDepth(feet)).setBlendMode(Phaser.BlendModes.SCREEN));
    }
    if (object.kind === 'stairs' && object.down) light('#c8503a', 0.7, 0.4, 6);
    if (object.kind === 'encounter' && object.tier >= 3) light(palette.order.orange, 0.6, 0.6, 22, 12);
    if (object.kind === 'threshold' && object.thresholdId === 'smoulderingSeam') light(palette.order.orange, 0.6, 0.5, 8);
    if (object.kind === 'threshold' && object.thresholdId === 'sealedDoor') light(EVENT_GLOW, 0.45, 0.3, 14);
    if (object.kind === 'place') {
      const glow = PLACE_GLOWS[object.placeId];
      if (glow) light(glow.tint, glow.scale, glow.alpha, glow.height);
    }
    if (object.kind === 'flameShrine' && object.burning) {
      light(palette.order.fire, 0.9, 0.65, 27);
      // Its guard stands beside it, a step in front.
      const guard = this.add.image(x + 12, feet + 2, `map_encounter_${Math.min(3, object.tier)}`).setOrigin(0.5, 1).setDepth(this.standingDepth(feet + 2));
      view.objectExtras.push(guard);
      view.objectShadows.push(this.contactShadow(guard.x, guard.y, guard.width * mapObjectScale(guard.texture.key, 1)));
    }
    if (object.kind === 'castle') light(palette.order.fire, 0.8, 0.55, 46);
    // An asleep mist source glows faintly, so it reads as something to wake; an awake one is lost in its own mist.
    if (object.kind === 'mistSource' && !object.awake) light(palette.mist, 0.55, 0.4, 6);
    if (object.kind === 'sporeBed' || (object.kind === 'passage' && object.made === 'chimney')) light(palette.underground.bioluminescence, 0.6, 0.4, 10);
    if (object.kind === 'settlement' && object.settlementId === 'camp') light(palette.order.orange, 0.5, 0.5, 4);
    if (object.kind === 'settlement' && object.raided) this.drawRaided(view, object, key, x, feet);
    if (object.kind === 'settlement' && object.raided && object.scorched) this.drawScorched(view);
    // A step of a quest waits here: the wax seal over it (growObject keeps it above the figure at every zoom).
    if (sealed) {
      view.objectExtras.push(this.add.image(x, feet, 'map_quest_seal').setOrigin(0.5, 1).setDepth(this.standingDepth(feet) + 0.0002).setData('above', true));
    }
    this.growObject(view);
  }

  /**
   * What a raid left (deeds.json raids, GAME_DESIGN.md §5.6). A ruin without a picture of its own is the standing one
   * darkened under rubble; a drowned one sinks into a bog; an emptied village is greyer, its fires out.
   */
  private drawRaided(view: HexView, object: Extract<MapObject, { kind: 'settlement' }>, key: string, x: number, feet: number): void {
    const image = view.object;
    if (!image || !isRuin(object)) return;
    if (object.raided === 'drowned') {
      // Under the ruin, the bog it sank into.
      view.objectExtras.push(this.add.image(x, feet + 2, 'map_bog').setOrigin(0.5, 1).setScale(RAID_LOOK.bogScale).setDepth(DEPTH.decal));
    }
    if (key.endsWith('_drowned')) {
      image.setOrigin(0.5, waterlineOrigin(getContext(this).data.raidShow, image));
      return;
    }
    if (key.endsWith('_ruin')) return;
    // The roofs are gone: only the lower part of the walls still stands (a frame of the same picture, cut lower).
    const texture = this.textures.get(image.texture.key);
    if (!texture.has(RUIN_FRAME)) {
      // In the picture's own pixels; an HD picture measures in screen units like the rest (view.ts useDensity).
      const base = texture.get();
      const density = texture.source[0]?.resolution ?? 1;
      const gone = Math.round(base.cutHeight * RAID_LOOK.roofsGone);
      const frame = texture.add(RUIN_FRAME, 0, base.cutX, base.cutY + gone, base.cutWidth, base.cutHeight - gone);
      if (frame && density !== 1) frame.setTrim(frame.cutWidth / density, frame.cutHeight / density, 0, 0, frame.cutWidth / density, frame.cutHeight / density);
    }
    image.setFrame(RUIN_FRAME);
    view.objectExtras.push(this.add.image(x, feet + 1, 'map_ruin_rubble').setOrigin(0.5, 1).setDepth(this.standingDepth(feet + 1)));
  }

  /** The fields round a settlement that fell in a rampage, burnt black (deeds.json raids.streak scorchFrom). */
  private drawScorched(view: HexView): void {
    const rng = new Rng(this.hexSeed(view.tile.hex) >>> 0);
    for (const h of [view.tile.hex, ...hexNeighbors(view.tile.hex)]) {
      const tile = this.shown.tiles.get(hexKey(h));
      if (!tile || (tile.object && !hexEquals(h, view.tile.hex))) continue;
      const { x, y } = hexToPixel(LAYOUT, h);
      for (let i = 0; i < 3; i++) {
        const width = 12 + rng.next() * 14;
        view.objectExtras.push(
          this.add.image(x + (rng.next() - 0.5) * 22, y + (rng.next() - 0.5) * 12, SHADOW_TEXTURE)
            .setScale(width / SHADOW_TEXTURE_WIDTH, (width * 0.5) / SHADOW_TEXTURE_WIDTH)
            .setAlpha(SCORCH.alpha * (0.6 + rng.next() * 0.4))
            .setDepth(DEPTH.decal),
        );
      }
    }
  }

  /** What a hex shows: a settlement whose raid is still to be played out stands as it was. */
  private shownObject(view: HexView): MapObject | null {
    const object = view.tile.object;
    if (object?.kind === 'settlement' && object.raided && this.raidsToShow.has(hexKey(view.tile.hex))) return { ...object, raided: undefined };
    return object;
  }

  /**
   * Plays out the next raid waiting (mapRaid.ts), once nothing else is on screen: the map is still, its event panel
   * closed. The map waits meanwhile (dialogues it started come after). True if one started.
   */
  private showNextRaid(): boolean {
    const { state } = this.run;
    if (this.animating || state.pendingEvent || this.raidsToShow.size === 0) return false;
    const [key, raid] = this.raidsToShow.entries().next().value as [string, { at: Hex; mark: RaidMark }];
    const view = this.views.get(key);
    const { x, y } = hexToPixel(LAYOUT, raid.at);
    if (!view || this.layer !== 'surface') {
      this.raidsToShow.delete(key);
      return this.showNextRaid();
    }
    this.animating = true;
    this.run.animating = true;
    this.panTo(raid.at);
    const data = getContext(this).data;
    playRaid(
      {
        scene: this,
        x,
        feet: y + MAP_FEET_BELOW_HEX_CENTER,
        building: view.object,
        hydra: this.token,
        depthAt: (feet) => this.standingDepth(feet),
        show: data.raidShow,
        hasPicture: (picture) => hasPicture(this, data, picture),
        sound: (cue) => playCue(this, 'map', cue),
        seed: this.hexSeed(raid.at),
        // In a rampage the fire runs out into the fields round it.
        burning: view.tile.object?.kind === 'settlement' && view.tile.object.scorched ? hexNeighbors(raid.at).map((h) => hexToPixel(LAYOUT, h)) : [],
      },
      raid.mark,
      () => {
        this.raidsToShow.delete(key);
        // The standing picture goes; the ruin is drawn in its place.
        view.objectKey = null;
        this.token.setAngle(0).setScale(this.iconScale);
        this.animating = false;
        this.run.animating = false;
        if (!this.showNextRaid()) {
          this.refresh();
          this.run.settle();
        }
      },
    );
    return true;
  }

  /** The tint a raid leaves on a settlement without a ruin picture of its own (white: none). */
  private raidTint(object: MapObject | null, drawn: string | null): number {
    if (object?.kind !== 'settlement' || !object.raided || /_(ruin|drowned|emptied)#/.test(drawn ?? '')) return 0xffffff;
    return object.raided === 'emptied' ? RAID_LOOK.emptiedTint : object.raided === 'drowned' ? RAID_LOOK.drownedTint : object.raided === 'trampled' ? RAID_LOOK.ruinTint : 0xffffff;
  }

  /** A light at (x, y), over something whose feet are at `groundY`. */
  private glow(x: number, y: number, tint: string, scale: number, alpha: number, groundY: number, overlay = this.onSurface): Glow {
    // Keep an underground halo with its source so that the hydra can pass in front of it.
    const glowSize = this.textures.getFrame('map_glow').width;
    const radius = (scale * glowSize) / 2;
    const image = this.add
      .image(x, y, LIGHT_TEXTURE)
      .setTint(color(tint))
      .setScale((2 * radius * (overlay ? 1 : LIGHTS.underground.haloScale)) / LIGHT_TEXTURE_SIZE)
      .setBlendMode(overlay ? Phaser.BlendModes.ADD : Phaser.BlendModes.SCREEN)
      .setDepth(overlay ? DEPTH.glow : this.standingDepth(groundY) + 0.0002);
    return { image, alpha: overlay ? alpha : alpha * LIGHTS.underground.haloAlpha, groundY, radius, color: color(tint) };
  }

  /** A soft shadow on the ground under something standing at (x, feetY), as wide as it is (within limits). */
  private contactShadow(x: number, feetY: number, width: number): Phaser.GameObjects.Image {
    const shadowWidth = Phaser.Math.Clamp(width * CONTACT_SHADOW.share, CONTACT_SHADOW.min, CONTACT_SHADOW.max);
    return this.add
      .image(x, feetY - 1, SHADOW_TEXTURE)
      .setScale(shadowWidth / SHADOW_TEXTURE_WIDTH)
      .setDepth(DEPTH.shadow);
  }

  private standingDepth(feetY: number): number {
    return DEPTH.standing + feetY / 1000;
  }

  private tokenDepth(feetY: number): number {
    return this.standingDepth(feetY + TOKEN_IN_FRONT) + 0.0005;
  }

  // ------------------------------------------------------------ keeping it up to date

  /** Brings every hex in line with the run state: what is known, what changed, where the hydra can go, and the hints. */
  private refresh(): void {
    this.questSeals = questSealedEvents(this.run.state, this.run.rules);
    this.syncBiomeOverlay();
    const visibility = this.known;
    const lightProps = !this.onSurface || isNight(this.run.state.turn, this.run.rules);
    const whispered = !this.onSurface && encountersRevealed(this.run.state, this.run.rules);
    this.ground.update(visibility);
    for (const [key, view] of this.views) {
      const state = visibility.get(key);
      const known = state !== undefined;
      const tint = state === 'remembered' ? REMEMBERED_TINT : this.ambientTint(this.cityArtId ?? view.tile.biome);
      view.groundKey = this.groundKey(view.tile);
      this.syncObject(view);
      for (const image of view.props) image.setVisible(known).setTint(tint);
      // Seen from afar: an outline until she has seen it, then the building itself.
      view.far?.setVisible(true).setTint(known ? tint : FAR_TINT).setAlpha(known ? 1 : FAR_ALPHA);
      for (const shadow of view.shadows) shadow.setVisible(known);
      for (const glow of view.propGlows) glow.image.setVisible(known && lightProps).setAlpha(state === 'remembered' ? glow.alpha * 0.4 : glow.alpha);

      const object = this.shownObject(view);
      const spent = (object?.kind === 'shrine' && object.used) || (object?.kind === 'remains' && object.looted) || (object?.kind === 'curio' && object.done);
      view.whispered = false;
      if (view.object) {
        // The mycelium tells where the Order's people are, even out of sight.
        const ghost = whispered && object?.kind === 'encounter' && state !== 'visible';
        view.whispered = ghost;
        // Dim the luminous nest behind the bronze heads while the hydra rests.
        const home = object?.kind === 'lair' && hexEquals(this.run.state.hydra.position, view.tile.hex);
        view.object
          .setVisible(known || ghost)
          .setTint(ghost ? WHISPERED_TINT : spent ? SPENT_TINT : home ? 0x929f9d : multiplyTint(tint, this.raidTint(object, view.objectKey)))
          .setAlpha(ghost ? WHISPERED_ALPHA : 1);
      }
      this.interest.sync(key, view.object, interestOf(view.tile.object, this.run.rules), known && (view.object?.visible ?? false) && !view.whispered);
      for (const extra of view.objectExtras) extra.setVisible(known).setTint(tint);
      for (const shadow of view.objectShadows) shadow.setVisible(known);
      for (const glow of view.objectGlows) glow.image.setVisible(known && !spent).setAlpha(state === 'remembered' ? glow.alpha * 0.4 : glow.alpha);
    }
    const reachable = this.run.state.pendingBattle ? [] : [...this.run.reachable().keys()];
    this.path.clear();
    this.drawReach(reachable);
    this.drawJourney();
    this.refreshHints();
    this.refreshMist();
    this.refreshSpores();
    this.showHidden();
    this.order.sync(this.run.state);
    this.worms.sync(this.run.state);
    this.worldMarks.sync(this.run.state, this.run.rules);
    const { turn, seed, hydra } = this.run.state;
    this.walls?.sync(turn, seed, hydra.position);
    this.walls?.showHoles(holesHere(this.run.state));
    this.drawLights();
    this.seeThroughTallPlaces();
    this.announceNewBiomes();
    this.refreshChamberTeasers();
    this.playAmbience();
    this.cullOffScreen(true);
    this.continueStory();
  }

  /** A dialogue, a battle or the ending waits for the name of a new land to go: the map takes no moves meanwhile. */
  /**
   * The arrows and the number pad (from the HUD's keys): the hydra steps one hex that way, as a click would send her.
   * A hex she can't walk to this turn that holds a place or a threshold opens it, as a tap does.
   */
  stepHydra(key: StepKey): void {
    if (this.animating || this.run.animating || this.run.talking || this.leaving || this.storyWaits()) return;
    const here = this.run.state.hydra.position;
    const reachable = this.run.reachable();
    const options = stepOptions(key, this.stepDrift);
    for (const option of options) {
      const target = hexAdd(here, option.step);
      if (!reachable.has(hexKey(target))) continue;
      this.stepDrift = option.drift;
      this.setJourney(null);
      this.run.moveTo(target);
      return;
    }
    const ahead = hexAdd(here, options[0]!.step);
    const tile = this.shown.tiles.get(hexKey(ahead));
    if (tile?.object) this.run.inspect(ahead);
    else if (tile && tile.terrain !== 'rock' && this.known.has(hexKey(ahead))) this.run.notice('outOfReach');
  }

  /** Shift + arrows: the view moves a step that way (screen units, -1..1 in each direction). */
  scrollStep(dx: number, dy: number): void {
    if (this.showingVista) return;
    const cam = this.cameras.main;
    cam.scrollX += (dx * EDGE_SCROLL.keyStep * viewScale(this)) / cam.zoom;
    cam.scrollY += (dy * EDGE_SCROLL.keyStep * viewScale(this)) / cam.zoom;
  }

  /** The mouse resting at the edge of the screen scrolls the map that way (EDGE_SCROLL), as in Heroes. */
  private scrollAtEdge(delta: number): void {
    const pointer = this.input.activePointer;
    if (!this.pointerInside || pointer.wasTouch || pointer.isDown || this.animating || this.showingVista || this.run.talking) return;
    const cam = this.cameras.main;
    const band = EDGE_SCROLL.band * viewScale(this);
    const dx = pointer.x < band ? -1 : pointer.x > cam.width - band ? 1 : 0;
    const dy = pointer.y < band ? -1 : pointer.y > cam.height - band ? 1 : 0;
    if (dx === 0 && dy === 0) return;
    const step = (EDGE_SCROLL.speed * viewScale(this) * delta) / 1000 / cam.zoom;
    cam.scrollX += dx * step;
    cam.scrollY += dy * step;
  }

  private storyWaits(): boolean {
    const { state } = this.run;
    return this.showingVista || (this.card !== null && (this.run.nextDialogue() !== null || !!state.pendingBattle || !!state.won));
  }

  /**
   * What waits after a move or a panel: dialogues first (each in turn on the dialogue screen), then the battle the
   * hydra walked into. An open event's panel goes before both.
   */
  private continueStory(): void {
    const { run } = this;
    if (this.animating || run.talking || this.leaving || run.state.pendingEvent || run.state.over) return;
    // The name of a new land first; the heads talk about it (and the battle starts) after.
    if (this.card) return;
    // The test panel can keep the heads or the Serpent quiet: their dialogues pass as if read, with no answer picked.
    for (let next = run.nextDialogue(); next && run.quietForTest(next); next = run.nextDialogue()) run.dialogueShown(null);
    if (run.nextDialogue()) {
      run.talking = true;
      this.path.clear();
      this.scene.launch(SceneKey.Dialogue);
      return;
    }
    if (run.state.won) {
      // The Eternal Flame is out, and everyone has had their say: the ending.
      this.leaving = true;
      this.cameras.main.fadeOut(900, 5, 9, 10);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SceneKey.Ending));
      return;
    }
    if (run.state.pendingBattle) {
      this.leaving = true;
      this.startBattle();
    }
  }

  /**
   * Rock turns see-through where it would hide the hydra or something she needs to see. Places, landmarks and big
   * clumps stay solid and may stand in front of her (Piotr, 2026-12-23: see-through, they were often hard to see).
   */
  private seeThroughTallPlaces(): void {
    const behind: Phaser.GameObjects.Image[] = [this.token];
    for (const view of this.views.values()) {
      const object = view.tile.object;
      if (!object || !view.object?.visible) continue;
      if (object.kind === 'encounter' || object.kind === 'shrine' || object.kind === 'flameShrine' ||
        object.kind === 'event' || object.kind === 'curio' || object.kind === 'muck' || object.kind === 'moisture' || object.kind === 'hoard' ||
        (object.kind === 'remains' && !object.looted) || (object.kind === 'threshold' && object.state === 'closed')) behind.push(view.object);
    }
    const protectedAreas = behind.map((image) => ({ image, bounds: image.getBounds(), depth: image.depth }));
    this.ground.seeThrough(protectedAreas, SEE_THROUGH.alpha);
  }

  /** One line around everywhere the hydra can go (and the hex it stands on), with rounded corners; none when it can't move. */
  private drawReach(keys: readonly string[]): void {
    if (keys.length === 0) return this.reach.hide();
    const map = this.shown;
    this.reach.draw([this.run.state.hydra.position, ...keys.map((key) => map.tiles.get(key)!.hex)], LAYOUT);
  }

  /** With a mouse: dots along the way the hydra would walk to the hex under the pointer, and a ring around it. */
  private showPath(pointer: Phaser.Input.Pointer): void {
    const path = this.path;
    path.clear();
    if (this.animating || this.run.talking || this.run.state.pendingBattle) return;
    const reachable = this.run.reachable();
    const target = this.pointedHex(pointer, reachable);
    const way = target && reachable.get(hexKey(target));
    // The planned journey shows its own way.
    if (!way || (this.journey && hexEquals(target, this.journey))) return;
    this.dotsAlong(path, way.path, () => PATH_DOTS.alpha);
  }

  /** The travel plan, drawn again for where the hydra is now; dropped when there is no way there any more. */
  private drawJourney(): void {
    const dots = this.journeyDots;
    dots.clear();
    this.journeyTurns.setVisible(false);
    if (!this.journey || this.animating) return;
    const journey = this.run.plan(this.journey);
    if (!journey) {
      this.setJourney(null);
      return;
    }
    const { turns, path } = journey;
    this.dotsAlong(dots, path, (step) => (turns[step] === 0 ? PATH_DOTS.alpha : JOURNEY.laterAlpha));
    for (let i = 0; i < path.length - 1; i++) {
      if (turns[i] === turns[i + 1]) continue;
      const end = hexToPixel(LAYOUT, path[i]!);
      this.pathDot(dots, end.x, end.y, JOURNEY.turnEndRadius, turns[i] === 0 ? PATH_DOTS.alpha : JOURNEY.laterAlpha);
    }
    const days = turns[turns.length - 1]! + 1;
    if (days > 1) {
      const last = hexToPixel(LAYOUT, path[path.length - 1]!);
      this.journeyTurns.setText(String(days)).setScale(this.pathWeight).setPosition(last.x + PATH_DOTS.ringWidth / 2, last.y).setVisible(true);
    }
  }

  /** A fine dark edge keeps a trail visible over light rock and water. */
  private pathDot(g: Phaser.GameObjects.Graphics, x: number, y: number, radius: number, alpha: number): void {
    g.fillStyle(0x081211, 0.77 * alpha).fillCircle(x, y, (radius + 0.55) * this.pathWeight);
    g.fillStyle(PATH_DOTS.colour, alpha).fillCircle(x, y, radius * this.pathWeight);
  }

  /**
   * Dots at even steps along a way from the hydra (the first a little away from it, none inside the ring at the end),
   * each as bright as `alphaOf` says for the step of the way it lies on, and a ring around the last hex.
   */
  private dotsAlong(g: Phaser.GameObjects.Graphics, way: readonly Hex[], alphaOf: (step: number) => number): void {
    const points = [this.run.state.hydra.position, ...way].map((h) => hexToPixel(LAYOUT, h));
    let along = PATH_DOTS.start;
    let walked = 0;
    const end = points.slice(1).reduce((sum, p, i) => sum + Phaser.Math.Distance.BetweenPoints(points[i]!, p), 0) - PATH_DOTS.ringWidth / 2;
    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1]!;
      const to = points[i]!;
      const length = Phaser.Math.Distance.BetweenPoints(from, to);
      const alpha = alphaOf(i - 1);
      for (; along <= walked + length && along < end; along += PATH_DOTS.spacing) {
        const t = (along - walked) / length;
        this.pathDot(g, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, PATH_DOTS.radius, alpha);
      }
      walked += length;
    }
    const last = points[points.length - 1]!;
    const alpha = alphaOf(way.length - 1);
    const stroke = PATH_DOTS.stroke * this.pathWeight;
    g.lineStyle(stroke * 2.3, 0x081211, 0.6 * alpha).strokeEllipse(last.x, last.y, PATH_DOTS.ringWidth, PATH_DOTS.ringHeight);
    g.lineStyle(stroke, PATH_DOTS.colour, alpha).strokeEllipse(last.x, last.y, PATH_DOTS.ringWidth, PATH_DOTS.ringHeight);
  }

  /** Draws the light again: the hydra's, every glow in sight or remembered, and the encounters the mycelium tells about. */
  private drawLights(): void {
    const daylight = this.onSurface && !isNight(this.run.state.turn, this.run.rules);
    const lights: Light[] = [{ x: this.token.x, y: this.token.y, ...LIGHTS.hydra, strength: daylight ? LIGHTS.hydraInDaylight : LIGHTS.hydra.strength }];
    for (const view of this.views.values()) {
      for (const glow of [...view.propGlows, ...view.objectGlows]) {
        if (!glow.image.visible) continue;
        lights.push({ x: glow.image.x, y: glow.groundY, radius: glow.radius * LIGHTS.glowReach, color: glow.color, strength: glow.image.alpha * LIGHTS.glowStrength });
      }
      if (view.whispered && view.object) lights.push({ x: view.object.x, y: view.object.y, color: WHISPERED_TINT, ...LIGHTS.whispered });
    }
    for (const glow of this.heat.values()) {
      lights.push({ x: glow.image.x, y: glow.groundY, radius: glow.radius * LIGHTS.glowReach, color: glow.color, strength: glow.alpha * LIGHTS.glowStrength });
    }
    lights.push(...this.order.lights());
    lights.push(...this.worms.lights());
    const breach = this.walls?.light();
    if (breach) lights.push(breach);
    if (this.chamberGlows.length > 0) {
      const known = this.known;
      for (const chamber of this.chamberGlows) {
        if (chamber.hexes.some((k) => known.has(k))) lights.push({ x: chamber.x, y: chamber.y, radius: chamber.radius, color: chamber.color, strength: chamber.strength });
      }
    }
    this.light.draw(lights, this.ambient(), !this.onSurface);
  }

  /** The light where nothing shines: the underground's own; on the surface, the day's or the night's. */
  private ambient(): number {
    if (!this.onSurface) return LIGHTS.underground.ambient;
    return isNight(this.run.state.turn, this.run.rules) ? SURFACE_AMBIENT.night : SURFACE_AMBIENT.day;
  }

  /** Mist over the known surface hexes that have it: drawn and moved by MapMist (mapMist.ts). */
  private refreshMist(): void {
    if (!this.onSurface) {
      this.mist?.clear();
      return;
    }
    this.mist ??= new MapMist(this, LAYOUT, { ground: DEPTH.decal, standing: (feetY) => this.standingDepth(feetY) });
    this.mist.sync(this.run.state, this.run.rules, this.known, this.shown.tiles.values());
  }

  /** Hidden in the roots or a spore cloud, the hydra fades a little, so the player sees she is. */
  private showHidden(): void {
    const hidden = !this.onSurface && Number.isFinite(hiddenUnlessWithin(this.run.state, this.run.rules));
    this.tweens.add({ targets: [this.token, this.tokenShadow], alpha: hidden ? HIDDEN_ALPHA : 1, duration: 300 });
  }

  /** Spore clouds over the underground hexes the hydra sees now (they drift with the turns, so remembered ones would lie). */
  private refreshSpores(): void {
    if (this.onSurface) return;
    const { state, rules } = this.run;
    const { biomes } = getContext(this).data;
    const seen = [...this.known].flatMap(([key, v]) => (v === 'visible' ? [key] : []));
    const wanted = sporeCloudKeys(state, seen, rules);
    for (const key of wanted) {
      if (this.spores.has(key)) continue;
      const tile = this.shown.tiles.get(key)!;
      const { x, y } = hexToPixel(LAYOUT, tile.hex);
      const glow = color(biomes.biomes[tile.biome]?.colors.glow ?? '#c65bd6');
      const grey = color(SPORES.greyTint);
      const channel = (shift: number): number => {
        const from = (glow >> shift) & 0xff;
        return Math.round(from + (((grey >> shift) & 0xff) - from) * SPORES.grey) << shift;
      };
      const tint = channel(16) | channel(8) | channel(0);
      const rng = new Rng(this.hexSeed(tile.hex) ^ 0x5b0e);
      const puffs: Phaser.GameObjects.Image[] = [];
      for (const layer of SPORES.layers) {
        const size = (SPORES.sizes[0] + rng.next() * (SPORES.sizes[1] - SPORES.sizes[0])) * MAP_COLUMN_WIDTH;
        const px = x + rng.int(-SPORES.spread, SPORES.spread);
        const py = y - 4 + rng.int(-SPORES.spread, SPORES.spread) * 0.6;
        const puff = this.add
          .image(px, py, LIGHT_TEXTURE)
          .setTint(tint)
          .setScale(size / LIGHT_TEXTURE_SIZE, (size * 0.6) / LIGHT_TEXTURE_SIZE)
          .setDepth(layer.depth)
          .setAlpha(0);
        this.tweens.add({ targets: puff, x: px + layer.drift, duration: SPORES.driftMs + rng.int(0, 1200), yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: rng.int(0, 900) });
        this.tweens.add({ targets: puff, alpha: layer.alpha, duration: 500 });
        puffs.push(puff);
      }
      this.spores.set(key, puffs);
    }
    for (const [key, puffs] of this.spores) {
      if (wanted.has(key)) continue;
      this.tweens.killTweensOf(puffs);
      this.spores.delete(key);
      this.tweens.add({ targets: puffs, alpha: 0, duration: 500, onComplete: () => puffs.forEach((puff) => puff.destroy()) });
    }
  }

  /** Draughts drift over hexes next to hidden thresholds; echoes pulse where they were heard, until their source is seen. */
  private refreshHints(): void {
    const { state } = this.run;
    if (this.onSurface) return;
    const draughtKeys = new Set<string>();
    for (const h of knownDraughts(state)) {
      const key = hexKey(h);
      draughtKeys.add(key);
      if (this.draughts.has(key)) continue;
      const { x, y } = hexToPixel(LAYOUT, h);
      const wisp = this.add.image(x, y - 4, 'map_draught').setDepth(DEPTH.hint).setAlpha(0);
      this.tweens.add({ targets: wisp, alpha: { from: 0.45, to: 1 }, x: x + 4, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: (Math.abs(h.q * 7 + h.r * 3) % 5) * 200 });
      this.draughts.set(key, wisp);
    }
    for (const [key, wisp] of this.draughts) {
      if (draughtKeys.has(key)) continue;
      this.tweens.killTweensOf(wisp);
      wisp.destroy();
      this.draughts.delete(key);
    }

    const echoKeys = new Set<string>();
    const level = this.level;
    for (const echo of level.echoes) {
      if (level.visibility.has(hexKey(echo.source))) continue;
      const key = hexKey(echo.mark);
      echoKeys.add(key);
      if (this.echoes.has(key)) continue;
      const { x, y } = hexToPixel(LAYOUT, echo.mark);
      const mark = this.add.image(x, y - 16, 'map_echo').setDepth(DEPTH.hint);
      this.tweens.add({ targets: mark, alpha: { from: 0.35, to: 1 }, y: y - 19, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.echoes.set(key, mark);
    }
    for (const [key, mark] of this.echoes) {
      if (echoKeys.has(key)) continue;
      this.tweens.killTweensOf(mark);
      mark.destroy();
      this.echoes.delete(key);
    }

    const hotKeys = new Set<string>();
    for (const [key, lastTurn] of Object.entries(level.hotUntil)) {
      if (lastTurn < state.turn || !level.visibility.has(key)) continue;
      hotKeys.add(key);
      if (this.heat.has(key)) continue;
      const h = level.map.tiles.get(key)!.hex;
      const { x, y } = hexToPixel(LAYOUT, h);
      // The heat warning must remain visible over scenery.
      const glow = this.glow(x, y - 2, HEAT.tint, HEAT.scale, HEAT.alpha, y, true);
      glow.image.setAlpha(HEAT.alpha);
      const flicker = HEAT.flickerMs + (Math.abs(h.q * 7 + h.r * 3) % 5) * 60;
      this.tweens.add({ targets: glow.image, alpha: { from: HEAT.alpha * 0.55, to: HEAT.alpha }, duration: flicker, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.heat.set(key, glow);
    }
    for (const [key, glow] of this.heat) {
      if (hotKeys.has(key)) continue;
      this.tweens.killTweensOf(glow.image);
      glow.image.destroy();
      this.heat.delete(key);
    }

    // Chasms, once known, glow with the light of what lies below (they never become unknown again).
    const abyss = this.onSurface ? undefined : getContext(this).data.depths.chasms.levels.find((c) => c.level === depthNow(state))?.glow;
    if (abyss) {
      for (const tile of level.map.tiles.values()) {
        const key = hexKey(tile.hex);
        if (tile.chasm !== true || this.chasmGlows.has(key) || !level.visibility.has(key)) continue;
        const { x, y } = hexToPixel(LAYOUT, tile.hex);
        const glow = this.glow(x, y + 2, abyss, CHASM_GLOW.scale, CHASM_GLOW.alpha, y - 12);
        glow.image.setAlpha(glow.alpha);
        const breathe = CHASM_GLOW.breatheMs + (Math.abs(tile.hex.q * 5 + tile.hex.r * 11) % 7) * 180;
        this.tweens.add({ targets: glow.image, alpha: { from: glow.alpha * 0.6, to: glow.alpha }, duration: breathe, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.chasmGlows.set(key, glow);
      }
    }
  }

  /**
   * The first step into a biome this hydra has not been in comes up as the title of a new land (GAME_DESIGN.md §9.2):
   * its name and line over its vista (discovery_<biome>, once drawn), with a chord when no hydra of the account has
   * found it before. Every other crossing into another land (back home too) brings a shorter card of the same land.
   * Only lands of this map (the surface has its own).
   */
  private announceNewBiomes(): void {
    if (this.city) {
      // Do not defer the districts' own discovery cards until she has left the city.
      for (const id of this.run.state.story.biomesEntered) this.run.knownBiomes.add(id);
      this.showNextBiomeName();
      return;
    }
    const { biomes } = getContext(this).data;
    const here = new Set([...this.shown.tiles.values()].map((t) => t.biome));
    const fresh: string[] = [];
    for (const biomeId of this.run.state.story.biomesEntered) {
      if (this.run.knownBiomes.has(biomeId) || !here.has(biomeId)) continue;
      this.run.knownBiomes.add(biomeId);
      if (biomeId !== biomes.lairBiome) fresh.push(biomeId);
    }
    const standing = this.shown.tiles.get(hexKey(this.run.state.hydra.position))?.biome ?? null;
    const before = this.lastBiome;
    if (standing !== null) this.lastBiome = standing;
    const queue = (biome: string, returning: boolean): void => {
      if (!biomes.biomes[biome] || this.cardBiome === biome || this.biomeNames.some((n) => n.biome === biome)) return;
      this.biomeNames.push({ biome, returning });
    };
    for (const biome of fresh) queue(biome, false);
    if (before !== null && standing !== null && standing !== before && !fresh.includes(standing)) queue(standing, true);
    this.showNextBiomeName();
  }

  private showNextBiomeName(): void {
    const next = this.biomeNames.shift();
    if (next === undefined || this.card || this.run.talking) {
      if (next !== undefined) this.biomeNames.unshift(next);
      return;
    }
    const { biome: biomeId, returning } = next;
    const biome = landBiome(getContext(this).data, biomeId);
    if (!biome) return;
    const keeper = lineages(this);
    const firstEver = !returning && !(keeper.profile.knowledge.landsFound ?? []).some((l) => l.biome === biomeId);
    playCue(this, 'map', firstEver ? 'newLand' : 'landEntered');
    const motion = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const card = landCard(this, biomeId, returning ? 'return' : firstEver ? 'new' : 'known', motion);
    this.card = card;
    this.cardBiome = biomeId;
    this.press = null;
    this.pinch = null;
    this.zoomGoal = null;
    this.path.clear();
    this.coverScreen();
    if (motion) {
      this.spreadTitle(card.title);
      this.revealLand(biomeId, biome.colors.glow, firstEver);
    }
    const rule = biome.mapRule?.text;
    const queued = this.biomeNames.length > 0 ? BIOME_LABEL_QUEUED_SHARE : 1;
    const hold = returning
      ? BIOME_RETURN_MS * queued
      : (BIOME_LABEL_MS * (firstEver ? 1.6 : BIOME_KNOWN_SHARE) + (rule ? BIOME_RULE_EXTRA_MS : 0)) * queued;
    const fadeIn = returning ? 400 : 700;
    const fadeOut = returning ? 500 : 800;
    let ended = false;
    const end = (): void => {
      if (ended) return;
      ended = true;
      chain.stop();
      card.layer.destroy();
      this.press = null;
      this.card = null;
      this.cardBiome = null;
      this.endBiomeName = null;
      this.showNextBiomeName();
      this.continueStory();
    };
    const chain = this.tweens.chain({
      targets: card.layer,
      tweens: [
        { alpha: 1, duration: fadeIn },
        { alpha: 1, duration: Math.max(300, hold - fadeIn - 200) },
        { alpha: 0, duration: fadeOut },
      ],
      onComplete: end,
    });
    this.endBiomeName = end;
  }

  /** The name of a land found for the first time draws itself together, its letters closing up as it fades in. */
  private spreadTitle(title: Phaser.GameObjects.Text): void {
    const [wide, usual] = LAND_REVEAL.letterSpacing;
    this.tweens.addCounter({
      from: wide,
      to: usual,
      duration: LAND_REVEAL.titleMs,
      ease: 'Cubic.easeOut',
      onUpdate: (tween) => {
        if (!title.active) return;
        title.letterSpacing = tween.getValue() ?? usual;
        title.updateText();
      },
    });
  }

  /**
   * A new land comes into sight (GAME_DESIGN.md §9.2): its light sweeps out from the hydra over the map, and its
   * ground that she sees lights up hex by hex, nearest first, like a wave. Bigger for a land no hydra has found.
   */
  private revealLand(biomeId: string, glow: string, big: boolean): void {
    const { state } = this.run;
    const here = state.hydra.position;
    const { x, y } = hexToPixel(LAYOUT, here);
    const tint = color(glow);
    const reach = (LAND_REVEAL.sweepHexes * MAP_COLUMN_WIDTH * 2) / LIGHT_TEXTURE_SIZE;
    for (let i = 0; i < (big ? 2 : 1); i++) {
      const sweep = this.add.image(x, y, LIGHT_TEXTURE).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.glow).setScale(0.05).setAlpha(0);
      const delay = i * LAND_REVEAL.secondSweepMs;
      this.tweens.add({ targets: sweep, scaleX: reach, scaleY: reach * 0.62, duration: LAND_REVEAL.sweepMs, delay, ease: 'Cubic.easeOut', onComplete: () => sweep.destroy() });
      // It brightens as it spreads, then fades: never a hot spot on the hydra.
      const peak = big ? LAND_REVEAL.sweepAlpha : LAND_REVEAL.sweepAlpha * 0.6;
      this.tweens.chain({
        targets: sweep,
        tweens: [
          { alpha: peak, duration: LAND_REVEAL.sweepMs * 0.3, delay, ease: 'Sine.easeOut' },
          { alpha: 0, duration: LAND_REVEAL.sweepMs * 0.7, ease: 'Sine.easeIn' },
        ],
      });
    }
    const ground = [...this.known]
      .flatMap(([key, seen]) => {
        const tile = seen === 'visible' ? this.shown.tiles.get(key) : undefined;
        return tile && (this.cityArtId ?? tile.biome) === biomeId && tile.terrain !== 'rock' ? [tile] : [];
      })
      .map((tile) => ({ tile, distance: hexDistance(here, tile.hex) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, LAND_REVEAL.maxHexes);
    const size = (MAP_COLUMN_WIDTH * LAND_REVEAL.hexGlowSize) / LIGHT_TEXTURE_SIZE;
    for (const { tile, distance } of ground) {
      const at = hexToPixel(LAYOUT, tile.hex);
      const light = this.add.image(at.x, at.y, LIGHT_TEXTURE).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.glow).setScale(size, size * 0.62).setAlpha(0);
      this.tweens.add({
        targets: light,
        alpha: { from: 0, to: big ? LAND_REVEAL.hexAlpha : LAND_REVEAL.hexAlpha * 0.7 },
        duration: LAND_REVEAL.hexMs / 2,
        delay: LAND_REVEAL.firstHexMs + distance * LAND_REVEAL.perHexMs,
        yoyo: true,
        ease: 'Sine.easeInOut',
        onComplete: () => light.destroy(),
      });
      // A mote rises off it and fades, as if the land breathed out.
      const mote = this.add.image(at.x, at.y - 2, LIGHT_TEXTURE).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.glow).setScale(size * 0.18).setAlpha(0);
      this.tweens.add({
        targets: mote,
        y: at.y - 2 - LAND_REVEAL.moteRise,
        alpha: { from: 0.9, to: 0 },
        duration: LAND_REVEAL.hexMs * 1.4,
        delay: LAND_REVEAL.firstHexMs + distance * LAND_REVEAL.perHexMs + LAND_REVEAL.hexMs / 3,
        ease: 'Quad.easeOut',
        onComplete: () => mote.destroy(),
      });
    }
  }

  /** Walks (or floats, carried by a current) the hydra along the path it took, then shows the new state. */
  private animate(events: RunEvent[]): void {
    // She died on the map (she followed the song, GAME_DESIGN.md §10.1): the screen fades to the Book of Lineages.
    if (events.some((e) => e.type === 'hydraDied') && this.run.state.over) {
      this.toGeneration();
      return;
    }
    if (events.some((e) => e.type === 'climbed')) {
      this.changeLayer();
      return;
    }
    // A raid is played out once its panel closes; till then the settlement stands (showNextRaid).
    for (const e of events) if (e.type === 'settlementRaided' && this.layer === 'surface') this.raidsToShow.set(hexKey(e.at), { at: e.at, mark: e.mark });
    const tunnel = events.find(e => e.type === 'tunnelBored');
    if (tunnel) this.walls?.play(tunnel.at, 'great', true);
    for (const e of events) if (e.type === 'cinderBreakthrough') this.walls?.play(e.at, e.size);
    const legs: WalkLeg[] = [];
    const { walk: onFoot, carried } = getContext(this).data.hydraWalk;
    for (const event of events) {
      if (event.type === 'moved' && event.path.length > 0) legs.push({ hexes: event.path, stepMs: onFoot.stepMs, onFoot: true, sway: 0 });
      if (event.type === 'carried' && event.path.length > 0) legs.push({ hexes: event.path, stepMs: carried.stepMs, onFoot: false, sway: carried.swayDegrees });
    }
    this.worldMarks.play(events, this.run.rules);
    // Something far off opened: the camera goes to show it (a hall a world event made known, too).
    const here = this.run.state.hydra.position;
    const revealed = events.find(
      (e) =>
        e.type === 'thresholdRevealed' ||
        e.type === 'tunnelBored' ||
        e.type === 'leadPlaced' ||
        // Only to something she can see there now: a pan into the dark shows nothing.
        (e.type === 'worldEventHappened' && e.at !== null && hexDistance(e.at, here) > WORLD_EVENT_PAN_FROM && this.known.has(hexKey(e.at))),
    ) as { at: Hex } | undefined;
    if (legs.length === 0) {
      // Even if the camera is still settling on the hydra (a lead appears right after she steps on an event).
      if (revealed) this.panTo(revealed.at, true);
      this.animateOrder(events);
      return;
    }
    this.animating = true;
    this.run.animating = true;
    this.reach.hide();
    this.path.clear();
    this.journeyDots.clear();
    this.journeyTurns.setVisible(false);
    const walk = this.walkAlong(legs);
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: walk.duration,
      onUpdate: (tween) => {
        walk.at(tween.getValue() ?? 0);
        this.token.setDepth(this.tokenDepth(this.tokenShadow.y + 1));
        this.keepInView(this.token.x, this.token.y);
        this.drawLights();
      },
      onComplete: () => {
        walk.at(1);
        this.animating = false;
        this.gait = STANDING;
        this.token.setAngle(0).setScale(this.iconScale);
        if (this.journey && hexEquals(this.journey, this.run.state.hydra.position)) this.setJourney(null);
        if (!this.run.state.pendingBattle) this.panTo(revealed?.at ?? this.run.state.hydra.position);
        this.run.animating = false;
        this.refresh();
        this.run.settle();
      },
    });
  }

  /**
   * The hydra's walk along legs of hexes (walked, or carried faster by a current): one smooth curve from where it
   * stands through every hex, and a function that puts it where it is at a share of the walk's time (0..1). On foot
   * she walks heavily (hydraGait.ts): one footfall per hex, a pair of legs swinging between, tracks where they land.
   * It speeds up at the start and slows down at the end (hydraWalk.json rampSteps).
   */
  private walkAlong(legs: WalkLeg[]): { duration: number; at: (share: number) => void } {
    const feel = getContext(this).data.hydraWalk;
    let lastTravelled = 0;
    const steps = legs.flatMap((leg) => leg.hexes.map(() => leg));
    const hexes = legs.flatMap((leg) => leg.hexes);
    const points = [new Phaser.Math.Vector2(this.token.x, this.token.y), ...legs.flatMap((leg) => leg.hexes.map((h) => new Phaser.Math.Vector2(this.tokenPosition(h).x, this.tokenPosition(h).y)))];
    const curve = new Phaser.Curves.Spline(points);
    // When each step starts and ends, in ms from the start.
    const ends: number[] = [];
    let total = 0;
    for (const step of steps) ends.push((total += step.stepMs));
    const ramp = Math.min(0.5, (feel.walk.stepMs * feel.walk.rampSteps) / total);
    // Speed up, go on evenly, slow down: the share of the way gone at a share of the time.
    const gone = (t: number): number => {
      const v = 1 / (1 - ramp);
      if (t < ramp) return (v * t * t) / (2 * ramp);
      if (t > 1 - ramp) return 1 - (v * (1 - t) * (1 - t)) / (2 * ramp);
      return v * (t - ramp / 2);
    };
    const at = (share: number): void => {
      // The way is measured in time at each leg's own pace (a current is quicker), so it is found step by step.
      const time = Phaser.Math.Clamp(gone(share), 0, 1) * total;
      let index = ends.findIndex((end) => time <= end);
      if (index < 0) index = steps.length - 1;
      const step = steps[index]!;
      const within = Phaser.Math.Clamp((time - (ends[index]! - step.stepMs)) / step.stepMs, 0, 1);
      const travelled = index + within;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (step.onFoot && !reduced) {
        const pose = gaitPose(travelled, steps.length, feel.walk);
        const point = curve.getPoint(Phaser.Math.Clamp(pose.along / steps.length, 0, 1));
        this.gait = pose;
        this.token.setPosition(point.x, point.y - pose.rise * this.iconScale);
        this.token.setAngle(pose.angle).setScale(pose.scaleX * this.iconScale, pose.scaleY * this.iconScale);
        this.tokenShadow.setPosition(point.x, point.y - 1);
      } else {
        const point = curve.getPoint(travelled / steps.length);
        this.gait = STANDING;
        this.token.setPosition(point.x, point.y).setAngle(step.sway * Math.sin(Math.PI * travelled)).setScale(this.iconScale);
        this.tokenShadow.setPosition(point.x, point.y - 1);
      }
      for (const fall of footfallsBetween(lastTravelled, travelled, steps.length)) {
        if (steps[fall.step - 1]!.onFoot) this.leaveTracks(hexes[fall.step - 1]!, points[fall.step - 1]!, points[fall.step]!, fall.pair);
      }
      lastTravelled = travelled;
    };
    return { duration: total, at };
  }

  /**
   * A pair of feet came down on the hex at `to`, walking from `from`: the ground there keeps their prints (or rings on
   * water), turned the way she walks (hydraWalk.json tracks).
   */
  private leaveTracks(at: Hex, from: Phaser.Math.Vector2, to: Phaser.Math.Vector2, pair: 0 | 1): void {
    const tile = this.shown.tiles.get(hexKey(at));
    if (!tile) return;
    const kind = getContext(this).data.hydraWalk.tracks.byTerrain[tile.terrain];
    // Claws point away up the map, or toward the viewer when she walks down it (the art stays unrotated, crisp).
    const towardViewer = to.y > from.y + 1;
    // Feet are set out across the hydra as drawn (she faces the viewer).
    for (const foot of printOffsets(pair)) {
      // A pixel either way, so a long trail doesn't look stamped.
      const jitterX = Math.round(Math.random() * 2 - 1);
      const jitterY = Math.round(Math.random() - 0.5);
      this.tracks.add(hexKey(at), to.x + (foot.x + jitterX) * this.iconScale, to.y + (foot.y + jitterY) * this.iconScale, kind, this.iconScale, foot.x > 0, towardViewer);
    }
  }

  /** While the hydra walks, the camera moves only to keep it in the middle of the view (WALK.freeShare). */
  private keepInView(x: number, y: number): void {
    const cam = this.cameras.main;
    const freeX = (cam.width / cam.zoom) * WALK.freeShare * 0.5;
    const freeY = (cam.height / cam.zoom) * WALK.freeShare * 0.5;
    const dx = x - (cam.scrollX + cam.width / 2);
    const dy = y - (cam.scrollY + cam.height / 2);
    if (Math.abs(dx) > freeX) cam.scrollX += dx - Math.sign(dx) * freeX;
    if (Math.abs(dy) > freeY) cam.scrollY += dy - Math.sign(dy) * freeY;
  }

  /** The Order's people walk (the world turn), then the map shows the new state; a patrol that found the hydra fights her. */
  private animateOrder(events: RunEvent[]): void {
    const walking = this.order.animate(
      this.run.state,
      events,
      () => {
        this.animating = false;
        this.run.animating = false;
        if (this.showNextRaid()) return;
        this.refresh();
        this.run.settle();
      },
      () => this.drawLights(),
    );
    if (!walking) return;
    this.animating = true;
    this.run.animating = true;
    this.reach.hide();
    this.path.clear();
    this.journeyDots.clear();
    this.journeyTurns.setVisible(false);
  }

  /** She died here on the map: a slow violet fade, then her heiress (the Book of Lineages first). */
  private toGeneration(): void {
    this.leaving = true;
    this.animating = true;
    this.run.animating = true;
    this.time.delayedCall(1400, () => {
      this.cameras.main.fadeOut(1800, 30, 8, 40);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.run.animating = false;
        this.scene.stop(SceneKey.Hud);
        this.scene.stop(SceneKey.Dialogue);
        this.scene.start(SceneKey.Generation);
      });
    });
  }

  /** Up or down a Passage: the screen fades, and the scene starts again on the other map. */
  private changeLayer(): void {
    this.leaving = true;
    this.animating = true;
    this.run.animating = true;
    this.cameras.main.fadeOut(250, 5, 9, 10);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.run.animating = false;
      this.scene.stop(SceneKey.Hud);
      this.scene.restart();
    });
  }

  private startBattle(): void {
    this.cameras.main.flash(250, 158, 35, 35);
    this.time.delayedCall(250, () => {
      this.scene.stop(SceneKey.Hud);
      this.scene.start(SceneKey.Battle);
    });
  }

  private tokenPosition(h: Hex): { x: number; y: number } {
    const { x, y } = hexToPixel(LAYOUT, h);
    return { x, y: y + MAP_FEET_BELOW_HEX_CENTER };
  }

  private placeToken(h: Hex): void {
    const { x, y } = this.tokenPosition(h);
    this.token.setPosition(x, y).setDepth(this.tokenDepth(y));
    this.tokenShadow.setPosition(x, y - 1);
  }

  override update(_time: number, delta: number): void {
    if (this.zoomGoal) this.glideZoom(delta);
    this.scrollAtEdge(delta);
    const look = this.walls?.update(delta, this.token, () => this.drawLights());
    this.idle(delta, this.gait, look);
    this.tracks.update(delta);
    this.interest.update(delta);
    this.life?.update(delta);
    if (this.mist && this.onSurface) {
      this.mist.update(this.time.now);
      const { state } = this.run;
      this.mist.updateVeil({ x: this.token.x, y: this.token.y }, this.token.depth, hasMist(state, state.hydra.position), this.time.now, delta);
    }
    this.cullOffScreen(false);
  }

  /**
   * The camera skips everything standing on hexes well off the screen (a big map has tens of thousands of pictures).
   * This uses the camera filter, not visibility, so what the hydra knows still decides what is shown. `all` sets it
   * again on every picture (after a refresh, which may have made new ones).
   */
  private cullOffScreen(all: boolean): void {
    const camera = this.cameras.main;
    // Worked out from the scroll and zoom now (the camera's worldView is the last frame's, which lags a jump).
    const width = camera.width / camera.zoom;
    const height = camera.height / camera.zoom;
    const x = camera.scrollX + camera.width / 2 - width / 2;
    const y = camera.scrollY + camera.height / 2 - height / 2;
    const view = { x, y, width, height, right: x + width, bottom: y + height };
    const last = this.culledFor;
    const moved = Math.abs(view.x - last.x) >= CULL.step || Math.abs(view.y - last.y) >= CULL.step || view.width !== last.width || view.height !== last.height;
    if (!all && !moved) return;
    this.culledFor = { x: view.x, y: view.y, width: view.width, height: view.height };
    const left = view.x - CULL.side;
    const right = view.right + CULL.side;
    const top = view.y - CULL.above;
    const bottom = view.bottom + CULL.below;
    const known = this.known;
    for (const [key, hexView] of this.views) {
      const at = hexToPixel(LAYOUT, hexView.tile.hex);
      const off = at.x < left || at.x > right || at.y < top || at.y > bottom;
      if (!all && off === this.culled.has(key)) continue;
      if (off) this.culled.add(key);
      else this.culled.delete(key);
      const filter = off ? camera.id : 0;
      const inSight = !off && known.get(key) === 'visible';
      this.life?.showDetail(key, inSight ? hexView.object ?? hexView.clump : undefined);
      for (const image of hexView.props) {
        image.cameraFilter = filter;
        // A hex can hold several independent lights or flows, as well as a standing object.
        if (image !== hexView.clump) this.life?.showDetail(image, inSight ? image : undefined);
      }
      for (const image of hexView.shadows) image.cameraFilter = filter;
      for (const image of hexView.objectShadows) image.cameraFilter = filter;
      for (const image of hexView.objectExtras) image.cameraFilter = filter;
      for (const glow of hexView.propGlows) glow.image.cameraFilter = filter;
      for (const glow of hexView.objectGlows) glow.image.cameraFilter = filter;
      if (hexView.object) hexView.object.cameraFilter = filter;
      this.interest.cull(key, filter);
    }
  }

  // ------------------------------------------------------------ camera

  private setUpCamera(): void {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const tile of this.shown.tiles.values()) {
      const { x, y } = hexToPixel(LAYOUT, tile.hex);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const cam = this.cameras.main;
    cam.setBounds(minX - WORLD_MARGIN, minY - WORLD_MARGIN, maxX - minX + WORLD_MARGIN * 2, maxY - minY + WORLD_MARGIN * 2);
    cam.setRoundPixels(true);
    this.fitCameraZoom();
  }

  private fitCameraZoom(): void {
    const cam = this.cameras.main;
    const zoom = playerZoom ?? this.usualZoom();
    // The camera also zooms the 640×360 screen up to the canvas's resolution.
    cam.setZoom(zoom * viewScale(this));
    const { x, y } = hexToPixel(LAYOUT, this.run.state.hydra.position);
    cam.centerOn(x, y);
    this.coverScreen();
    this.growIcons();
  }

  /**
   * The map's zoom before the player changes it in this page: ?zoom=, else the zoom the player last set with the wheel
   * or fingers, else the view the player chose, else 2× on small screens.
   */
  private usualZoom(): number {
    const { params, data } = getContext(this);
    if (params.zoom !== null && params.zoom !== undefined) return params.zoom;
    const { mapZoom } = this.settings();
    if (mapZoom !== null) return Math.min(MAP_ZOOM.max, Math.max(MAP_ZOOM.min, mapZoom));
    const view = this.settings().mapView;
    if (view) return data.balance.map.view[view];
    return pageScale(this) < SMALL_SCREEN_ZOOM ? 2 : 1;
  }

  /** The player's settings (kept with the sound's, so one copy is saved). */
  private settings(): Settings {
    return soundBoard(this, getContext(this).data.sounds).settings;
  }

  /** The map's zoom now, without the screen's own scale (1 = the usual size on a computer). */
  private zoomNow(): number {
    return this.cameras.main.zoom / viewScale(this);
  }

  /**
   * The view now: the one just chosen, else Far when the map is zoomed out to about the Far view, else Near (the usual
   * size on a computer counts as Near, so its button offers to zoom out).
   */
  viewNow(): MapView {
    if (this.chosenView) return this.chosenView;
    const { far } = getContext(this).data.balance.map.view;
    return this.zoomNow() <= far * FAR_VIEW_LEEWAY ? 'far' : 'near';
  }

  /** Switches between the Near and Far views (the HUD's button, the menu, the Z key); the choice is remembered. */
  toggleView(): void {
    this.setView(this.viewNow() === 'near' ? 'far' : 'near');
  }

  setView(view: MapView): void {
    const settings = this.settings();
    settings.mapView = view;
    settings.mapZoom = null;
    saveSettings(settings);
    this.zoomGoal = null;
    this.chosenView = view;
    const target = getContext(this).data.balance.map.view[view];
    playerZoom = target;
    const cam = this.cameras.main;
    const { x, y } = hexToPixel(LAYOUT, this.run.state.hydra.position);
    cam.stopFollow();
    cam.pan(x, y, VIEW_SWITCH_MS, 'Sine.easeInOut', true);
    cam.zoomTo(target * viewScale(this), VIEW_SWITCH_MS, 'Sine.easeInOut', true, (_cam: Phaser.Cameras.Scene2D.Camera, progress: number) => {
      this.coverScreen();
      this.growIcons();
      if (progress >= 1) this.events.emit('zoomed');
    });
  }

  /** Things worth finding grow against the ground when the view is far (GAME_DESIGN.md §5.9). */
  private growIcons(): void {
    this.reach.zoom(this.zoomNow());
    // Thin the trail when zoomed in. Replan only when its visible weight changes.
    const weight = Math.round(6 / Math.sqrt(this.zoomNow())) / 6;
    if (weight !== this.pathWeight) {
      this.pathWeight = weight;
      this.path.clear();
      if (this.journey) this.drawJourney();
    }
    const scale = Math.min(ICON_GROWTH_MAX, Math.max(1, 1 / this.zoomNow()));
    if (Math.abs(scale - this.iconScale) < 0.01) return;
    this.iconScale = scale;
    for (const view of this.views.values()) this.growObject(view);
    if (!this.animating) this.token.setScale(scale);
    this.order?.setIconScale(scale);
    this.worms?.setIconScale(scale);
  }

  /** The object on a hex at the size the view wants (flat ones lie on the ground and keep theirs). */
  private growObject(view: HexView): void {
    const image = view.object;
    if (!image) return;
    const scale = mapObjectScale(image.texture.key, this.iconScale) * ((image.getData('scale') as number | undefined) ?? 1);
    image.setScale(scale);
    this.interest.follow(hexKey(view.tile.hex));
    for (const extra of view.objectExtras) {
      extra.setScale(mapObjectScale(extra.texture.key, this.iconScale));
      if (extra.getData('above')) extra.setPosition(image.x, image.y - image.displayHeight - 1);
    }
    for (const glow of view.objectGlows) glow.image.setPosition(image.x + glow.dx * scale, image.y - glow.height * scale);
  }

  /**
   * Two fingers zoom the map at once by `factor`, keeping the spot under (x, y) on the screen where it is. Any zoom
   * the player sets stays for the rest of the game, through battles and Passages, and is remembered.
   */
  private zoomBy(factor: number, x: number, y: number): void {
    this.zoomGoal = null;
    this.zoomAround(this.zoomNow() * factor, x, y);
  }

  /** The wheel or a key: the zoom glides to `factor` times where it was heading, around (x, y) on the screen. */
  private zoomSmoothly(factor: number, x: number, y: number): void {
    const from = this.zoomGoal?.zoom ?? this.zoomNow();
    this.zoomGoal = { zoom: Math.min(MAP_ZOOM.max, Math.max(MAP_ZOOM.min, from * factor)), x, y };
  }

  /** The keys + and −: zoom in or out a step, around the middle of the screen. */
  zoomStep(direction: 1 | -1): void {
    const { width, height } = this.cameras.main;
    this.zoomSmoothly(direction > 0 ? MAP_ZOOM.keyStep : 1 / MAP_ZOOM.keyStep, width / 2, height / 2);
  }

  /** One frame of a gliding zoom. */
  private glideZoom(delta: number): void {
    const goal = this.zoomGoal!;
    const now = this.zoomNow();
    let next = now + (goal.zoom - now) * (1 - Math.exp(-delta / MAP_ZOOM.easeMs));
    if (Math.abs(goal.zoom - next) < 0.002) {
      next = goal.zoom;
      this.zoomGoal = null;
    }
    this.zoomAround(next, goal.x, goal.y);
  }

  /** Sets the map's zoom (within bounds), keeping the spot under (x, y) on the screen where it is. */
  private zoomAround(zoom: number, x: number, y: number): void {
    const cam = this.cameras.main;
    const scale = viewScale(this);
    const now = cam.zoom / scale;
    const next = Math.min(MAP_ZOOM.max, Math.max(MAP_ZOOM.min, zoom));
    if (Math.abs(next - now) < 0.0005) return;
    const before = cam.getWorldPoint(x, y);
    cam.stopFollow();
    cam.setZoom(next * scale);
    cam.preRender();
    const after = cam.getWorldPoint(x, y);
    cam.scrollX += before.x - after.x;
    cam.scrollY += before.y - after.y;
    playerZoom = next;
    this.chosenView = null;
    this.coverScreen();
    this.growIcons();
    this.events.emit('zoomed');
    this.rememberZoom();
  }

  /**
   * The zoom set with the wheel, keys or fingers is saved once they stop (not on every notch), for the next visit. A
   * browser timer, not the scene's clock: that one runs slow when frames are slow.
   */
  private rememberZoom(): void {
    if (this.zoomSave !== null) window.clearTimeout(this.zoomSave);
    const settings = this.settings();
    this.zoomSave = window.setTimeout(() => {
      this.zoomSave = null;
      settings.mapZoom = playerZoom;
      saveSettings(settings);
    }, ZOOM_SAVE_DELAY_MS);
  }

  /** Anchor the input zone and any discovery to the screen through zoom and resize. */
  private coverScreen(): void {
    if (!this.inputZone) return;
    const corner = pinnedToScreen(this, 0, 0);
    this.inputZone.setPosition(corner.x, corner.y).setSize(SCREEN.width * corner.scale, SCREEN.height * corner.scale);
    this.card?.layer.setPosition(corner.x, corner.y).setScale(corner.scale);
  }

  private panTo(h: Hex, force = false): void {
    const { x, y } = hexToPixel(LAYOUT, h);
    this.cameras.main.pan(x, y, 300, 'Sine.easeOut', force);
  }

  /** Moves the view to a hex (used by the minimap). */
  lookAt(h: Hex): void {
    this.panTo(h);
  }

  // ------------------------------------------------------------ input

  /** Can a tap on this hex open something: a closed threshold the hydra knows, the castle, or the place it stands on? */
  private inspectable(h: Hex): boolean {
    const { hydra } = this.run.state;
    const key = hexKey(h);
    const object = this.shown.tiles.get(key)?.object;
    if (!this.known.has(key)) return false;
    return (
      (object?.kind === 'threshold' && object.state === 'closed') ||
      object?.kind === 'castle' ||
      ((object?.kind === 'place' || object?.kind === 'lair' || object?.kind === 'passage' || object?.kind === 'stairs') && hexEquals(h, hydra.position))
    );
  }

  private setUpInput(): void {
    // A full-screen zone catches presses on the map. HUD buttons sit in a scene above,
    // so pressing a button never reaches this zone.
    const zone = this.add.zone(0, 0, SCREEN.width, SCREEN.height).setOrigin(0, 0).setScrollFactor(0).setInteractive();
    this.inputZone = zone;
    this.coverScreen();

    onKeyDown(this, (event) => {
      if (this.showingVista && !event.repeat && [' ', 'Enter', 'Escape'].includes(event.key)) this.endBiomeName?.();
    });
    // The right button looks closer at a hex (the Codex), so the browser's own menu stays shut.
    this.input.mouse?.disableContextMenu();
    zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) {
        this.press = null;
        if (!this.showingVista && !this.storyWaits()) this.lookCloser(pointer);
        return;
      }
      // A second finger coming down starts a pinch, never a tap.
      const twoFingers = Boolean(this.input.pointer1?.isDown && this.input.pointer2?.isDown);
      const press = { x: pointer.x, y: pointer.y, dragging: twoFingers };
      this.press = press;
      // A finger held still looks closer instead of tapping.
      if (pointer.wasTouch) {
        this.time.delayedCall(LOOK_CLOSER_MS, () => {
          if (this.press !== press || press.dragging || !pointer.isDown || this.showingVista || this.storyWaits()) return;
          this.press = null;
          this.lookCloser(pointer);
        });
      }
    });

    // Two fingers pinch the map in and out; the mouse wheel does the same.
    if (this.input.manager.pointersTotal < 3) this.input.addPointer(1);
    this.pinch = null;
    this.input.on('wheel', (pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      if (dy === 0 || this.showingVista) return;
      // A wheel that counts in lines (some mice, Firefox) turns as far as about 33 px a line.
      const lines = (pointer.event as WheelEvent | undefined)?.deltaMode === 1;
      const pixels = Phaser.Math.Clamp(lines ? dy * MAP_ZOOM.pixelsPerWheelLine : dy, -MAP_ZOOM.maxWheelPixels, MAP_ZOOM.maxWheelPixels);
      this.zoomSmoothly(Math.exp(-pixels * MAP_ZOOM.perWheelPixel), pointer.x, pointer.y);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.showingVista) return;
      const [one, two] = [this.input.pointer1, this.input.pointer2];
      if (one?.isDown && two?.isDown) {
        const apart = Phaser.Math.Distance.Between(one.x, one.y, two.x, two.y);
        if (this.pinch !== null && this.pinch > 0) this.zoomBy(apart / this.pinch, (one.x + two.x) / 2, (one.y + two.y) / 2);
        this.pinch = apart;
        // A pinch is never a tap, and the map doesn't pan under it.
        if (this.press) this.press.dragging = true;
        return;
      }
      this.pinch = null;
      // A mouse moving over the map (no button held) shows the way to the hex under it.
      if (!pointer.isDown && !pointer.wasTouch) this.showPath(pointer);
      if (!this.press || !pointer.isDown) return;
      if (!this.press.dragging && Phaser.Math.Distance.Between(this.press.x, this.press.y, pointer.x, pointer.y) > DRAG_THRESHOLD * viewScale(this)) {
        this.press.dragging = true;
      }
      if (this.press.dragging) {
        const cam = this.cameras.main;
        cam.stopFollow();
        cam.scrollX -= (pointer.x - pointer.prevPosition.x) / cam.zoom;
        cam.scrollY -= (pointer.y - pointer.prevPosition.y) / cam.zoom;
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const press = this.press;
      this.press = null;
      if (!press || press.dragging || this.animating || this.run.talking || this.leaving) return;
      // A tap on a vista dismisses it without also acting on the map beneath.
      if (this.storyWaits()) {
        this.endBiomeName?.();
        return;
      }
      const reachable = this.run.reachable();
      const target = this.pointedHex(pointer, reachable);
      if (target && !reachable.has(hexKey(target))) {
        this.run.inspect(target);
        return;
      }
      // A tap on a hex in reach goes there at once. A mouse plans first, as in Heroes: the first click shows the way,
      // a second click on the same hex sets off. A tap or a click further away plans a journey of several turns.
      if (target && pointer.wasTouch) {
        this.setJourney(null);
        this.run.moveTo(target);
        return;
      }
      const aimed = target ?? this.knownGround(pointer);
      if (!aimed) return;
      if (this.journey && hexEquals(aimed, this.journey)) this.travel(this.journey);
      else this.planJourney(aimed);
    });
    this.input.on(Phaser.Input.Events.GAME_OUT, () => {
      this.pointerInside = false;
      this.path.clear();
    });
    this.input.on(Phaser.Input.Events.GAME_OVER, () => (this.pointerInside = true));
  }

  /** Testing only (the test panel's Map page): every hex of the map drawn in its biome's colour, known or not. */
  private biomeOverlay: { graphics: Phaser.GameObjects.Graphics; map: object } | null = null;

  private syncBiomeOverlay(): void {
    const on = this.run.testSettings.showBiomes;
    const map = this.shown;
    if (this.biomeOverlay && (!on || this.biomeOverlay.map !== map)) {
      this.biomeOverlay.graphics.destroy();
      this.biomeOverlay = null;
    }
    if (!on || this.biomeOverlay) return;
    const data = getContext(this).data;
    const graphics = this.add.graphics().setDepth(DEPTH.hint + 1);
    for (const tile of map.tiles.values()) {
      if (tile.region === 'outside') continue;
      const outline = hexOutlines([tile.hex], LAYOUT)[0];
      if (!outline) continue;
      graphics.fillStyle(color(biomeTestColor(data, tile.biome)), tile.terrain === 'rock' ? 0.25 : 0.5).fillPoints(outline.map((p) => new Phaser.Math.Vector2(p.x, p.y)), true);
    }
    this.biomeOverlay = { graphics, map };
  }

  /**
   * Testing only (the test panel's notes, TestPanel.ts): what lies under a part of the screen, given in canvas pixels:
   * the hex at its middle with its biome, ground and object, and the pictures drawn there (manifest keys).
   */
  describeForTest(x: number, y: number, width: number, height: number): TestSpot {
    const cam = this.cameras.main;
    const a = cam.getWorldPoint(x, y);
    const b = cam.getWorldPoint(x + width, y + height);
    const area = new Phaser.Geom.Rectangle(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    const middle = pixelToHex(LAYOUT, area.centerX, area.centerY);
    const key = hexKey(middle);
    const tile = this.shown.tiles.get(key);
    // Only pictures from the manifest (art that can be swapped), with the frame of a sheet; not the drawn-in-code light and ground.
    const manifest = getContext(this).data.manifest.images;
    const pictures = new Set<string>();
    for (const child of this.children.list) {
      if (!(child instanceof Phaser.GameObjects.Image) || !child.visible || child.alpha === 0) continue;
      const textureKey = child.texture.key;
      if (!(textureKey in manifest) || !Phaser.Geom.Intersects.RectangleToRectangle(area, child.getBounds())) continue;
      const frame = child.frame.name;
      pictures.add(frame === '__BASE' ? textureKey : `${textureKey}#${frame}`);
    }
    return {
      hex: { q: middle.q, r: middle.r },
      known: this.known.get(key) ?? 'unknown',
      biome: tile?.biome ?? null,
      terrain: tile?.terrain ?? null,
      object: tile?.object ? (JSON.parse(JSON.stringify(tile.object)) as Record<string, unknown>) : null,
      objectPicture: this.views.get(key)?.object?.texture.key ?? null,
      pictures: [...pictures].sort(),
    };
  }

  /**
   * A closer look at what stands on the hex under the pointer (the Codex, GAME_DESIGN.md §12): the HUD hears which
   * things it holds (sim/codex.ts subjectKeys), shows its card and notes the look. Only hexes the hydra knows; an
   * object counts while it is drawn there. A tall object stands on the hex just in front, as in pointedHex.
   */
  private lookCloser(pointer: Phaser.Input.Pointer): void {
    const map = this.shown;
    const visibility = this.known;
    const { state } = this.run;
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tapped = pixelToHex(LAYOUT, world.x, world.y);
    const keysOf = (h: Hex): string[] | null => {
      const key = hexKey(h);
      const tile = map.tiles.get(key);
      if (!tile || !visibility.has(key)) return null;
      const view = this.views.get(key);
      const drawn = Boolean(view?.object?.visible) || (tile.object?.kind === 'encounter' && visibility.get(key) === 'visible');
      const eventId = tile.object?.kind === 'event' ? tile.object.eventId : null;
      const figure = eventId ? this.run.rules.story.events.find((e) => e.id === eventId)?.mapFigure : null;
      const shownTile = drawn ? tile : { ...tile, object: null };
      return subjectKeys(shownTile, {
        hydra: this.layer === state.hydra.layer && hexEquals(h, state.hydra.position),
        cinderkin: this.layer === 'deep' && visibility.get(key) === 'visible' && Boolean(wormAt(state, h)),
        figure: figure ?? null,
      });
    };
    const candidates = [tapped, hex(tapped.q, tapped.r + 1), hex(tapped.q - 1, tapped.r + 1)];
    const rich = candidates.map(keysOf).find((keys) => keys && keys.length > 1);
    const keys = rich ?? keysOf(tapped);
    if (keys) this.events.emit('lookCloser', keys);
  }

  /** The travel plan changes; the HUD hears it (its Go on button). */
  private setJourney(target: Hex | null): void {
    const was = this.journey;
    this.journey = target;
    if (was !== target) this.events.emit('journey');
  }

  /** For the HUD's Go on button: is a way marked, and can she take a step along it this turn? */
  journeyNow(): 'none' | 'today' | 'later' {
    if (!this.journey) return 'none';
    const journey = this.run.plan(this.journey);
    if (!journey) return 'none';
    return journey.turns[0] === 0 ? 'today' : 'later';
  }

  /** The HUD's Go on button: as far along the marked way as this turn allows. */
  goOn(): void {
    if (this.journey && !this.animating && !this.run.talking && !this.leaving) this.travel(this.journey);
  }

  /** The HUD's Lair button: marks the way to a hex (as a first click would), and shows it. */
  markJourney(target: Hex): void {
    if (this.animating || this.run.talking || this.leaving) return;
    this.planJourney(target);
  }

  /** Plans a journey to a hex and shows it, or says there is no way there. */
  private planJourney(target: Hex): void {
    if (!this.run.plan(target)) {
      this.run.notice('noWayThere');
      return;
    }
    this.setJourney(target);
    this.path.clear();
    this.drawJourney();
  }

  /** Goes as far along the planned journey as this turn allows; the rest waits for the next turns. */
  private travel(target: Hex): void {
    const journey = this.run.plan(target);
    const today = journey ? journey.turns.filter((t) => t === 0).length : 0;
    if (!journey || today === 0) {
      if (!journey) this.setJourney(null);
      this.run.notice(journey ? 'journeyWaits' : 'noWayThere');
      this.drawJourney();
      return;
    }
    this.run.moveTo(journey.path[today - 1]!);
  }

  /** A known hex the hydra could walk on, under the pointer or just in front (as in pointedHex), for a journey. */
  private knownGround(pointer: Phaser.Input.Pointer): Hex | undefined {
    const { hydra } = this.run.state;
    const map = this.shown;
    const visibility = this.known;
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tapped = pixelToHex(LAYOUT, world.x, world.y);
    return [tapped, hex(tapped.q, tapped.r + 1), hex(tapped.q - 1, tapped.r + 1)].find((h) => {
      const tile = map.tiles.get(hexKey(h));
      return tile && visibility.has(hexKey(h)) && this.run.rules.terrain[tile.terrain].moveCost !== null && !hexEquals(h, hydra.position);
    });
  }

  /** The hex a press at the pointer is meant for: one the hydra can go to or open, under the pointer or just in front. */
  private pointedHex(pointer: Phaser.Input.Pointer, reachable: ReadonlyMap<string, unknown>): Hex | undefined {
    // Converted with this scene's camera: pointer.worldX may come from another scene's camera.
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tapped = pixelToHex(LAYOUT, world.x, world.y);
    // Things stand up from their hex, so a tap on their upper part lands on the hex behind: try the hexes in front too.
    return [tapped, hex(tapped.q, tapped.r + 1), hex(tapped.q - 1, tapped.r + 1)].find((h) => reachable.has(hexKey(h)) || this.inspectable(h));
  }

  // ------------------------------------------------------------ test hooks

  /** Where the hydra is on the 640×360 screen (the tutorial's guide points at her). */
  hydraOnScreen(): { x: number; y: number } {
    return this.onScreen(this.run.state.hydra.position);
  }

  /** Where a hex is on the 640×360 screen (the world-event card keeps clear of where the event happens). */
  hexOnScreen(h: Hex): { x: number; y: number } {
    return this.onScreen(h);
  }

  /** Where a hex is on the 640×360 screen (for tests, which tap in screen units). */
  private onScreen(h: Hex): { x: number; y: number } {
    const cam = this.cameras.main;
    const { x, y } = hexToPixel(LAYOUT, h);
    const k = viewScale(this);
    return { x: ((x - cam.worldView.x) * cam.zoom) / k, y: ((y - cam.worldView.y) * cam.zoom) / k };
  }

  private exposeTestHooks(): void {
    exposeReachable(() => {
      const map = this.shown;
      const visibility = this.known;
      return [...this.run.reachable().entries()].map(([key, { cost }]) => {
        const tile = map.tiles.get(key)!;
        const around = [tile.hex, ...hexNeighbors(tile.hex)].flatMap((h) => [h, ...hexNeighbors(h)]);
        // Only ground she could walk on counts: rock deep in a wall is never seen, and would draw a bot to it for ever.
        const unexploredNear = new Set(
          around.map(hexKey).filter((k) => {
            const near = map.tiles.get(k);
            return near !== undefined && !visibility.has(k) && this.run.rules.terrain[near.terrain].moveCost !== null;
          }),
        ).size;
        const object = tile.object;
        return {
          ...this.onScreen(tile.hex),
          cost,
          encounter: object?.kind === 'encounter',
          object: object?.kind ?? null,
          id: object?.kind === 'place' ? object.placeId : object?.kind === 'threshold' ? object.thresholdId : object?.kind === 'curio' ? object.curioId : null,
          unexploredNear,
        };
      });
    });
    exposeInspectable(() => {
      const { hydra } = this.run.state;
      return [...this.shown.tiles.values()]
        .filter((t) => this.inspectable(t.hex))
        .map((t) => ({
          ...this.onScreen(t.hex),
          object: t.object!.kind,
          id: t.object?.kind === 'place' ? t.object.placeId : t.object?.kind === 'threshold' ? t.object.thresholdId : '',
          distance: hexDistance(t.hex, hydra.position),
        }));
    });
    exposeRaidShow(() => this.showNextRaid());
    exposeMapBusy(() => this.animating || this.run.animating || this.cameras.main.panEffect.isRunning || this.storyWaits());
    exposeMapMist(() => this.mist?.count() ?? { hexes: 0, wisps: 0, marsh: 0 });
    exposeMapLoad(() => {
      const list = this.children.list;
      const camera = this.cameras.main;
      return {
        objects: list.length,
        shown: list.filter((o) => o.willRender(camera)).length,
        offScreen: list.filter((o) => o.cameraFilter !== 0).length,
      };
    });
    exposeRunSummary(() => {
      const { turn, resources, alert, pendingBattle, pendingShrine, pendingPlace, pendingEvent, visibility, hydra, echoes, draughtsFelt, story, generation, surface } = this.run.state;
      return {
        hydraName: hydra.name,
        generation,
        mutations: [...hydra.mutations],
        turn,
        muck: resources.muck,
        moisture: resources.moisture,
        bones: resources.bones,
        alert,
        inBattle: pendingBattle !== null,
        atShrine: pendingShrine !== null,
        atPlace: pendingPlace !== null,
        atEvent: pendingEvent !== null,
        talking: this.run.talking,
        flags: [...story.flags],
        storySeen: [...story.seen],
        blessings: hydra.blessings.length,
        explored: visibility.size,
        conditions: hydra.conditions.map((c) => c.id),
        echoes: echoes.length,
        draughts: draughtsFelt.length,
        act: this.run.state.order.act,
        stages: [...this.run.state.order.stagesReached],
        orderUnits: this.run.state.order.units.map((u) => u.kind),
        eggs: this.run.state.lair.eggs.length,
        defenders: this.run.state.lair.defenders,
        scouts: this.run.state.lair.scouts.length,
        heads: hydra.heads.map((h) => ({ classId: h.classId, level: h.level, xp: h.xp ?? 0 })),
        layer: hydra.layer,
        exposed: surface.exposed,
        surfaceExplored: surface.visibility.size,
        shrinesPutOut: surface.shrinesPutOut,
      };
    });
  }
}

/** The lanes' code-drawn pictures (in HD pixels, two to a screen unit): a streak of foam, and worn slabs. */
function makeLaneTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(CURRENT_TEXTURE)) {
    const texture = scene.textures.createCanvas(CURRENT_TEXTURE, 16, 4)!;
    const c = texture.context;
    // Brightest at the head (the right, the way it flows), trailing off behind.
    for (let x = 0; x < 16; x++) {
      c.fillStyle = `rgba(200,236,236,${((x + 1) / 16) * 0.9})`;
      c.fillRect(x, x > 10 ? 1 : 2, 1, x > 10 ? 2 : 1);
    }
    texture.refresh();
    useDensity(texture, HD_DENSITY);
  }
  if (!scene.textures.exists(CORRIDOR_TEXTURE)) {
    const texture = scene.textures.createCanvas(CORRIDOR_TEXTURE, 40, 24)!;
    const c = texture.context;
    const slabs: Array<[number, number, number, number]> = [[2, 4, 12, 7], [16, 2, 10, 8], [28, 6, 10, 7], [6, 13, 11, 8], [19, 12, 13, 7]];
    for (const [x, y, w, h] of slabs) {
      c.fillStyle = 'rgba(176,168,150,0.55)';
      c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(40,36,30,0.6)';
      c.fillRect(x, y + h - 1, w, 1);
      c.fillRect(x + w - 1, y, 1, h);
    }
    texture.refresh();
    useDensity(texture, HD_DENSITY);
  }
}

/**
 * `base` (0xrrggbb) multiplied by a tint leaning `share` of the way from white to `ground` (a "#rrggbb" colour) made as
 * bright as it can be: its hue, not its darkness.
 */
export function gradeTint(base: number, ground: string, share: number): number {
  const g = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16));
  const top = Math.max(1, ...g);
  const lean = g.map((c) => 255 * (1 - share) + ((c * 255) / top) * share);
  const b = [(base >> 16) & 255, (base >> 8) & 255, base & 255];
  const [r, gr, bl] = b.map((c, i) => Math.round((c * lean[i]!) / 255));
  return (r! << 16) | (gr! << 8) | bl!;
}
