// The talent trees on screen (GAME_DESIGN.md §12.1): two pages, The Flesh and The Song, each in its own look.
// - The Flesh: living meat with veins; three branches grow up from the bottom, each tier two blobs of flesh. A form she
//   has swells and glows, the sister of a form she has is scarred shut, one she can take now pulses.
// - The Song: a glowing coiled spiral on deep violet, four rings for four depths, three strands of verses, and three
//   sickly green verses of Dissonance off the spiral.
// A press on a node shows it on the right, with what it does and the button to evolve or learn it.
// The backgrounds are Astra's art (ui_talents_flesh: a three-necked hydra, one neck per branch; ui_talents_song: the
// Serpent's coiled body, one coil per depth, green signs of the song where Dissonance sits). The node positions below
// are fitted to those pictures. Without the art the backgrounds and nodes are painted in code (docs/ART_PROMPTS_UI.md).

import * as Phaser from 'phaser';
import type { GameData } from '../data';
import type { RunController } from '../scenes/RunController';
import { SCREEN } from '../scaling';
import { canEvolve, canLearnVerse, talentsOf } from '../sim/turn';
import { FONT } from './fonts';
import { hasArt, plate } from './metalwork';
import { fillText, mutationEffects, mutationName, mutationWords } from './mutationText';
import { playCue } from '../audio/SoundBoard';

export type TalentPage = 'flesh' | 'song';

const PANEL = { left: 16, top: 22, width: 608, height: 326 } as const;
/** The tree on the left, what is chosen on the right. */
const TREE_WIDTH = 392;
const SIDE = { left: PANEL.left + TREE_WIDTH + 12, width: PANEL.width - TREE_WIDTH - 24 } as const;
/** The Flesh: one column per neck of the hydra in the picture (x from the panel's left), tiers from the bottom up. */
const FLESH = { columns: [72, 172, 280], tiers: [258, 194, 130], blobGap: 25, blob: 15, nameY: 28, tierLabelX: 350 } as const;
/**
 * The Song: the spiral's middle, and for each strand the distance from it to the coil each verse sits on (the coils
 * of the painted serpent widen as they turn, so each strand has its own). Dissonance sits on the three green signs.
 */
const SONG = {
  cx: PANEL.left + 200,
  cy: PANEL.top + 181,
  node: 8,
  rings: [30, 58, 86, 114],
  strands: {
    stillness: { angle: -90, radii: [26, 55, 85, 114], label: { x: 200, y: 45 } },
    hearing: { angle: 30, radii: [36, 65, 95, 124], label: { x: 354, y: 258 } },
    voice: { angle: 150, radii: [47, 77, 107, 136], label: { x: 40, y: 188 } },
  } as Readonly<Record<string, { angle: number; radii: readonly number[]; label: { x: number; y: number } }>>,
  dissonance: [{ x: 307, y: 98 }, { x: 192, y: 292 }, { x: 73, y: 100 }],
} as const;
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
/** Words over painted art get a dark edge so they stay readable. */
const EDGE = { flesh: { stroke: '#12050a', strokeThickness: 3 }, song: { stroke: '#07050e', strokeThickness: 3 } } as const;
const COLORS = {
  flesh: { owned: 0xd0566b, open: 0x9a3346, accentHex: 0xff8a9c, closed: 0x3a1a20, line: 0x6b2633, text: '#f6d2d8', dim: '#a07880', accent: '#ff8a9c' },
  song: { accentHex: 0xc9b8ff, known: 0xd9ccff, open: 0x8a76c8, closed: 0x2c2442, text: '#e3dbff', dim: '#8f86b0', accent: '#c9b8ff' },
  strands: { stillness: 0xb9a6e8, hearing: 0x9cc6ef, voice: 0xe2a6d8 } as Readonly<Record<string, number>>,
  dissonance: 0x7fd6a8,
} as const;

/**
 * owned: hers. ready: she can take it right now (pulses). later: open to her, but she needs more Bones or Resonance,
 * the lair, or a meditation deeper down. closed: shut for this life, or the one below it comes first.
 */
type NodeState = 'owned' | 'ready' | 'later' | 'closed';
/** The tree area of the art, dimmed a little so nodes and words stand out of the painting. */
/** right: where each picture's reading slab begins. */
const TREE_SHADE = { left: 10, top: 22, right: { flesh: 398, song: 378 }, bottom: 316, alpha: 0.38 } as const;

export class TalentScreen {
  private readonly layer: Phaser.GameObjects.Container;
  private parts: Phaser.GameObjects.GameObject[] = [];
  private page: TalentPage = 'flesh';
  private selected: string | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly data: GameData,
    private readonly run: RunController,
    depth: number,
  ) {
    this.layer = scene.add.container(0, 0).setDepth(depth).setVisible(false);
  }

  get visible(): boolean {
    return this.layer.visible;
  }

  open(page: TalentPage = this.page): void {
    this.page = page;
    this.selected = null;
    this.layer.setVisible(true);
    playCue(this.scene, 'ui', 'menuOpen');
    this.draw();
  }

  close(): void {
    if (!this.layer.visible) return;
    this.clear();
    this.layer.setVisible(false);
    playCue(this.scene, 'ui', 'menuClose');
  }

  /** Draws it again with the run as it is now (after a verse is learned, or the run changed under it). */
  refresh(): void {
    if (this.layer.visible) this.draw();
  }

  private clear(): void {
    for (const part of this.parts) part.destroy();
    this.parts = [];
  }

  private add<T extends Phaser.GameObjects.GameObject>(part: T): T {
    this.parts.push(part);
    this.layer.add(part);
    return part;
  }

  private draw(): void {
    this.clear();
    const { scene } = this;
    const words = this.data.talents.texts;
    // A dim layer that takes every press; a press on it closes the screen.
    this.add(scene.add.rectangle(0, 0, SCREEN.width, SCREEN.height, 0x020405, 0.78).setOrigin(0).setInteractive()).on('pointerup', () => this.close());
    const bg = this.page === 'flesh' ? fleshBackground(scene) : songBackground(scene);
    this.add(bg.setPosition(PANEL.left + PANEL.width / 2, PANEL.top + PANEL.height / 2).setInteractive());
    if (hasArt(scene, this.page === 'flesh' ? 'ui_talents_flesh' : 'ui_talents_song')) {
      const shade = TREE_SHADE;
      this.add(scene.add.rectangle(PANEL.left + shade.left, PANEL.top + shade.top, shade.right[this.page] - shade.left, shade.bottom - shade.top, 0x000000, shade.alpha).setOrigin(0));
    }

    // The two pages as tabs at the top, and Close.
    const tab = (x: number, page: TalentPage, label: string) => {
      const on = this.page === page;
      const color = page === 'flesh' ? COLORS.flesh.accent : COLORS.song.accent;
      const text = this.add(scene.add.text(x, PANEL.top + 8, label.toUpperCase(), { fontFamily: FONT.title, fontSize: on ? '16px' : '12px', color: on ? color : '#8a8070' }));
      text.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (this.page === page) return;
        playCue(scene, 'ui', 'button');
        this.page = page;
        this.selected = null;
        this.draw();
      });
      return text;
    };
    const first = tab(PANEL.left + 14, 'flesh', words['fleshTitle']!);
    tab(first.x + first.width + 18, 'song', words['songTitle']!);
    const close = this.add(scene.add.text(PANEL.left + PANEL.width - 12, PANEL.top + 9, `${words['close']} \u2715`, { fontFamily: FONT.text, fontSize: '10px', color: '#d8cfb4' }).setOrigin(1, 0));
    close.setInteractive({ useHandCursor: true }).on('pointerup', () => this.close());

    if (this.page === 'flesh') this.drawFlesh();
    else this.drawSong();
  }

  // ---------------------------------------------------------------- The Flesh

  private formState(formId: string): NodeState {
    const check = canEvolve(this.run.state, this.run.rules, formId);
    if (!check.can && check.why === 'owned') return 'owned';
    if (!check.can && (check.why === 'shut' || check.why === 'needsLower')) return 'closed';
    return check.can ? 'ready' : 'later';
  }

  private drawFlesh(): void {
    const { scene, data, run } = this;
    const words = data.talents.texts;
    const art = hasArt(scene, 'ui_talents_flesh');
    const g = this.add(scene.add.graphics());
    this.add(scene.add.text(PANEL.left + TREE_WIDTH, PANEL.top + FLESH.nameY, fillText(words['bones']!, { n: run.state.resources.bones }), { fontFamily: FONT.text, fontSize: '10px', color: COLORS.flesh.text, ...EDGE.flesh }).setOrigin(1, 0));

    // Each tier's price at the right of the tree, level with its forms.
    data.talents.flesh.tierCosts.forEach((cost, t) => {
      const y = PANEL.top + (FLESH.tiers[t] ?? 0);
      if (FLESH.tiers[t] === undefined) return;
      this.tag(PANEL.left + FLESH.tierLabelX, y - 6, fillText(words['tierLabel']!, { n: ROMAN[t] ?? t + 1 }), { fontFamily: FONT.title, fontSize: '10px', color: COLORS.flesh.accent, ...EDGE.flesh }, 0.5, 0.5, false);
      this.tag(PANEL.left + FLESH.tierLabelX, y + 6, fillText(words['tierCost']!, { cost }), { fontFamily: FONT.text, fontSize: '8px', color: COLORS.flesh.text, ...EDGE.flesh }, 0.5, 0.5, false);
    });
    data.talents.flesh.branches.forEach((branch, b) => {
      const cx = PANEL.left + (FLESH.columns[b] ?? FLESH.columns[0] + b * 104);
      this.add(scene.add.text(cx, PANEL.top + FLESH.nameY, branch.name.toUpperCase(), { fontFamily: FONT.title, fontSize: '13px', color: COLORS.flesh.accent, ...EDGE.flesh }).setOrigin(0.5, 0));
      this.add(scene.add.text(cx, PANEL.top + FLESH.nameY + 15, branch.about, { fontFamily: FONT.story, fontSize: '8px', fontStyle: 'italic', color: COLORS.flesh.dim, ...EDGE.flesh }).setOrigin(0.5, 0));
      let from = { x: cx, y: PANEL.top + PANEL.height - 10 };
      branch.tiers.forEach((pair, t) => {
        const y = PANEL.top + (FLESH.tiers[t] ?? FLESH.tiers[FLESH.tiers.length - 1]! - 64 * (t - FLESH.tiers.length + 1));
        const trunk = { x: cx, y: y + 22 };
        // Painted, the hydra's neck is the trunk; drawn in code, a sinew from the tier below.
        if (!art) sinew(g, from, trunk, 3.2, COLORS.flesh.line);
        pair.forEach((formId, side) => {
          const x = cx + (side === 0 ? -FLESH.blobGap : FLESH.blobGap);
          const state = this.formState(formId);
          const stem = art ? { x: cx + (side === 0 ? -7 : 7), y: y + 10 } : trunk;
          sinew(g, stem, { x, y: y + 4 }, state === 'owned' ? 2.4 : 1.4, state === 'owned' ? COLORS.flesh.owned : COLORS.flesh.line);
          this.fleshBlob(formId, x, y, state);
        });
        from = trunk;
      });
    });
    this.drawSide();
  }

  private fleshBlob(formId: string, x: number, y: number, state: NodeState): void {
    const { scene } = this;
    const r = FLESH.blob;
    if (state === 'owned' || state === 'ready') {
      const glow = this.add(scene.add.ellipse(x, y, r * 3, r * 2.6, state === 'owned' ? 0xffc070 : COLORS.flesh.accentHex, state === 'owned' ? 0.3 : 0.2));
      if (state === 'ready') scene.tweens.add({ targets: glow, alpha: 0.5, scale: 1.18, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    let blob: Phaser.GameObjects.Image | Phaser.GameObjects.Ellipse;
    if (hasArt(scene, 'ui_talent_node_flesh')) {
      // Astra's cocoon: full colour once grown, a shade darker while it can be taken, grey and dark when shut.
      blob = this.add(scene.add.image(x, y, 'ui_talent_node_flesh').setDisplaySize(30, 26));
      if (state === 'later') blob.setTint(0x9a8484);
      if (state === 'closed') blob.setTint(0x403236).setAlpha(0.75);
    } else {
      const fill = state === 'owned' ? COLORS.flesh.owned : state === 'closed' ? COLORS.flesh.closed : 0x3a121c;
      blob = this.add(scene.add.ellipse(x, y, r * 2, r * 1.75, fill).setStrokeStyle(state === 'ready' ? 1.6 : 1.2, state === 'owned' ? 0xffe0a0 : state === 'closed' ? 0x5a2430 : 0xff8a9c));
      if (state === 'owned') this.add(scene.add.ellipse(x - r * 0.35, y - r * 0.35, r * 0.7, r * 0.42, 0xffffff, 0.35));
    }
    // A scar across a shut form; a gold ring round a grown one.
    if (state === 'closed') this.add(scene.add.rectangle(x, y, r * 1.8, 1.4, 0x1a0a0e).setAngle(-28));
    if (state === 'owned') this.add(scene.add.ellipse(x, y, r * 2.3, r * 2.05).setStrokeStyle(1, 0xffe0a0, 0.9));
    if (this.selected === formId) this.add(scene.add.ellipse(x, y, r * 2.6, r * 2.3).setStrokeStyle(1.4, 0xfff0c0));
    this.tag(x, y + r + 2, mutationName(this.data, formId), { fontFamily: FONT.text, fontSize: '8px', color: nameColor(state, COLORS.flesh), align: 'center', wordWrap: { width: 48 }, ...EDGE.flesh }, 0.5, 0, state === 'owned' || state === 'ready');
    blob.setInteractive({ useHandCursor: true }).on('pointerup', () => this.select(formId));
  }

  private verseState(verseId: string): NodeState {
    const check = canLearnVerse(this.run.state, this.run.rules, verseId);
    if (!check.can && check.why === 'known') return 'owned';
    if (!check.can && check.why === 'needsLower') return 'closed';
    return check.can ? 'ready' : 'later';
  }

  private drawSong(): void {
    const { scene, data, run } = this;
    const words = data.talents.texts;
    const song = talentsOf(run.state);
    const art = hasArt(scene, 'ui_talents_song');
    this.add(scene.add.text(PANEL.left + 14, PANEL.top + 30, fillText(words['resonance']!, { n: song.resonance }), { fontFamily: FONT.text, fontSize: '10px', color: COLORS.song.text, ...EDGE.song }));
    if (song.fraying > 0) this.add(scene.add.text(PANEL.left + 14, PANEL.top + 43, fillText(words['fraying']!, { n: song.fraying }), { fontFamily: FONT.text, fontSize: '10px', color: '#9fe6c0', ...EDGE.song }));
    const g = this.add(scene.add.graphics());
    const point = (angle: number, r: number) => ({ x: SONG.cx + r * Math.cos((angle * Math.PI) / 180), y: SONG.cy + r * Math.sin((angle * Math.PI) / 180) });
    const strandOf = (id: string, i: number) => SONG.strands[id] ?? { angle: -90 + i * 120, radii: SONG.rings, label: null };
    // Painted, the serpent's coils are the depth rings; drawn in code, plain circles.
    if (!art) {
      SONG.rings.forEach((r, i) => {
        const reached = song.resonantDepth > i;
        g.lineStyle(1, reached ? 0x8a76c8 : 0x3a3156, reached ? 0.8 : 0.6);
        g.strokeCircle(SONG.cx, SONG.cy, r);
      });
    }
    // The depth of each coil beside the first strand's verses, on the side away from their names (names go left there).
    const first = strandOf(data.talents.song.strands[0]?.id ?? 'stillness', 0);
    first.radii.forEach((r, i) => {
      const reached = song.resonantDepth > i;
      const at = point(first.angle, r);
      const cost = data.talents.song.ringCosts[i] ?? 0;
      this.tag(at.x + SONG.node + 4, at.y, fillText(words['ringLabel']!, { n: i + 1, cost }), { fontFamily: FONT.text, fontSize: '8px', color: reached ? '#c9b8ff' : '#8f86b0', ...EDGE.song }, 0, 0.5, false);
    });

    data.talents.song.strands.forEach((strand, s) => {
      const { angle, radii, label: placed } = strandOf(strand.id, s);
      const tint = COLORS.strands[strand.id] ?? COLORS.song.open;
      // Strand names sit in the dark between the painted signs.
      const label = placed ? { x: PANEL.left + placed.x, y: PANEL.top + placed.y } : point(angle, radii[radii.length - 1]! + 22);
      this.add(scene.add.text(label.x, label.y, strand.name.toUpperCase(), { fontFamily: FONT.title, fontSize: '11px', color: hex(tint), ...EDGE.song }).setOrigin(0.5));
      let from = { x: SONG.cx, y: SONG.cy };
      strand.verses.forEach((verse, i) => {
        const at = point(angle, radii[i] ?? radii[radii.length - 1]! + 28 * (i - radii.length + 1));
        const state = this.verseState(verse.id);
        g.lineStyle(state === 'owned' ? 2.4 : 1.2, tint, state === 'owned' ? 0.9 : art ? 0.25 : 0.35);
        g.lineBetween(from.x, from.y, at.x, at.y);
        this.songNode(verse.id, verse.name, at, tint, state, angle);
        from = at;
      });
    });
    data.talents.song.dissonance.verses.forEach((verse, i) => {
      const spot = SONG.dissonance[i % SONG.dissonance.length]!;
      const at = { x: PANEL.left + spot.x, y: PANEL.top + spot.y };
      const angle = (Math.atan2(at.y - SONG.cy, at.x - SONG.cx) * 180) / Math.PI;
      this.songNode(verse.id, verse.name, at, COLORS.dissonance, this.verseState(verse.id), angle, true);
    });
    // The first note in the middle (the painted serpent's tail glows there already).
    if (!art) this.add(scene.add.ellipse(SONG.cx, SONG.cy, 22, 22, 0x2b2140).setStrokeStyle(1.6, 0xe3dbff));
    this.drawSide();
  }

  private songNode(id: string, name: string, at: { x: number; y: number }, tint: number, state: NodeState, angle: number, dissonant = false): void {
    const { scene } = this;
    const r = SONG.node;
    if (state === 'owned' || state === 'ready') {
      const glow = this.add(scene.add.ellipse(at.x, at.y, r * 3.4, r * 3.4, tint, state === 'owned' ? 0.35 : 0.25));
      scene.tweens.add({ targets: glow, alpha: state === 'owned' ? 0.15 : 0.55, scale: state === 'owned' ? 1 : 1.2, duration: state === 'owned' ? 2200 : 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    const key = dissonant ? 'ui_talent_node_dissonance' : 'ui_talent_node_song';
    let node: Phaser.GameObjects.GameObject;
    if (hasArt(scene, key)) {
      // Astra's disc or cracked star: bright once known, dimmer while it can be learned, dark when out of reach.
      const size = dissonant ? 18 : 16;
      const image = this.add(scene.add.image(at.x, at.y, key).setDisplaySize(size, size));
      if (state === 'later') image.setTint(0x8c86a0);
      if (state === 'closed') image.setTint(0x34304a).setAlpha(0.75);
      if (state === 'owned') this.add(scene.add.ellipse(at.x, at.y, size + 3, size + 3).setStrokeStyle(1, 0xffe0a0, 0.9));
      node = image;
    } else {
      node = dissonant
        ? this.add(scene.add.star(at.x, at.y, 5, r * 0.55, r * 1.2, state === 'owned' ? tint : 0x0f1f18).setStrokeStyle(1.4, tint, state === 'closed' ? 0.4 : 1))
        : this.add(scene.add.ellipse(at.x, at.y, r * 2, r * 2, state === 'owned' ? tint : 0x1a1426).setStrokeStyle(1.6, tint, state === 'closed' ? 0.35 : 1));
      if (state === 'owned' && !dissonant) this.add(scene.add.ellipse(at.x, at.y, r * 0.8, r * 0.8, 0xffffff, 0.8));
    }
    if (this.selected === id) this.add(scene.add.ellipse(at.x, at.y, r * 2.9, r * 2.9).setStrokeStyle(1.2, 0xffe0a0));
    // The name beside the node, across its strand and upwards, so it never sits on the next node out.
    const rad = (a: number) => (a * Math.PI) / 180;
    const across = [angle - 90, angle + 90].sort((a, b) => Math.sin(rad(a)) - Math.sin(rad(b)) || Math.cos(rad(b)) - Math.cos(rad(a)))[0]!;
    const dx = Math.cos(rad(across));
    const dy = Math.sin(rad(across));
    const x = at.x + dx * (r + 3);
    const y = at.y + dy * (r + 3);
    const origin = { x: dx > 0.3 ? 0 : dx < -0.3 ? 1 : 0.5, y: dy < -0.3 ? 1 : dy > 0.3 ? 0 : 0.5 };
    this.tag(x, y, name, { fontFamily: FONT.text, fontSize: '8px', color: dissonant && state !== 'closed' ? '#c9f5dd' : nameColor(state, COLORS.song), ...EDGE.song }, origin.x, origin.y, state === 'owned' || state === 'ready');
    (node as Phaser.GameObjects.Image).setInteractive({ useHandCursor: true }).on('pointerup', () => this.select(id));
  }

  /** A small mark for the legend, coloured as the nodes are in that state. */
  private legendMark(x: number, y: number, state: NodeState): void {
    const { scene } = this;
    const flesh = this.page === 'flesh';
    const key = flesh ? 'ui_talent_node_flesh' : 'ui_talent_node_song';
    const accent = flesh ? COLORS.flesh.accentHex : COLORS.song.accentHex;
    if (state === 'ready') this.add(scene.add.ellipse(x, y, 16, 16, accent, 0.35));
    if (hasArt(scene, key)) {
      const mark = this.add(scene.add.image(x, y, key).setDisplaySize(flesh ? 12 : 10, flesh ? 10 : 10));
      if (state === 'later') mark.setTint(flesh ? 0x9a8484 : 0x8c86a0);
      if (state === 'closed') mark.setTint(flesh ? 0x403236 : 0x34304a).setAlpha(0.75);
    } else {
      this.add(scene.add.ellipse(x, y, 10, 10, state === 'owned' ? accent : state === 'closed' ? 0x222222 : 0x444444));
    }
    if (state === 'owned') this.add(scene.add.ellipse(x, y, 13, 13).setStrokeStyle(1, 0xffe0a0, 0.9));
  }

  /** A word on the painting; a name she has or can take now sits on a dark plaque so it reads at a glance. */
  private tag(x: number, y: number, words: string, style: Phaser.Types.GameObjects.Text.TextStyle, originX: number, originY: number, plaque: boolean): Phaser.GameObjects.Text {
    const text = this.scene.add.text(x, y, words, style).setOrigin(originX, originY);
    if (plaque) {
      const box = text.getBounds();
      this.add(this.scene.add.rectangle(box.centerX, box.centerY, box.width + 4, box.height, 0x000000, 0.62));
    }
    return this.add(text);
  }

  private select(id: string): void {
    playCue(this.scene, 'ui', 'button');
    this.selected = id;
    this.draw();
  }

  /** The right side: the page's words, or the chosen form or verse with its button. */
  private drawSide(): void {
    const { scene, data, run } = this;
    const words = data.talents.texts;
    const flesh = this.page === 'flesh';
    const palette = flesh ? COLORS.flesh : COLORS.song;
    const x = SIDE.left;
    let y = PANEL.top + 36;
    const line = (text: string, style: Phaser.Types.GameObjects.Text.TextStyle, gap = 6) => {
      const t = this.add(scene.add.text(x, y, text, { wordWrap: { width: SIDE.width }, ...style }));
      y += t.height + gap;
      return t;
    };
    // A thin divider, only on the painted-in-code pages: the art has its own reading slab.
    if (!hasArt(scene, flesh ? 'ui_talents_flesh' : 'ui_talents_song')) this.add(scene.add.rectangle(x - 6, PANEL.top + 30, 0.8, PANEL.height - 40, flesh ? 0x6b2633 : 0x3a3156).setOrigin(0.5, 0));
    if (this.selected === null) {
      line(flesh ? words['fleshAbout']! : words['songAbout']!, { fontFamily: FONT.story, fontSize: '10px', color: palette.text }, 10);
      // What the marks mean, each with its own mark.
      const legend: Array<[NodeState, string]> = [
        ['owned', words['legendOwned']!],
        ['ready', words['legendReady']!],
        ['later', flesh ? words['legendLaterFlesh']! : words['legendLaterSong']!],
        ['closed', words['legendClosed']!],
      ];
      for (const [state, text] of legend) {
        this.legendMark(x + 6, y + 6, state);
        const t = this.add(scene.add.text(x + 18, y, text, { fontFamily: FONT.text, fontSize: '9px', color: nameColor(state, palette), wordWrap: { width: SIDE.width - 18 } }));
        y += Math.max(13, t.height + 3);
      }
      // Everything she can take this moment, to press straight from the list.
      y += 8;
      line(words['readyNow']!.toUpperCase(), { fontFamily: FONT.title, fontSize: '11px', color: palette.accent }, 3);
      const ready = flesh
        ? data.talents.flesh.branches.flatMap((b) => b.tiers.flat()).filter((id) => this.formState(id) === 'ready').map((id) => ({ id, name: mutationName(data, id) }))
        : [...data.talents.song.strands.flatMap((s) => s.verses), ...data.talents.song.dissonance.verses].filter((v) => this.verseState(v.id) === 'ready').map((v) => ({ id: v.id, name: v.name }));
      if (ready.length === 0) line(words['readyNone']!, { fontFamily: FONT.text, fontSize: '9px', color: palette.dim });
      for (const item of ready) {
        const t = line(`\u203a ${item.name}`, { fontFamily: FONT.text, fontSize: '10px', color: palette.accent }, 2);
        t.setInteractive({ useHandCursor: true }).on('pointerup', () => this.select(item.id));
      }
      return;
    }
    if (flesh) {
      const id = this.selected;
      line(mutationName(data, id).toUpperCase(), { fontFamily: FONT.title, fontSize: '15px', color: palette.accent }, 4);
      line(mutationWords(data, id), { fontFamily: FONT.story, fontSize: '9px', fontStyle: 'italic', color: '#d8cfb4' });
      for (const effect of mutationEffects(data, id)) line(effect.text, { fontFamily: FONT.text, fontSize: '10px', color: effect.good ? '#9fd9a0' : '#f0a070' }, 2);
      y += 6;
      const check = canEvolve(run.state, run.rules, id);
      if (check.can || check.why === 'cost' || check.why === 'notInLair') {
        this.actionButton(x, y, fillText(words['evolve']!, { cost: check.cost }), check.can, () => {
          this.run.evolve(id);
          this.close();
        });
        y += 26;
      }
      if (!check.can) line(this.whyNot(check.why, {}), { fontFamily: FONT.text, fontSize: '9px', color: palette.dim });
      return;
    }
    const verse = [...data.talents.song.strands.flatMap((s) => s.verses), ...data.talents.song.dissonance.verses].find((v) => v.id === this.selected);
    if (!verse) return;
    const check = canLearnVerse(run.state, run.rules, verse.id);
    line(verse.name.toUpperCase(), { fontFamily: FONT.title, fontSize: '15px', color: palette.accent }, 4);
    line(verse.does, { fontFamily: FONT.text, fontSize: '10px', color: '#efe4d2' });
    if (verse.text) line(verse.text, { fontFamily: FONT.story, fontSize: '9px', fontStyle: 'italic', color: '#d8cfb4' });
    if (verse.fraying) line(fillText(words['fraying']!, { n: `+${verse.fraying}` }), { fontFamily: FONT.text, fontSize: '9px', color: '#9fe6c0' });
    // What the Serpent said when it was learned: the verse's piece of lore.
    if (!check.can && check.why === 'known') {
      line(`\u201c${verse.serpent}\u201d`, { fontFamily: FONT.story, fontSize: '10px', fontStyle: 'italic', color: '#e3dbff' });
      line(words['known']!, { fontFamily: FONT.text, fontSize: '9px', color: palette.dim });
      return;
    }
    y += 4;
    if (check.can || check.why === 'cost') {
      this.actionButton(x, y, fillText(words['learn']!, { cost: check.cost }), check.can, () => {
        this.run.learnVerse(verse.id);
        this.refresh();
      });
      y += 26;
    }
    if (!check.can) line(this.whyNot(check.why, { level: check.level ?? 0 }), { fontFamily: FONT.text, fontSize: '9px', color: palette.dim });
  }

  private whyNot(why: string, values: Record<string, string | number>): string {
    const words = this.data.talents.texts;
    const key: Record<string, string> = { owned: 'owned', shut: 'shut', needsLower: this.page === 'flesh' ? 'needsLower' : 'needsLowerVerse', notInLair: 'notInLair', cost: 'cantAfford', deeper: 'deeper', known: 'known' };
    return fillText(words[key[why] ?? why] ?? why, values);
  }

  private actionButton(x: number, y: number, label: string, enabled: boolean, onPress: () => void): void {
    const { scene } = this;
    const flesh = this.page === 'flesh';
    const width = SIDE.width;
    const box = this.add(scene.add.rectangle(x, y, width, 20, flesh ? 0x4a1622 : 0x2a2148).setOrigin(0).setStrokeStyle(1, flesh ? 0xd0566b : 0xb9a6e8, enabled ? 1 : 0.35));
    this.add(scene.add.text(x + width / 2, y + 10, label, { fontFamily: FONT.title, fontSize: '11px', color: enabled ? '#f6e6bd' : '#8a8070' }).setOrigin(0.5));
    if (!enabled) return;
    box.setInteractive({ useHandCursor: true }).on('pointerup', onPress);
  }
}

// ---------------------------------------------------------------- drawn pieces

/** Names: bright when hers or ready, plain when for later, faint when shut. */
function nameColor(state: NodeState, palette: { text: string; dim: string; accent: string }): string {
  if (state === 'ready') return palette.accent;
  if (state === 'closed') return palette.dim;
  return state === 'owned' ? '#fff4d8' : palette.text;
}

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

/** A curved sinew from one point up to another. */
function sinew(g: Phaser.GameObjects.Graphics, from: { x: number; y: number }, to: { x: number; y: number }, width: number, color: number): void {
  const bend = (to.x - from.x) * 0.15;
  const curve = new Phaser.Curves.CubicBezier(
    new Phaser.Math.Vector2(from.x, from.y),
    new Phaser.Math.Vector2(from.x + bend, from.y - (from.y - to.y) * 0.55),
    new Phaser.Math.Vector2(to.x - bend, to.y + (from.y - to.y) * 0.35),
    new Phaser.Math.Vector2(to.x, to.y),
  );
  g.lineStyle(width + 1.6, 0x12060a, 0.8);
  curve.draw(g, 18);
  g.lineStyle(width, color, 1);
  curve.draw(g, 18);
}

/** A little seeded noise so the painted backgrounds are the same every time. */
function noise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Raw living flesh: dark meat, a wet sheen, and veins running through it. */
function fleshBackground(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const { width, height } = PANEL;
  return plate(scene, 'ui_talents_flesh', width, height, (c) => {
    const w = width / 2;
    const h = height / 2;
    const meat = c.createRadialGradient(-w * 0.35, h * 0.2, 10, -w * 0.2, 0, w * 1.2);
    meat.addColorStop(0, '#4a1620');
    meat.addColorStop(0.5, '#2a0b12');
    meat.addColorStop(1, '#12050a');
    c.fillStyle = meat;
    roundRect(c, -w, -h, width, height, 10);
    c.fill();
    c.save();
    roundRect(c, -w, -h, width, height, 10);
    c.clip();
    const rnd = noise(0x5f1e5);
    // Pores and fat in the meat.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(${rnd() < 0.7 ? '120,30,45' : '210,150,120'},${0.05 + rnd() * 0.1})`;
      c.beginPath();
      c.ellipse(-w + rnd() * width, -h + rnd() * height, 1 + rnd() * 5, 0.8 + rnd() * 3, rnd() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
    // Veins, branching as they go.
    const vein = (x: number, y: number, angle: number, length: number, thickness: number, depth: number): void => {
      if (depth <= 0 || thickness < 0.3) return;
      let px = x;
      let py = y;
      c.strokeStyle = `rgba(${90 + depth * 12},18,34,0.75)`;
      c.lineWidth = thickness;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(px, py);
      for (let s = 0; s < 6; s++) {
        angle += (rnd() - 0.5) * 0.7;
        px += Math.cos(angle) * (length / 6);
        py += Math.sin(angle) * (length / 6);
        c.lineTo(px, py);
      }
      c.stroke();
      vein(px, py, angle - 0.5 - rnd() * 0.4, length * 0.7, thickness * 0.65, depth - 1);
      if (rnd() < 0.7) vein(px, py, angle + 0.5 + rnd() * 0.4, length * 0.6, thickness * 0.6, depth - 1);
    };
    for (let i = 0; i < 7; i++) vein(-w + rnd() * width, h + 4, -Math.PI / 2 + (rnd() - 0.5) * 1.2, 70 + rnd() * 60, 3 + rnd() * 2, 4);
    for (let i = 0; i < 4; i++) vein(-w - 4, -h + rnd() * height, (rnd() - 0.5) * 0.8, 60 + rnd() * 50, 2 + rnd() * 1.5, 3);
    // A wet sheen from the upper left.
    const sheen = c.createLinearGradient(-w, -h, w * 0.2, h * 0.4);
    sheen.addColorStop(0, 'rgba(255,190,200,0.10)');
    sheen.addColorStop(0.5, 'rgba(255,190,200,0)');
    c.fillStyle = sheen;
    c.fillRect(-w, -h, width, height);
    c.restore();
    c.strokeStyle = '#6b2633';
    c.lineWidth = 1.2;
    roundRect(c, -w, -h, width, height, 10);
    c.stroke();
  });
}

/** Deep violet night with the Serpent's song coiled in it, glowing. */
function songBackground(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const { width, height } = PANEL;
  return plate(scene, 'ui_talents_song', width, height, (c) => {
    const w = width / 2;
    const h = height / 2;
    c.fillStyle = '#0d0a18';
    roundRect(c, -w, -h, width, height, 10);
    c.fill();
    c.save();
    roundRect(c, -w, -h, width, height, 10);
    c.clip();
    // The spiral's middle, where the tree is drawn (left part of the page).
    const cx = SONG.cx - (PANEL.left + w);
    const cy = SONG.cy - (PANEL.top + h);
    const glow = c.createRadialGradient(cx, cy, 4, cx, cy, 190);
    glow.addColorStop(0, 'rgba(185,166,232,0.40)');
    glow.addColorStop(0.5, 'rgba(90,70,150,0.16)');
    glow.addColorStop(1, 'rgba(13,10,24,0)');
    c.fillStyle = glow;
    c.fillRect(-w, -h, width, height);
    const rnd = noise(0x50a9);
    // Motes of sound.
    for (let i = 0; i < 120; i++) {
      c.fillStyle = `rgba(220,210,255,${0.05 + rnd() * 0.25})`;
      c.beginPath();
      c.arc(-w + rnd() * width, -h + rnd() * height, 0.3 + rnd() * 0.9, 0, Math.PI * 2);
      c.fill();
    }
    // The coiled song: an Archimedean spiral, glowing.
    const turns = 3.2;
    const reach = 122;
    const path = (): void => {
      c.beginPath();
      for (let t = 0; t <= turns * Math.PI * 2; t += 0.04) {
        const r = (t / (turns * Math.PI * 2)) * reach;
        const x = cx + r * Math.cos(t - Math.PI / 2);
        const y = cy + r * Math.sin(t - Math.PI / 2);
        if (t === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
    };
    c.strokeStyle = 'rgba(160,140,230,0.12)';
    c.lineWidth = 6;
    path();
    c.stroke();
    c.strokeStyle = 'rgba(200,185,255,0.28)';
    c.lineWidth = 1;
    path();
    c.stroke();
    c.restore();
    c.strokeStyle = '#3a3156';
    c.lineWidth = 1.2;
    roundRect(c, -w, -h, width, height, 10);
    c.stroke();
  });
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
