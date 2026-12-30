// The guide (tutorial.json guide): at the start of the first run, and from the Menu (key G). One step at a time
// (Piotr 2026-12-30: slower, visual, one thing after another):
// - a showcase step fills the screen with big pictures of its items (the three resources, the body's numbers, the
//   heads, the Alert and Fraying bars) and their words; on Next the pictures fly to their places on the HUD;
// - a spot step points with a gilt line at one thing on the screen.
// The map goes dark under it and the HUD stays lit. A panel at the bottom holds the step's title, Old Mother Toad's
// line and the buttons. It changes nothing in the run.

import * as Phaser from 'phaser';
import type { TutorialAnchor, TutorialData } from '../data/tutorialSchemas';
import { SCREEN } from '../scaling';
import { Button } from './Button';
import { FONT, inCapitals } from './fonts';
import { enamelPanel } from './frieze';
import { alertTrack, resourceIcon } from './metalwork';

export type AnchorPoints = Record<TutorialAnchor, { x: number; y: number }>;

/** What the showcase pictures show of the run now. */
export interface GuideLive {
  moves: string;
  body: string;
  /** Head classes of her heads (their portraits are dialogue_<class>). */
  heads: string[];
  /** 0..1 */
  alert: number;
  fraying: number;
}

type Step = TutorialData['guide']['steps'][number];
type Showcase = Extract<Step, { kind: 'showcase' }>;
type Spot = Extract<Step, { kind: 'spot' }>;

/** A spot's box: where its middle stands and how wide it is (screen units, 640×360), laid out by eye on the HUD. */
const SPOT_AT: Record<TutorialAnchor, { x: number; y: number; width: number }> = {
  fraying: { x: 200, y: 80, width: 130 },
  moves: { x: 200, y: 80, width: 130 },
  body: { x: 230, y: 80, width: 130 },
  muck: { x: 260, y: 80, width: 130 },
  moisture: { x: 320, y: 80, width: 130 },
  bones: { x: 392, y: 80, width: 130 },
  alert: { x: 540, y: 90, width: 130 },
  heads: { x: 230, y: 150, width: 130 },
  map: { x: 334, y: 96, width: 160 },
  land: { x: 540, y: 90, width: 140 },
  minimap: { x: 200, y: 226, width: 140 },
  actions: { x: 470, y: 180, width: 150 },
  endTurn: { x: 440, y: 250, width: 140 },
  seals: { x: 150, y: 74, width: 150 },
};
const PANEL = { width: 300, height: 74, y: 314 } as const;
const PORTRAIT = 46;
const GOLD = 0xd6aa5c;
/** Showcase: the title's line, the pictures' line, and how wide a slot is at most. */
const SHOW = { titleY: 58, pictureY: 140, slot: 168 } as const;
/** Timings, ms: items coming in one after another, the flight to the HUD, the ring where each lands. */
const TIME = { fadeIn: 450, stagger: 320, fly: 850, flyStagger: 180, ring: 600, afterLanding: 350 } as const;

interface Flyer {
  picture: Phaser.GameObjects.Container;
  words: Phaser.GameObjects.GameObject[];
  to: { x: number; y: number };
  scale: number;
}

export class GuideCard {
  private layer: Phaser.GameObjects.Container | null = null;
  /** Under the HUD, over the map: the map goes dark and the HUD stays lit. */
  private shade: Phaser.GameObjects.Rectangle | null = null;
  private step = 0;
  /** A flight to the HUD is playing: presses wait. */
  private busy = false;
  /** The showcase's pictures and where they fly. */
  private flyers: Flyer[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    private readonly guide: TutorialData['guide'],
    private readonly texts: TutorialData['texts'],
    private readonly anchors: () => AnchorPoints,
    private readonly live: () => GuideLive,
    private readonly onClose: () => void,
  ) {}

  get visible(): boolean {
    return this.layer !== null;
  }

  /** The step open (from 0), or null when closed. */
  get openPage(): number | null {
    return this.layer ? this.step : null;
  }

  /** A flight to the HUD is playing. */
  get flying(): boolean {
    return this.busy;
  }

  open(step = 0): void {
    this.step = Math.max(0, Math.min(step, this.guide.steps.length - 1));
    this.draw();
  }

  close(): void {
    if (!this.layer) return;
    this.clear();
    this.onClose();
  }

  next(): void {
    if (this.busy || !this.layer) return;
    const go = (): void => {
      if (this.step + 1 < this.guide.steps.length) this.open(this.step + 1);
      else this.close();
    };
    if (this.guide.steps[this.step]!.kind === 'showcase') this.fly(go);
    else go();
  }

  back(): void {
    if (!this.busy && this.step > 0) this.open(this.step - 1);
  }

  /** Keys while the guide is open: Enter, Space or → for the next step, ← back, Esc skips the rest. */
  key(key: string): void {
    if (key === 'Escape') this.close();
    else if (key === 'Enter' || key === ' ' || key === 'ArrowRight') this.next();
    else if (key === 'ArrowLeft') this.back();
  }

  private clear(): void {
    this.busy = false;
    this.flyers = [];
    this.layer?.destroy();
    this.layer = null;
    this.shade?.destroy();
    this.shade = null;
  }

  private draw(): void {
    this.clear();
    const scene = this.scene;
    const { width, height } = SCREEN;
    const step = this.guide.steps[this.step]!;
    this.shade = scene.add.rectangle(0, 0, width, height, 0x020405, step.kind === 'showcase' ? 0.84 : 0.72).setOrigin(0).setDepth(-1);
    // Over everything, so nothing under the guide can be pressed; a press on it does nothing.
    const blocker = scene.add.rectangle(0, 0, width, height, 0x000000, 0.001).setOrigin(0).setInteractive();
    this.layer = scene.add.container(0, 0, [blocker]).setDepth(this.depth);
    if (step.kind === 'showcase') this.drawShowcase(step);
    else this.drawSpot(step);
    this.layer.add(this.panel(step));
  }

  // ---------------------------------------------------------------- showcase

  private drawShowcase(step: Showcase): void {
    const scene = this.scene;
    const { width } = SCREEN;
    const layer = this.layer!;
    const title = scene.add.text(width / 2, SHOW.titleY, inCapitals(step.title), { fontFamily: FONT.title, fontSize: '20px', color: '#f3d58e' }).setOrigin(0.5);
    const band = scene.add.rectangle(width / 2, SHOW.titleY + 16, 140, 1, GOLD, 0.8);
    layer.add([title, band]);
    title.setAlpha(0);
    band.setAlpha(0);
    scene.tweens.add({ targets: [title, band], alpha: 1, duration: TIME.fadeIn });
    const points = this.anchors();
    const live = this.live();
    const n = step.items.length;
    const slot = Math.min(SHOW.slot, (width - 80) / n);
    step.items.forEach((item, i) => {
      const x = Math.round(width / 2 + (i - (n - 1) / 2) * slot);
      const { picture, scale, half } = this.picture(item.anchor, live);
      picture.setPosition(x, SHOW.pictureY);
      const pictureBottom = SHOW.pictureY + half + 8;
      const label = scene.add.text(x, pictureBottom, inCapitals(item.label), { fontFamily: FONT.title, fontSize: '13px', color: '#f3d58e' }).setOrigin(0.5, 0);
      const words = scene.add
        .text(x, pictureBottom + 18, item.text, { fontFamily: FONT.text, fontSize: '10px', color: '#e8e0d0', align: 'center', wordWrap: { width: slot - 22 }, lineSpacing: 0 })
        .setOrigin(0.5, 0);
      layer.add([picture, label, words]);
      // One after another, rising a little as they come.
      const parts: Array<[Phaser.GameObjects.Container | Phaser.GameObjects.Text, number]> = [
        [picture, 10],
        [label, 6],
        [words, 6],
      ];
      for (const [part, rise] of parts) {
        const restY = part.y;
        part.setAlpha(0).setY(restY + rise);
        scene.tweens.add({ targets: part, alpha: 1, y: restY, duration: TIME.fadeIn, delay: 200 + i * TIME.stagger, ease: 'Sine.easeOut' });
      }
      this.flyers.push({ picture, words: [label, words], to: points[item.anchor], scale });
    });
  }

  /** The showcase's pictures fly to their places on the HUD, then `done`. */
  private fly(done: () => void): void {
    const scene = this.scene;
    const flyers = this.flyers;
    if (flyers.length === 0) {
      done();
      return;
    }
    this.busy = true;
    let landed = 0;
    flyers.forEach((flyer, i) => {
      scene.tweens.killTweensOf([flyer.picture, ...flyer.words]);
      scene.tweens.add({ targets: flyer.words, alpha: 0, duration: 250 });
      scene.tweens.add({
        targets: flyer.picture,
        x: flyer.to.x,
        y: flyer.to.y,
        scale: flyer.scale,
        alpha: 1,
        duration: TIME.fly,
        delay: i * TIME.flyStagger,
        ease: 'Cubic.easeInOut',
        onComplete: () => {
          if (!this.layer) return;
          scene.tweens.add({ targets: flyer.picture, alpha: 0, duration: 220 });
          this.ring(flyer.to);
          landed += 1;
          if (landed === flyers.length) {
            scene.time.delayedCall(TIME.afterLanding, () => {
              if (!this.layer || this.flyers !== flyers) return;
              this.busy = false;
              done();
            });
          }
        },
      });
    });
  }

  /** A gilt ring that opens and fades where a picture lands. */
  private ring(at: { x: number; y: number }): void {
    const ring = this.scene.add.circle(at.x, at.y, 6).setStrokeStyle(1.5, 0xf3d58e, 1).setDepth(this.depth + 1);
    this.scene.tweens.add({ targets: ring, scale: 3, alpha: 0, duration: TIME.ring, ease: 'Sine.easeOut', onComplete: () => ring.destroy() });
  }

  /** The big picture of an item, half its height, and the scale at which it matches its place on the HUD. */
  private picture(anchor: TutorialAnchor, live: GuideLive): { picture: Phaser.GameObjects.Container; scale: number; half: number } {
    const scene = this.scene;
    const box = scene.add.container(0, 0);
    if (anchor === 'muck' || anchor === 'moisture' || anchor === 'bones') {
      const r = 24;
      box.add(resourceIcon(scene, anchor, r));
      return { picture: box, scale: 6.6 / r, half: r + 2 };
    }
    if (anchor === 'moves' || anchor === 'body') {
      const t = scene.add.text(0, 0, anchor === 'moves' ? live.moves : live.body, { fontFamily: FONT.title, fontSize: '30px', color: '#d8e4d0' }).setOrigin(0.5);
      box.add(t);
      return { picture: box, scale: 0.33, half: t.height / 2 };
    }
    if (anchor === 'heads') {
      const size = 56;
      const shown = live.heads.slice(0, 5).filter((c) => scene.textures.exists(`dialogue_${c}`));
      const step = 38;
      shown.forEach((classId, i) => {
        const p = scene.add.image((i - (shown.length - 1) / 2) * step, 0, `dialogue_${classId}`);
        p.setScale(Math.min(size / p.width, size / p.height));
        box.add(p);
      });
      return { picture: box, scale: 0.5, half: size / 2 };
    }
    if (anchor === 'alert' || anchor === 'fraying') {
      const w = 150;
      const h = 10;
      const share = Math.max(0, Math.min(1, anchor === 'alert' ? live.alert : live.fraying));
      if (anchor === 'alert') {
        box.add(alertTrack(scene, w, h));
        box.add(scene.add.rectangle(-w / 2 + 1, 0, Math.max(2, (w - 2) * share), h - 2, 0xe0782c).setOrigin(0, 0.5));
        for (const at of [0.25, 0.5, 0.75]) box.add(scene.add.rectangle(-w / 2 + w * at, 0, 1, h + 4, 0xf3d58e, 0.8));
        return { picture: box, scale: 100 / w, half: h };
      }
      box.add(scene.add.rectangle(0, 0, w + 2, h + 2, 0x120c1c).setStrokeStyle(1, 0xc9b8ff, 0.9));
      box.add(scene.add.rectangle(-w / 2, 0, Math.max(2, w * share), h, 0x9b7ee8).setOrigin(0, 0.5));
      return { picture: box, scale: 80 / w, half: h };
    }
    box.add(scene.add.circle(0, 0, 8).setStrokeStyle(1.5, 0xf3d58e));
    return { picture: box, scale: 1, half: 10 };
  }

  // ---------------------------------------------------------------- spot

  private drawSpot(step: Spot): void {
    const scene = this.scene;
    const { width, height } = SCREEN;
    const at = this.anchors()[step.anchor];
    const place = SPOT_AT[step.anchor];
    const pad = 6;
    const body = scene.add.text(pad, pad, step.text, { fontFamily: FONT.text, fontSize: '10px', color: '#e8e0d0', wordWrap: { width: place.width - pad * 2 }, lineSpacing: 0 });
    const boxHeight = Math.ceil(body.height + pad * 2);
    const left = Math.round(Math.max(4, Math.min(width - place.width - 4, place.x - place.width / 2)));
    const top = Math.round(Math.max(24, Math.min(height - boxHeight - 84, place.y - boxHeight / 2)));
    const plateRect = scene.add.rectangle(0, 0, place.width, boxHeight, 0x07100f, 0.95).setOrigin(0).setStrokeStyle(1, GOLD, 0.85);
    const box = scene.add.container(left, top, [plateRect, body]);
    const from = { x: clamp(at.x, left + 6, left + place.width - 6), y: clamp(at.y, top, top + boxHeight) };
    const lines = scene.add.graphics();
    lines.lineStyle(1, GOLD, 0.85).lineBetween(from.x, from.y, at.x, at.y);
    lines.fillStyle(GOLD, 1).fillCircle(at.x, at.y, 2);
    // A ring that breathes round what it points at.
    const ring = scene.add.circle(at.x, at.y, 9).setStrokeStyle(1.5, 0xf3d58e, 1);
    scene.tweens.add({ targets: ring, scale: 1.5, alpha: 0.25, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    for (const part of [box, lines]) {
      part.setAlpha(0);
      scene.tweens.add({ targets: part, alpha: 1, duration: TIME.fadeIn, delay: 120 });
    }
    this.layer!.add([lines, ring, box]);
  }

  // ---------------------------------------------------------------- the panel at the bottom

  /** Toad, the step's title, her line, the step's number, Skip, Back and Next. */
  private panel(step: Step): Phaser.GameObjects.Container {
    const scene = this.scene;
    const { width } = SCREEN;
    const { width: w, height: h } = PANEL;
    const panel = scene.add.container(Math.round(width / 2 - w / 2), Math.round(PANEL.y - h / 2));
    panel.add(enamelPanel(scene, `ui_guide_panel_${w}x${h}`, w, h).setPosition(w / 2, h / 2).setInteractive());
    let textX = 10;
    if (scene.textures.exists('dialogue_oldMotherToad')) {
      const portrait = scene.add.image(10 + PORTRAIT / 2, h / 2 - 6, 'dialogue_oldMotherToad');
      portrait.setScale(Math.min(PORTRAIT / portrait.width, PORTRAIT / portrait.height));
      panel.add(portrait);
      textX = 8 + PORTRAIT + 10;
    }
    const textWidth = w - textX - 10;
    // A showcase has its title big on the screen: the panel holds only Toad's line, a little larger.
    const showcase = step.kind === 'showcase';
    let y = showcase || step.toad ? 7 : 17;
    if (!showcase) {
      const heading = scene.add.text(textX, y, inCapitals(step.label), { fontFamily: FONT.title, fontSize: '12px', color: '#f3d58e', wordWrap: { width: textWidth } });
      panel.add(heading);
      y += heading.height + 2;
    } else {
      y += 4;
    }
    if (step.toad) {
      const said = scene.add.text(textX, y, `“${step.toad}”`, { fontFamily: FONT.story, fontStyle: 'italic', fontSize: showcase ? '11px' : '9px', color: '#e8e0d0', wordWrap: { width: textWidth }, lineSpacing: 0 });
      panel.add(said);
      panel.add(scene.add.text(textX + textWidth, said.y + said.height + 1, `— ${this.texts.toad}`, { fontFamily: FONT.text, fontSize: '7px', color: '#917040' }).setOrigin(1, 0));
    }
    const steps = this.guide.steps.length;
    const last = this.step + 1 >= steps;
    const style = { width: 58, height: 16, fill: 0x101618, border: 0x917040, textColor: '#f6e6bd', fontSize: '10px', brass: 'small' as const };
    const buttonY = h - 13;
    panel.add(new Button(scene, w - 10 - style.width / 2, buttonY, last ? this.texts.done : this.texts.next, { ...style, brass: 'primary' }, () => this.next()));
    if (this.step > 0) panel.add(new Button(scene, w - 16 - style.width * 1.5, buttonY, this.texts.back, style, () => this.back()));
    const count = scene.add
      .text(textX, buttonY, this.texts.page.replace('{n}', String(this.step + 1)).replace('{of}', String(steps)), { fontFamily: FONT.text, fontSize: '8px', color: '#6c7a76' })
      .setOrigin(0, 0.5);
    panel.add(count);
    if (!last) {
      const skip = scene.add
        .text(count.x + count.width + 10, buttonY, this.texts.skip, { fontFamily: FONT.text, fontSize: '8px', color: '#9a8a6a' })
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });
      skip.on('pointerup', () => this.close());
      panel.add(skip);
    }
    return panel;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
