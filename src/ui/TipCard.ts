// A tip during play (tutorial.json tips): a small card that points with a gilt line at the part of the HUD it is about,
// with Old Mother Toad's line when it has one. It doesn't stop the game: the map can still be played around it. "Got
// it" closes it, "No more tips" turns the tips off, and it goes away by itself after a while.

import * as Phaser from 'phaser';
import type { TutorialAnchor, TutorialData } from '../data/tutorialSchemas';
import { SCREEN } from '../scaling';
import { Button } from './Button';
import { FONT } from './fonts';
import type { AnchorPoints } from './GuideCard';

type Tip = TutorialData['tips'][number];

const WIDTH = 210;
const PAD = 7;
const PORTRAIT = 26;
/**
 * Where the card's middle stands for what it points at (screen units, 640×360), laid out by eye so it hides none of the
 * seals, the minimap or the top bar. A tip with no anchor stands at the bottom, between the minimap and the seals, so
 * that it doesn't cover a place's panel.
 */
const TIP_AT: Record<TutorialAnchor | 'none', { x: number; y: number }> = {
  moves: { x: 200, y: 78 },
  body: { x: 230, y: 78 },
  muck: { x: 260, y: 78 },
  moisture: { x: 320, y: 78 },
  bones: { x: 392, y: 78 },
  alert: { x: 500, y: 82 },
  fraying: { x: 240, y: 84 },
  heads: { x: 260, y: 140 },
  map: { x: 320, y: 90 },
  land: { x: 500, y: 82 },
  minimap: { x: 240, y: 250 },
  actions: { x: 380, y: 236 },
  endTurn: { x: 380, y: 306 },
  seals: { x: 220, y: 84 },
  none: { x: 320, y: 322 },
};
const STAYS_MS = 22_000;
const GOLD = 0xd6aa5c;

export class TipCard {
  private layer: Phaser.GameObjects.Container | null = null;
  private timer: Phaser.Time.TimerEvent | null = null;
  /** The tip on screen. */
  shownId: string | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    private readonly texts: TutorialData['texts'],
    private readonly anchors: () => AnchorPoints,
    private readonly onClose: (noMore: boolean) => void,
  ) {}

  get visible(): boolean {
    return this.layer !== null;
  }

  show(tip: Tip): void {
    this.clear();
    const scene = this.scene;
    const { width, height } = SCREEN;
    const hasToad = tip.toad !== undefined && scene.textures.exists('dialogue_oldMotherToad');
    const textX = hasToad ? PAD + PORTRAIT + 6 : PAD;
    const textWidth = WIDTH - textX - PAD;
    const parts: Phaser.GameObjects.GameObject[] = [];
    let y = PAD - 1;
    if (tip.toad) {
      const said = scene.add.text(textX, y, `“${tip.toad}”`, { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '9px', color: '#c8e6a8', wordWrap: { width: textWidth } });
      parts.push(said);
      y += said.height + 2;
    }
    const body = scene.add.text(textX, y, tip.text, { fontFamily: FONT.text, fontSize: '9px', color: '#efe6d2', wordWrap: { width: textWidth }, lineSpacing: -1 });
    parts.push(body);
    y += body.height + 4;
    if (hasToad) {
      const portrait = scene.add.image(PAD + PORTRAIT / 2, PAD + PORTRAIT / 2, 'dialogue_oldMotherToad');
      portrait.setScale(Math.min(PORTRAIT / portrait.width, PORTRAIT / portrait.height));
      parts.push(portrait);
      y = Math.max(y, PAD + PORTRAIT + 2);
    }
    const buttonY = y + 7;
    const cardHeight = Math.ceil(buttonY + 7 + PAD - 2);
    const style = { width: 54, height: 14, fill: 0x101618, border: 0x917040, textColor: '#f6e6bd', fontSize: '9px', brass: 'small' as const };
    parts.push(new Button(scene, WIDTH - PAD - style.width / 2, buttonY, this.texts.gotIt, style, () => this.close(false)));
    const noMore = scene.add.text(textX, buttonY, this.texts.noMore, { fontFamily: FONT.text, fontSize: '8px', color: '#7d8a86' }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
    noMore.on('pointerup', () => this.close(true));
    parts.push(noMore);

    // Where it stands: its own place for what it points at, kept on the screen.
    const at = tip.anchor === 'none' ? null : this.anchors()[tip.anchor];
    const place = TIP_AT[tip.anchor];
    const left = Math.round(Math.max(4, Math.min(width - WIDTH - 4, place.x - WIDTH / 2)));
    const top = Math.round(Math.max(24, Math.min(height - cardHeight - 4, place.y - cardHeight / 2)));
    const plate = this.scene.add.rectangle(0, 0, WIDTH, cardHeight, 0x07100f, 0.95).setOrigin(0).setStrokeStyle(1, GOLD, 0.9).setInteractive();
    const card = scene.add.container(left, top, [plate, ...parts]);
    const lines = scene.add.graphics();
    if (at) {
      const from = { x: Math.max(left, Math.min(left + WIDTH, at.x)), y: Math.max(top, Math.min(top + cardHeight, at.y)) };
      lines.lineStyle(1, GOLD, 0.85).lineBetween(from.x, from.y, at.x, at.y);
      lines.fillStyle(GOLD, 1).fillCircle(at.x, at.y, 2);
      lines.lineStyle(1, 0xf3d58e, 0.9).strokeCircle(at.x, at.y, 7);
    }
    this.layer = scene.add.container(0, 0, [lines, card]).setDepth(this.depth).setAlpha(0);
    scene.tweens.add({ targets: this.layer, alpha: 1, duration: 250 });
    this.shownId = tip.id;
    this.timer = scene.time.delayedCall(STAYS_MS, () => this.close(false));
  }

  close(noMore: boolean): void {
    if (!this.layer) return;
    this.clear();
    this.onClose(noMore);
  }

  /** Away without a word (the run ended, the scene closes). */
  clear(): void {
    this.timer?.remove();
    this.timer = null;
    this.layer?.destroy();
    this.layer = null;
    this.shownId = null;
  }
}
