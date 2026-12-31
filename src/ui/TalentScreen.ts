// The talent trees on screen (GAME_DESIGN.md §12.1): two pages, The Flesh and The Song, each in its own look.
// - The Flesh: growing up, three branches on the hydra's three necks; each tier is a capsule of two forms with "or"
//   between them. A form she has glows gold, its sister is scarred shut, a tier she can take now pulses.
// - The Song: going down, one row per depth (-1 to -4), a column per strand, and Dissonance apart at the right.
// A press on a node shows it on the right, with what it does and the button to evolve or learn it.
// The backgrounds are Astra's art (ui_talents_flesh: a three-necked hydra, one neck per branch; ui_talents_song: the
// Serpent's coiled body behind the rows). The Flesh columns below
// follow the necks in that picture. Without the art the backgrounds and nodes are painted in code (docs/ART_PROMPTS_UI.md).

import { levelName, levelShortName } from './levelNames';
import * as Phaser from 'phaser';
import type { GameData } from '../data';
import type { RunController } from '../scenes/RunController';
import { SCREEN } from '../scaling';
import { canEvolve, canLearnVerse, talentsOf } from '../sim/turn';
import { FONT, inCapitals } from './fonts';
import { fitWidth } from './fitText';
import { hasArt, plate } from './metalwork';
import { fillText, mutationEffects, mutationName, mutationWords } from './mutationText';
import { playCue } from '../audio/SoundBoard';

export type TalentPage = 'flesh' | 'song';

const PANEL = { left: 16, top: 22, width: 608, height: 326 } as const;
/** The tree on the left, what is chosen on the right. */
const TREE_WIDTH = 392;
const SIDE = { left: PANEL.left + TREE_WIDTH + 12, width: PANEL.width - TREE_WIDTH - 24 } as const;
/**
 * The Flesh grows up: one column per neck of the hydra in the picture (x from the panel's left), tiers from the bottom
 * up. Each tier is one capsule holding its two forms with "or" between them, because she takes one and the other shuts.
 */
const FLESH = { columns: [66, 172, 282], tiers: [284, 194, 104], capsule: { width: 102, height: 62 }, formGap: 24, blob: 13, nameY: 34, tierLabelX: 360, nameWidth: 42 } as const;
/**
 * The Song goes down: one row per depth (-1 at the top, -4 at the bottom), one column per strand, and Dissonance in a
 * column of its own at the right, apart from the song. cx/cy: the middle of the code-painted spiral.
 */
const SONG = {
  cx: PANEL.left + 200,
  cy: PANEL.top + 181,
  node: 9,
  /** The depth's name and price, centred between the band's left end and the first strand (Cinzel is wide). */
  rowLabelX: 52,
  rowLabelWidth: 76,
  headY: 54,
  rows: [92, 150, 208, 266],
  columns: [114, 190, 266],
  dissonanceX: 350,
  dividerX: 314,
  nameWidth: 72,
} as const;
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
/** The branch painting at the top of the side panel (its width is the panel's). */
const BRANCH_ART_HEIGHT = 84;
const ICON_RADIUS = 16;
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

/** Leave enough contrast to recognise the illustration even on a locked tier. */
function shadeIcon(image: Phaser.GameObjects.Image, state: NodeState, flesh: boolean): void {
  if (state === 'later') image.setTint(flesh ? 0xdec7c2 : 0xccc6e0);
  if (state === 'closed') image.setTint(flesh ? 0x947d80 : 0x847d99).setAlpha(0.9);
}
/** The tree area of the art, dimmed a little so nodes and words stand out of the painting. */
/** right: where each picture's reading slab begins. */
const TREE_SHADE = { left: 10, top: 22, right: { flesh: 398, song: 392 }, bottom: 316, alpha: 0.38 } as const;

export class TalentScreen {
  private readonly layer: Phaser.GameObjects.Container;
  private parts: Phaser.GameObjects.GameObject[] = [];
  private page: TalentPage = 'flesh';
  private selected: string | null = null;
  /** The moving lights on the connections, stopped when the screen is drawn again. */
  private flows: Phaser.Tweens.Tween[] = [];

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
    for (const flow of this.flows) flow.remove();
    this.flows = [];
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
      const text = this.add(scene.add.text(x, PANEL.top + (on ? 13 : 16), inCapitals(label), { fontFamily: FONT.title, fontSize: on ? '15px' : '12px', color: on ? color : '#8a8070' }));
      text.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (this.page === page) return;
        playCue(scene, 'ui', 'button');
        this.page = page;
        this.selected = null;
        this.draw();
      });
      return text;
    };
    const first = tab(PANEL.left + 18, 'flesh', words['fleshTitle']!);
    tab(first.x + first.width + 18, 'song', words['songTitle']!);
    const close = this.add(scene.add.text(PANEL.left + PANEL.width - 18, PANEL.top + 16, `${words['close']} \u2715`, { fontFamily: FONT.text, fontSize: '10px', color: '#d8cfb4' }).setOrigin(1, 0));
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
    const g = this.add(scene.add.graphics());
    this.add(scene.add.text(PANEL.left + TREE_WIDTH - 4, PANEL.top + FLESH.nameY, fillText(words['bones']!, { n: run.state.resources.bones }), { fontFamily: FONT.text, fontSize: '10px', color: COLORS.flesh.text, ...EDGE.flesh }).setOrigin(1, 0));
    // Each tier's price at the right of the tree, level with its capsules.
    data.talents.flesh.tierCosts.forEach((cost, t) => {
      const y = FLESH.tiers[t];
      if (y === undefined) return;
      this.tag(PANEL.left + FLESH.tierLabelX, PANEL.top + y - 8, fillText(words['tierLabel']!, { n: ROMAN[t] ?? t + 1 }), { fontFamily: FONT.title, fontSize: '11px', color: COLORS.flesh.accent, ...EDGE.flesh }, 0.5, 0.5, false);
      this.tag(PANEL.left + FLESH.tierLabelX, PANEL.top + y + 8, fillText(words['tierCost']!, { cost }), { fontFamily: FONT.text, fontSize: '9px', color: COLORS.flesh.text, ...EDGE.flesh }, 0.5, 0.5, false);
    });

    data.talents.flesh.branches.forEach((branch, b) => {
      const cx = PANEL.left + (FLESH.columns[b] ?? FLESH.columns[0] + b * 104);
      this.tag(cx, PANEL.top + FLESH.nameY, inCapitals(branch.name), { fontFamily: FONT.title, fontSize: '13px', color: COLORS.flesh.accent, ...EDGE.flesh }, 0.5, 0, false);
      this.tag(cx, PANEL.top + FLESH.nameY + 18, branch.about, { fontFamily: FONT.story, fontSize: '8px', fontStyle: 'italic', color: COLORS.flesh.text, ...EDGE.flesh }, 0.5, 0, false);
      const tiers = branch.tiers.map((pair, t) => ({ pair, y: PANEL.top + (FLESH.tiers[t] ?? FLESH.tiers[FLESH.tiers.length - 1]! - 66 * (t - FLESH.tiers.length + 1)), states: pair.map((id) => this.formState(id)) }));
      // Veins grow from the form she took on one tier (or from the neck, if none yet) up to both forms of the next:
      // fat and pulsing with blood where the body has already grown that way, pink and throbbing where it can grow
      // next, thin and grey where it cannot yet.
      tiers.forEach((tier, t) => {
        const above = tiers[t + 1];
        if (!above) return;
        const takenSide = tier.states.indexOf('owned');
        const from = { x: takenSide < 0 ? cx : this.formX(cx, takenSide, tier.pair.length), y: tier.y - 8 - FLESH.blob };
        above.pair.forEach((_, side) => {
          const to = { x: this.formX(cx, side, above.pair.length), y: above.y - 8 + FLESH.blob };
          const upper = above.states[side]!;
          const grown = takenSide >= 0 && upper === 'owned';
          const next = takenSide >= 0 && upper === 'ready';
          const shut = upper === 'closed';
          const points = vein(g, from, to, grown ? 3 : next ? 2 : 1.2, grown ? COLORS.flesh.owned : next ? COLORS.flesh.accentHex : COLORS.flesh.line, shut ? 0.35 : 1, (t * 7 + side * 3 + b) % 5);
          if (grown) this.flow(points, 0xffd0a0, 2, 1800, 2.2);
          else if (next) this.flow(points, COLORS.flesh.accentHex, 1, 1300, 2);
        });
      });
      for (const tier of tiers) this.fleshTier(cx, tier.y, tier.pair, tier.states);
    });
    this.drawSide();
  }

  /** One tier of a branch: a capsule with its two forms and "or" between them. */
  private fleshTier(cx: number, y: number, pair: readonly string[], states: NodeState[]): void {
    const { scene } = this;
    const { width, height } = FLESH.capsule;
    const taken = states.includes('owned');
    const ready = states.includes('ready');
    const locked = states.every((s) => s === 'closed');
    // A soft dark pod holding the two forms of the tier, edged gold once one of them is hers.
    const capsule = this.add(scene.add.graphics());
    capsule.fillStyle(0x12050a, locked ? 0.5 : 0.7).fillEllipse(cx, y, width, height);
    capsule.lineStyle(taken ? 1.4 : 1, taken ? 0xe8c070 : ready ? COLORS.flesh.accentHex : COLORS.flesh.line, locked ? 0.4 : taken ? 0.9 : 0.6).strokeEllipse(cx, y, width, height);
    if (pair.length === 2) this.add(scene.add.text(cx, y - 7, this.data.talents.texts['or']!, { fontFamily: FONT.story, fontSize: '8px', fontStyle: 'italic', color: locked ? COLORS.flesh.dim : COLORS.flesh.text }).setOrigin(0.5));
    pair.forEach((formId, side) => {
      this.fleshBlob(formId, this.formX(cx, side, pair.length), y - 8, states[side]!);
    });
  }

  private formX(cx: number, side: number, count: number): number {
    return count === 1 ? cx : cx + (side === 0 ? -FLESH.formGap : FLESH.formGap);
  }

  /** A few drops of light running along a connection, over and over. */
  private flow(points: Point[], color: number, count: number, duration: number, size: number): void {
    const { scene } = this;
    for (let i = 0; i < count; i++) {
      const drop = this.add(scene.add.ellipse(points[0]!.x, points[0]!.y, size, size, color, 0));
      const tween = scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration,
        delay: (duration / count) * i,
        repeat: -1,
        onUpdate: (tw) => {
          const t = tw.getValue() ?? 0;
          const at = along(points, t);
          drop.setPosition(at.x, at.y).setAlpha(Math.sin(Math.PI * t) * 0.95);
        },
      });
      this.flows.push(tween);
    }
  }

  private fleshBlob(formId: string, x: number, y: number, state: NodeState): void {
    const { scene } = this;
    const icon = hasArt(scene, `talent_${formId}`);
    const r = icon ? ICON_RADIUS : FLESH.blob;
    if (state === 'owned' || state === 'ready') this.add(scene.add.ellipse(x, y, r * 2.8, r * 2.4, state === 'owned' ? 0xffc070 : COLORS.flesh.accentHex, state === 'owned' ? 0.3 : 0.22));
    let blob: Phaser.GameObjects.Image | Phaser.GameObjects.Ellipse;
    if (icon) {
      blob = this.add(scene.add.image(x, y, `talent_${formId}`).setDisplaySize(r * 2, r * 2));
      shadeIcon(blob, state, true);
    } else if (hasArt(scene, 'ui_talent_node_flesh')) {
      // Astra's cocoon: full colour once grown or when it can be grown now, darker for later, grey when shut.
      blob = this.add(scene.add.image(x, y, 'ui_talent_node_flesh').setDisplaySize(r * 2, r * 1.75));
      if (state === 'later') blob.setTint(0x9a8484);
      if (state === 'closed') blob.setTint(0x403236).setAlpha(0.7);
    } else {
      const fill = state === 'owned' ? COLORS.flesh.owned : state === 'closed' ? COLORS.flesh.closed : 0x3a121c;
      blob = this.add(scene.add.ellipse(x, y, r * 2, r * 1.75, fill).setStrokeStyle(1.2, state === 'owned' ? 0xffe0a0 : state === 'closed' ? 0x5a2430 : 0xff8a9c));
    }
    // A scar across a shut form; a gold ring round a grown one.
    if (state === 'closed') this.add(scene.add.rectangle(x, y, r * 1.8, 1.4, 0x1a0a0e).setAngle(-28));
    if (icon) {
      const selected = this.selected === formId;
      if (selected || state === 'owned') {
        const edge = r + (selected ? 1.5 : 0.5);
        this.add(scene.add.graphics()).lineStyle(selected ? 1.5 : 1, selected ? 0xfff0c0 : 0xffd065)
          .strokeRoundedRect(x - edge, y - edge, edge * 2, edge * 2, 9);
      }
    } else {
      if (state === 'owned') this.add(scene.add.ellipse(x, y, r * 2.3, r * 2.05).setStrokeStyle(1.2, 0xffe0a0, 0.95));
      if (this.selected === formId) this.add(scene.add.ellipse(x, y, r * 2.7, r * 2.4).setStrokeStyle(1.4, 0xfff0c0));
    }
    this.add(scene.add.text(x, y + r + 1, this.fitName(mutationName(this.data, formId), FLESH.nameWidth, { fontFamily: FONT.text, fontSize: '8px' }), { fontFamily: FONT.text, fontSize: '8px', color: nameColor(state, COLORS.flesh), align: 'center', wordWrap: { width: FLESH.nameWidth }, lineSpacing: -2 }).setOrigin(0.5, 0));
    blob.setInteractive({ useHandCursor: true }).on('pointerup', () => this.select(formId));
  }

  // ---------------------------------------------------------------- The Song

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
    this.add(scene.add.text(PANEL.left + 18, PANEL.top + 34, fillText(words['resonance']!, { n: song.resonance }), { fontFamily: FONT.text, fontSize: '10px', color: COLORS.song.text, ...EDGE.song }));
    if (song.fraying > 0) this.add(scene.add.text(PANEL.left + 110, PANEL.top + 34, fillText(words['fraying']!, { n: song.fraying }), { fontFamily: FONT.text, fontSize: '10px', color: '#9fe6c0', ...EDGE.song }));
    const g = this.add(scene.add.graphics());
    const left = PANEL.left + 12;
    const right = PANEL.left + SONG.dividerX - 8;

    // One band per depth, lit once she has meditated that deep; its depth and price at the left.
    SONG.rows.forEach((row, i) => {
      const y = PANEL.top + row;
      const reached = song.resonantDepth > i;
      g.fillStyle(reached ? 0x3a2f66 : 0x15112a, reached ? 0.55 : 0.5).fillRoundedRect(left, y - 24, right - left, 48, 8);
      g.lineStyle(1, reached ? 0x8a76c8 : 0x2e2650, 0.8).strokeRoundedRect(left, y - 24, right - left, 48, 8);
      const cost = data.talents.song.ringCosts[i] ?? 0;
      const name = scene.add.text(PANEL.left + SONG.rowLabelX, y - 6, levelShortName(data.depths, i + 1), { fontFamily: FONT.title, fontSize: '10px', color: reached ? '#e3dbff' : '#8f86b0', ...EDGE.song }).setOrigin(0.5);
      this.add(fitWidth(name, SONG.rowLabelWidth, 10));
      this.add(scene.add.text(PANEL.left + SONG.rowLabelX, y + 11, fillText(words['ringCost']!, { cost }), { fontFamily: FONT.text, fontSize: '8px', color: reached ? '#c9b8ff' : '#7d7499', ...EDGE.song }).setOrigin(0.5));
    });

    data.talents.song.strands.forEach((strand, s) => {
      const x = PANEL.left + (SONG.columns[s] ?? SONG.columns[0] + s * 78);
      const tint = COLORS.strands[strand.id] ?? COLORS.song.open;
      this.add(scene.add.text(x, PANEL.top + SONG.headY, inCapitals(strand.name), { fontFamily: FONT.title, fontSize: '11px', color: hex(tint), ...EDGE.song }).setOrigin(0.5));
      // The strand as one thread running down through the depths, bright as far as she knows it.
      const ys = strand.verses.map((_, i) => PANEL.top + (SONG.rows[i] ?? SONG.rows[SONG.rows.length - 1]! + 58 * (i - SONG.rows.length + 1)));
      // Between verses the strand is a wave of sound: bright, with notes running down it, as far as she knows it;
      // throbbing where the next verse is ready; faint and still below that.
      const states = strand.verses.map((v) => this.verseState(v.id));
      strand.verses.forEach((verse, i) => {
        const state = states[i]!;
        const top = i === 0 ? PANEL.top + SONG.headY + 8 : ys[i - 1]! - 6;
        const known = state === 'owned';
        const points = wave(g, x, top, ys[i]! - 6, 3, known ? 2.2 : 1, tint, known ? 0.95 : state === 'ready' ? 0.7 : 0.3, i);
        if (known) this.flow(points, 0xffffff, 2, 2000, 2);
        else if (state === 'ready') this.flow(points, tint, 1, 1200, 2.2);
      });
      strand.verses.forEach((verse, i) => this.songNode(verse.id, verse.name, { x, y: ys[i]! - 6 }, tint, states[i]!));
    });

    // Dissonance: apart from the song, behind a thin green line, each verse on its own, on a dark slab so the painted
    // signs behind it don't crowd the stars.
    const dx = PANEL.left + SONG.dissonanceX;
    g.fillStyle(0x07050e, 0.82).fillRoundedRect(PANEL.left + SONG.dividerX + 6, PANEL.top + SONG.headY - 14, 392 - SONG.dividerX - 10, 296 - SONG.headY + 14, 8);
    g.lineStyle(1, COLORS.dissonance, 0.35).lineBetween(PANEL.left + SONG.dividerX, PANEL.top + SONG.headY - 8, PANEL.left + SONG.dividerX, PANEL.top + 296);
    this.add(scene.add.text(dx, PANEL.top + SONG.headY - 3, inCapitals(words['dissonanceTitle']!), { fontFamily: FONT.title, fontSize: '11px', color: '#9fe6c0', ...EDGE.song }).setOrigin(0.5));
    this.add(scene.add.text(dx, PANEL.top + SONG.headY + 12, words['dissonanceAbout']!, { fontFamily: FONT.story, fontSize: '8px', fontStyle: 'italic', color: '#7fb89a', ...EDGE.song }).setOrigin(0.5));
    data.talents.song.dissonance.verses.forEach((verse, i) => {
      const y = PANEL.top + (SONG.rows[i] ?? SONG.rows[0] + 58 * i);
      this.songNode(verse.id, verse.name, { x: dx, y: y - 1 }, COLORS.dissonance, this.verseState(verse.id), true);
    });
    this.drawSide();
  }

  private songNode(id: string, name: string, at: { x: number; y: number }, tint: number, state: NodeState, dissonant = false): void {
    const { scene } = this;
    const icon = hasArt(scene, `talent_${id}`);
    const r = icon ? ICON_RADIUS : SONG.node;
    if (state === 'owned' || state === 'ready') {
      const glow = this.add(scene.add.ellipse(at.x, at.y, r * 3.2, r * 3.2, tint, state === 'owned' ? 0.35 : 0.25));
      scene.tweens.add({ targets: glow, alpha: state === 'owned' ? 0.15 : 0.55, scale: state === 'owned' ? 1 : 1.2, duration: state === 'owned' ? 2200 : 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    const key = dissonant ? 'ui_talent_node_dissonance' : 'ui_talent_node_song';
    let node: Phaser.GameObjects.Image | Phaser.GameObjects.Shape;
    if (icon) {
      const size = r * 2;
      node = this.add(scene.add.image(at.x, at.y, `talent_${id}`).setDisplaySize(size, size));
      shadeIcon(node, state, false);
      if (state === 'owned') this.add(scene.add.ellipse(at.x, at.y, size + 4, size + 4).setStrokeStyle(1, 0xffe0a0, 0.9));
    } else if (hasArt(scene, key)) {
      // Astra's disc or cracked star: bright once known or learnable now, dimmer for later, dark when out of reach.
      const size = r * 2 + (dissonant ? 2 : 0);
      node = this.add(scene.add.image(at.x, at.y, key).setDisplaySize(size, size));
      if (state === 'later') node.setTint(0x8c86a0);
      if (state === 'closed') node.setTint(0x34304a).setAlpha(0.75);
      // The strand's colour as a thin ring, so the three threads read apart.
      if (!dissonant) this.add(scene.add.ellipse(at.x, at.y, size + 3, size + 3).setStrokeStyle(1, state === 'owned' ? 0xffe0a0 : tint, state === 'closed' ? 0.3 : 0.9));
      else if (state === 'owned') this.add(scene.add.ellipse(at.x, at.y, size + 4, size + 4).setStrokeStyle(1, 0xffe0a0, 0.9));
    } else {
      node = dissonant
        ? this.add(scene.add.star(at.x, at.y, 5, r * 0.55, r * 1.2, state === 'owned' ? tint : 0x0f1f18).setStrokeStyle(1.4, tint, state === 'closed' ? 0.4 : 1))
        : this.add(scene.add.ellipse(at.x, at.y, r * 2, r * 2, state === 'owned' ? tint : 0x1a1426).setStrokeStyle(1.6, tint, state === 'closed' ? 0.35 : 1));
    }
    const ring = icon ? r * 2 + 4 : r * 3;
    if (this.selected === id) this.add(scene.add.ellipse(at.x, at.y, ring, ring).setStrokeStyle(1.4, 0xfff0c0));
    this.tag(at.x, at.y + r + 2, this.fitName(name, SONG.nameWidth, { fontFamily: FONT.text, fontSize: '8px' }), { fontFamily: FONT.text, fontSize: '8px', color: dissonant && state !== 'closed' ? '#c9f5dd' : nameColor(state, COLORS.song), align: 'center', wordWrap: { width: SONG.nameWidth }, lineSpacing: -2, ...EDGE.song }, 0.5, 0, false);
    node.setInteractive({ useHandCursor: true }).on('pointerup', () => this.select(id));
  }

  /** A name too wide for its box, with no space to wrap at, is broken after its hyphen ("Many-" / "mouthed"). */
  private fitName(name: string, width: number, style: Phaser.Types.GameObjects.Text.TextStyle): string {
    if (name.includes(' ') || !name.includes('-')) return name;
    const probe = this.scene.add.text(0, 0, name, style);
    const wide = probe.width > width;
    probe.destroy();
    return wide ? name.replace('-', '-\n') : name;
  }

  /** The branch (Flesh), strand (Song) or 'dissonance' a talent belongs to. */
  private branchOf(id: string): string | null {
    const { flesh, song } = this.data.talents;
    const fleshBranch = flesh.branches.find((b) => b.tiers.some((pair) => pair.includes(id)));
    if (fleshBranch) return fleshBranch.id;
    const strand = song.strands.find((st) => st.verses.some((v) => v.id === id));
    if (strand) return strand.id;
    return song.dissonance.verses.some((v) => v.id === id) ? 'dissonance' : null;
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
      shadeIcon(mark, state, flesh);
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
    // The chosen talent's branch as a painting at the top of the panel (talent_branch_<id>), once there is art for it.
    const branch = this.selected === null ? null : this.branchOf(this.selected);
    if (branch && hasArt(scene, `talent_branch_${branch}`)) {
      const art = this.add(scene.add.image(x, y, `talent_branch_${branch}`).setOrigin(0).setDisplaySize(SIDE.width, BRANCH_ART_HEIGHT));
      this.add(scene.add.rectangle(x, y, SIDE.width, BRANCH_ART_HEIGHT).setOrigin(0).setStrokeStyle(1, flesh ? 0xd0566b : 0xb9a6e8, 0.8));
      y = art.y + BRANCH_ART_HEIGHT + 6;
    }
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
      line(inCapitals(words['readyNow']!), { fontFamily: FONT.title, fontSize: '11px', color: palette.accent }, 3);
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
      line(inCapitals(mutationName(data, id)), { fontFamily: FONT.title, fontSize: '15px', color: palette.accent }, 4);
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
    line(inCapitals(verse.name), { fontFamily: FONT.title, fontSize: '15px', color: palette.accent }, 4);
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
    if (!check.can) line(this.whyNot(check.why, { name: levelName(this.data.depths, check.level ?? 1) }), { fontFamily: FONT.text, fontSize: '9px', color: palette.dim });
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

type Point = { x: number; y: number };

/** Draws a line through points with the Graphics' current line style. */
function strokeLine(g: Phaser.GameObjects.Graphics, points: readonly Point[]): void {
  g.beginPath();
  g.moveTo(points[0]!.x, points[0]!.y);
  for (const p of points.slice(1)) g.lineTo(p.x, p.y);
  g.strokePath();
}

/** The point a fraction t of the way along a line of points. */
function along(points: readonly Point[], t: number): Point {
  const i = Math.min(points.length - 2, Math.max(0, Math.floor(t * (points.length - 1))));
  const f = t * (points.length - 1) - i;
  const a = points[i]!;
  const b = points[i + 1] ?? a;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/**
 * A living vein from one form up to another: a curve with a slight twist, and small offshoots ending in buds, as if
 * the body were still growing that way. variant (0-4) changes where the buds sit. Returns the curve's points.
 */
function vein(g: Phaser.GameObjects.Graphics, from: Point, to: Point, width: number, color: number, alpha: number, variant: number): Point[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const twist = (variant % 2 === 0 ? 1 : -1) * 6;
  const curve = new Phaser.Curves.CubicBezier(
    new Phaser.Math.Vector2(from.x, from.y),
    new Phaser.Math.Vector2(from.x + twist, from.y + dy * 0.45),
    new Phaser.Math.Vector2(to.x - twist - dx * 0.1, to.y - dy * 0.4),
    new Phaser.Math.Vector2(to.x, to.y),
  );
  const points = curve.getPoints(20).map((p) => ({ x: p.x, y: p.y }));
  g.lineStyle(width + 1.6, 0x12060a, 0.7 * alpha);
  strokeLine(g, points);
  g.lineStyle(width, color, alpha);
  strokeLine(g, points);
  // Offshoots: little tendrils with a bud at the tip.
  for (const at of [0.35 + variant * 0.04, 0.62 - variant * 0.03]) {
    const base = along(points, at);
    const side = (at < 0.5 ? -1 : 1) * (variant % 2 === 0 ? 1 : -1);
    const tip = { x: base.x + side * (7 + variant), y: base.y - 5 };
    g.lineStyle(Math.max(0.8, width * 0.45), color, alpha * 0.8);
    g.lineBetween(base.x, base.y, tip.x, tip.y);
    g.fillStyle(color, alpha * 0.9);
    g.fillCircle(tip.x, tip.y, Math.max(1.3, width * 0.7));
  }
  return points;
}

/** A wave of sound running down from one verse to the next. Returns its points. */
function wave(g: Phaser.GameObjects.Graphics, x: number, top: number, bottom: number, amplitude: number, width: number, color: number, alpha: number, phase: number): Point[] {
  const points: Point[] = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = top + (bottom - top) * t;
    // Still at both ends (it leaves one verse and arrives at the next), widest in the middle.
    const swell = Math.sin(Math.PI * t);
    points.push({ x: x + Math.sin(t * Math.PI * 4 + phase) * amplitude * swell, y });
  }
  g.lineStyle(width + 1.4, 0x07050e, 0.6 * alpha);
  strokeLine(g, points);
  g.lineStyle(width, color, alpha);
  strokeLine(g, points);
  return points;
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
