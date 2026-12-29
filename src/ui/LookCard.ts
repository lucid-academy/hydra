// The card of a closer look (the Codex, src/sim/codex.ts): a right click on the map, or a finger held on it, shows what
// the hydra knows about what stands there: its picture, its name, what she knows, sometimes a head's word on it, and
// the way into the Codex. Any press closes it. It changes nothing in the run.

import * as Phaser from 'phaser';
import { SCREEN } from '../scaling';
import { Button } from './Button';
import { pictureRef } from './codexEntries';
import { FONT } from './fonts';
import { enamelPanel } from './frieze';

const WIDTH = 330;
const PICTURE = 72;
const PAD = 10;

export interface LookCardView {
  name: string;
  picture: string | null;
  lines: string[];
  /** Shown when this look taught the Codex something. */
  news: string | null;
  /** Other things on the same hex, by the names the hydra knows them by. */
  also: string | null;
  /** A head's word on it: who says it, and what. */
  chorus: { head: string; line: string } | null;
  more: string | null;
  codexLabel: string;
  closeHint: string;
}

export class LookCard {
  private layer: Phaser.GameObjects.Container | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    private readonly onCodex: () => void,
  ) {}

  get visible(): boolean {
    return this.layer !== null;
  }

  show(view: LookCardView): void {
    this.close();
    const scene = this.scene;
    const { width, height } = SCREEN;
    const textX = view.picture ? PAD + PICTURE + 10 : PAD;
    const textWidth = WIDTH - textX - PAD;
    const story = { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '10px', color: '#e8e0d0', wordWrap: { width: textWidth }, lineSpacing: 1 };
    const parts: Phaser.GameObjects.GameObject[] = [];
    let y = PAD;
    if (view.news) {
      parts.push(scene.add.text(textX, y, view.news.toUpperCase(), { fontFamily: FONT.text, fontSize: '8px', color: '#9fe8d8' }));
      y += 12;
    }
    const title = scene.add.text(textX, y, view.name, { fontFamily: FONT.title, fontSize: '14px', color: '#f3d58e', wordWrap: { width: textWidth } });
    parts.push(title);
    y += title.height + 5;
    for (const line of view.lines) {
      const t = scene.add.text(textX, y, line, story);
      parts.push(t);
      y += t.height + 4;
    }
    if (view.more) {
      parts.push(scene.add.text(textX, y, view.more, { fontFamily: FONT.text, fontSize: '8px', color: '#917040' }));
      y += 12;
    }
    if (view.also) {
      const t = scene.add.text(textX, y, view.also, { fontFamily: FONT.text, fontSize: '8px', color: '#a8b4ac', wordWrap: { width: textWidth } });
      parts.push(t);
      y += t.height + 4;
    }
    if (view.chorus) {
      const t = scene.add.text(textX, y + 2, `${view.chorus.head}: “${view.chorus.line}”`, { fontFamily: FONT.text, fontSize: '9px', color: '#c8e6a8', wordWrap: { width: textWidth } });
      parts.push(t);
      y += t.height + 6;
    }
    y = Math.max(y, view.picture ? PAD + PICTURE : 0) + 6;
    const buttonY = y + 9;
    const cardHeight = Math.ceil((buttonY + 9 + PAD) / 8) * 8;
    const left = Math.round(width / 2 - WIDTH / 2);
    const top = Math.round(Math.max(30, height / 2 - cardHeight / 2 - 30));

    // Any press outside the card's button closes it; the shade also keeps the map from hearing the press.
    const shade = scene.add.rectangle(0, 0, width, height, 0x000000, 0.25).setOrigin(0).setInteractive();
    shade.on('pointerdown', () => this.close());
    const panel = enamelPanel(scene, `ui_look_card_${cardHeight}`, WIDTH, cardHeight).setPosition(left + WIDTH / 2, top + cardHeight / 2).setInteractive();
    panel.on('pointerdown', () => this.close());
    const card = scene.add.container(left, top, parts);
    if (view.picture) {
      const [key, frame] = pictureRef(view.picture);
      if (scene.textures.exists(key)) {
        const picture = scene.add.image(PAD + PICTURE / 2, PAD + PICTURE / 2, key, frame);
        picture.setScale(Math.min(PICTURE / picture.width, PICTURE / picture.height));
        card.add(picture);
      }
    }
    const look = { width: 90, height: 18, fill: 0x101618, border: 0x917040, textColor: '#f6e6bd', fontSize: '10px', brass: 'small' as const };
    card.add(new Button(scene, WIDTH - PAD - 45, buttonY, view.codexLabel, look, () => {
      this.close();
      this.onCodex();
    }));
    card.add(scene.add.text(PAD, buttonY, view.closeHint, { fontFamily: FONT.text, fontSize: '8px', color: '#6c7a76' }).setOrigin(0, 0.5));
    this.layer = scene.add.container(0, 0, [shade, panel, card]).setDepth(this.depth);
  }

  close(): void {
    this.layer?.destroy();
    this.layer = null;
  }
}
