// The guide (tutorial.json guide): a big card over the map at the start of the first run, and from the Menu. The map
// goes dark, the HUD stays lit, and each callout points with a gilt line at the part of the HUD it explains. A small
// panel at the bottom holds the page's title, Old Mother Toad's line and the buttons. It changes nothing in the run.

import * as Phaser from 'phaser';
import type { TutorialAnchor, TutorialData } from '../data/tutorialSchemas';
import { SCREEN } from '../scaling';
import { Button } from './Button';
import { FONT } from './fonts';
import { enamelPanel } from './frieze';

export type AnchorPoints = Record<TutorialAnchor, { x: number; y: number }>;

/**
 * A callout's box: where its middle stands and how wide it is (screen units, 640×360). Laid out by eye on the HUD: on
 * the first page the top bar's callouts stand in one row under the Fraying line, in the order of what they point at,
 * so every line goes up without crossing another box.
 */
const ROW_TOP = 52;
const NARROW = 86;
const WIDE = 112;
const BOX_AT: Record<TutorialAnchor, { x: number; y: number; width: number }> = {
  fraying: { x: 48, y: ROW_TOP, width: NARROW },
  moves: { x: 138, y: ROW_TOP, width: NARROW },
  body: { x: 228, y: ROW_TOP, width: NARROW },
  muck: { x: 318, y: ROW_TOP, width: NARROW },
  moisture: { x: 408, y: ROW_TOP, width: NARROW },
  bones: { x: 498, y: ROW_TOP, width: NARROW },
  alert: { x: 588, y: ROW_TOP, width: NARROW },
  heads: { x: 222, y: 176, width: WIDE },
  map: { x: 322, y: 100, width: WIDE },
  land: { x: 566, y: 76, width: WIDE },
  minimap: { x: 186, y: 232, width: WIDE },
  actions: { x: 520, y: 172, width: WIDE },
  endTurn: { x: 466, y: 262, width: WIDE },
  seals: { x: 196, y: 74, width: WIDE },
};
/** Boxes whose `y` is their top, not their middle (the first page's row). */
const TOP_ALIGNED = new Set<TutorialAnchor>(['fraying', 'moves', 'body', 'muck', 'moisture', 'bones', 'alert']);
const PANEL = { width: 290, height: 74, y: 314 } as const;
const PORTRAIT = 46;
const GOLD = 0xd6aa5c;

export class GuideCard {
  private layer: Phaser.GameObjects.Container | null = null;
  /** Under the HUD, over the map: the map goes dark and the HUD stays lit. */
  private shade: Phaser.GameObjects.Rectangle | null = null;
  private page = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    private readonly guide: TutorialData['guide'],
    private readonly texts: TutorialData['texts'],
    private readonly anchors: () => AnchorPoints,
    private readonly onClose: () => void,
  ) {}

  get visible(): boolean {
    return this.layer !== null;
  }

  /** The page open (from 0), or null when closed. */
  get openPage(): number | null {
    return this.layer ? this.page : null;
  }

  open(page = 0): void {
    this.page = Math.max(0, Math.min(page, this.guide.pages.length - 1));
    this.draw();
  }

  close(): void {
    if (!this.layer) return;
    this.clear();
    this.onClose();
  }

  next(): void {
    if (this.page + 1 < this.guide.pages.length) this.open(this.page + 1);
    else this.close();
  }

  back(): void {
    if (this.page > 0) this.open(this.page - 1);
  }

  /** Keys while the guide is open: Enter, Space or → for the next page, ← back, Esc closes. */
  key(key: string): void {
    if (key === 'Escape') this.close();
    else if (key === 'Enter' || key === ' ' || key === 'ArrowRight') this.next();
    else if (key === 'ArrowLeft') this.back();
  }

  private clear(): void {
    this.layer?.destroy();
    this.layer = null;
    this.shade?.destroy();
    this.shade = null;
  }

  private draw(): void {
    this.clear();
    const scene = this.scene;
    const { width, height } = SCREEN;
    const page = this.guide.pages[this.page]!;
    const points = this.anchors();
    this.shade = scene.add.rectangle(0, 0, width, height, 0x020405, 0.72).setOrigin(0).setDepth(-1);
    // Over everything, so nothing under the guide can be pressed; a press on it does nothing.
    const blocker = scene.add.rectangle(0, 0, width, height, 0x000000, 0.001).setOrigin(0).setInteractive();
    const lines = scene.add.graphics();
    const parts: Phaser.GameObjects.GameObject[] = [blocker, lines];
    for (const callout of page.callouts) {
      const at = points[callout.anchor];
      const box = BOX_AT[callout.anchor];
      const card = calloutBox(scene, callout.label, callout.text, box.width);
      const left = Math.round(Math.max(4, Math.min(width - box.width - 4, box.x - box.width / 2)));
      const wanted = TOP_ALIGNED.has(callout.anchor) ? box.y : box.y - card.height / 2;
      const top = Math.round(Math.max(24, Math.min(height - card.height - 4, wanted)));
      card.container.setPosition(left, top);
      // The line leaves the box from the point of its edge nearest the anchor.
      const from = { x: clamp(at.x, left + 6, left + box.width - 6), y: clamp(at.y, top, top + card.height) };
      lines.lineStyle(1, GOLD, 0.85).lineBetween(from.x, from.y, at.x, at.y);
      lines.fillStyle(GOLD, 1).fillCircle(at.x, at.y, 2);
      lines.lineStyle(1, 0xf3d58e, 0.9).strokeCircle(at.x, at.y, 7);
      parts.push(card.container);
    }
    parts.push(this.panel(page.title, page.toad));
    this.layer = scene.add.container(0, 0, parts).setDepth(this.depth);
  }

  /** The panel at the bottom: Toad, the page's title, her line, and the buttons. */
  private panel(title: string, toad: string | undefined): Phaser.GameObjects.Container {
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
      textX = 8 + PORTRAIT + 8;
    }
    const textWidth = w - textX - 10;
    const heading = scene.add.text(textX, 7, title.toUpperCase(), { fontFamily: FONT.title, fontSize: '12px', color: '#f3d58e', wordWrap: { width: textWidth } });
    panel.add(heading);
    if (toad) {
      const said = scene.add.text(textX, 7 + heading.height + 2, `“${toad}”`, { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '9px', color: '#e8e0d0', wordWrap: { width: textWidth }, lineSpacing: 0 });
      panel.add(said);
      panel.add(scene.add.text(textX + textWidth, said.y + said.height + 1, `— ${this.texts.toad}`, { fontFamily: FONT.text, fontSize: '7px', color: '#917040' }).setOrigin(1, 0));
    }
    const pages = this.guide.pages.length;
    const last = this.page + 1 >= pages;
    const style = { width: 62, height: 16, fill: 0x101618, border: 0x917040, textColor: '#f6e6bd', fontSize: '10px', brass: 'small' as const };
    const buttonY = h - 13;
    panel.add(new Button(scene, w - 10 - style.width / 2, buttonY, last ? this.texts.done : this.texts.next, { ...style, brass: 'primary' }, () => this.next()));
    if (this.page > 0) panel.add(new Button(scene, w - 16 - style.width * 1.5, buttonY, this.texts.back, style, () => this.back()));
    if (pages > 1) {
      panel.add(
        scene.add
          .text(textX, buttonY, this.texts.page.replace('{n}', String(this.page + 1)).replace('{of}', String(pages)), { fontFamily: FONT.text, fontSize: '8px', color: '#6c7a76' })
          .setOrigin(0, 0.5),
      );
    }
    return panel;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** A callout: its name in gold over one or two short sentences, on a dark plate with a thin gilt edge. */
function calloutBox(scene: Phaser.Scene, label: string, text: string, boxWidth: number): { container: Phaser.GameObjects.Container; height: number } {
  const pad = 5;
  const title = scene.add.text(pad, pad - 1, label.toUpperCase(), { fontFamily: FONT.title, fontSize: '9px', color: '#f3d58e' });
  const body = scene.add.text(pad, pad + title.height, text, { fontFamily: FONT.text, fontSize: '8px', color: '#e8e0d0', wordWrap: { width: boxWidth - pad * 2 }, lineSpacing: -1 });
  const height = Math.ceil(pad + title.height + body.height + pad - 1);
  const plate = scene.add.rectangle(0, 0, boxWidth, height, 0x07100f, 0.94).setOrigin(0).setStrokeStyle(1, GOLD, 0.8);
  return { container: scene.add.container(0, 0, [plate, title, body]), height };
}
