// A world event on the HUD (worldEvents.json, sim/turn/worldEvents.ts): a small card at the bottom, between the minimap
// and the seals, with what the world just did (or is about to do, marked "Next turn"), and a head's line with its
// portrait. When the spot where it happens would be under the card, the card goes up top instead. It doesn't stop the
// game: the map can be played round it. A tap closes it, and it goes by itself after a while; more than one wait
// their turn.

import * as Phaser from 'phaser';
import type { Hex } from '../sim/hex';
import type { WorldEventLine } from '../sim/turn';
import { SCREEN } from '../scaling';
import { FONT, inCapitals } from './fonts';

export interface WorldEventShown {
  title: string;
  text: string;
  /** "Next turn" on one announced, null on one happening. */
  tag: string | null;
  line: WorldEventLine | null;
  /** Where on the map it happens (the card keeps clear of these hexes). */
  hexes: Hex[];
}

/** Where a hex is on the screen now (640×360), or null when the map isn't showing. */
export type OnScreen = (h: Hex) => { x: number; y: number } | null;

/**
 * Laid out by eye on screenshots (screen units, 640×360): over the hydra's name, clear of the minimap and the seals;
 * up top (under the line of messages) when the spot is under it, with this much room round the spot.
 */
const CARD = { width: 236, centreX: 320, bottom: 338, top: 62, clear: 22, pad: 7, portrait: 24 } as const;
const COLOURS = { plate: 0x07100f, gold: 0xd6aa5c, warn: 0xe08a3c, title: '#f3d58e', tag: '#f0a060', text: '#efe6d2', line: '#d8e8c0', name: '#a8b8a0' } as const;
/** How long it stays: this long, and a little longer for long texts. */
const STAYS = { ms: 9_000, perChar: 30 } as const;

export class WorldEventCard {
  private layer: Phaser.GameObjects.Container | null = null;
  /** The card up is a warning ("Next turn"). */
  private warning = false;
  private title: string | null = null;
  private timer: Phaser.Time.TimerEvent | null = null;
  private readonly queue: WorldEventShown[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    private readonly onScreen: OnScreen,
  ) {}

  get visible(): boolean {
    return this.layer !== null;
  }

  /** The card on screen (for screenshots and tests): its title and whether it is a warning. */
  get shown(): { title: string; warning: boolean } | null {
    return this.layer && this.title !== null ? { title: this.title, warning: this.warning } : null;
  }

  /** Shows the card now, or after the ones before it; a warning still up gives way at once (its turn has passed). */
  show(card: WorldEventShown): void {
    if (this.layer && this.warning) this.dropCard();
    if (this.layer) this.queue.push(card);
    else this.draw(card);
  }

  /** Closes the card on screen; the next one waiting comes up. */
  close(): void {
    this.dropCard();
    const next = this.queue.shift();
    if (next) this.draw(next);
  }

  /** Away without a word, the waiting ones too (the run ended, the scene closes). */
  clear(): void {
    this.queue.length = 0;
    this.dropCard();
  }

  private dropCard(): void {
    this.timer?.remove();
    this.timer = null;
    this.layer?.destroy();
    this.layer = null;
  }

  private draw(card: WorldEventShown): void {
    const scene = this.scene;
    this.warning = card.tag !== null;
    this.title = card.title;
    const { width, pad, portrait } = CARD;
    const parts: Phaser.GameObjects.GameObject[] = [];
    let y = pad - 1;
    const title = scene.add.text(pad, y, inCapitals(card.title), { fontFamily: FONT.title, fontSize: '10px', color: COLOURS.title });
    parts.push(title);
    if (card.tag) parts.push(scene.add.text(width - pad, y + 1, card.tag.toUpperCase(), { fontFamily: FONT.text, fontSize: '8px', color: COLOURS.tag }).setOrigin(1, 0));
    y += title.height + 2;
    const body = scene.add.text(pad, y, card.text, { fontFamily: FONT.story, fontSize: '9px', color: COLOURS.text, wordWrap: { width: width - pad * 2 }, lineSpacing: -1 });
    parts.push(body);
    y += body.height + 4;
    if (card.line) {
      const key = `dialogue_${card.line.classId}`;
      const hasFace = scene.textures.exists(key);
      const textX = hasFace ? pad + portrait + 5 : pad;
      const said = scene.add.text(textX, y, `“${card.line.text}”`, { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '9px', color: COLOURS.line, wordWrap: { width: width - textX - pad } });
      const name = scene.add.text(textX, y + said.height, card.line.name, { fontFamily: FONT.text, fontSize: '8px', color: COLOURS.name });
      parts.push(said, name);
      let bottom = y + said.height + name.height;
      if (hasFace) {
        const face = scene.add.image(pad + portrait / 2, y + portrait / 2, key);
        face.setScale(Math.min(portrait / face.width, portrait / face.height));
        parts.push(face);
        bottom = Math.max(bottom, y + portrait);
      }
      y = bottom + 2;
    }
    const height = Math.ceil(y + pad - 3);
    const left = Math.round(CARD.centreX - width / 2);
    const low = Math.round(Math.max(28, Math.min(SCREEN.height - height - 4, CARD.bottom - height)));
    const top = this.covers(card.hexes, left, low, height) ? CARD.top : low;
    const plate = scene.add.rectangle(0, 0, width, height, COLOURS.plate, 0.94).setOrigin(0).setStrokeStyle(1, card.tag ? COLOURS.warn : COLOURS.gold, 0.9);
    plate.setInteractive({ useHandCursor: true }).on('pointerup', () => this.close());
    this.layer = scene.add.container(left, top, [plate, ...parts]).setDepth(this.depth).setAlpha(0);
    scene.tweens.add({ targets: this.layer, alpha: 1, y: { from: top + 6, to: top }, duration: 260 });
    const text = card.text + (card.line?.text ?? '');
    this.timer = scene.time.delayedCall(STAYS.ms + text.length * STAYS.perChar, () => this.close());
  }

  /** Would a card here hide one of the hexes where it happens? */
  private covers(hexes: readonly Hex[], left: number, top: number, height: number): boolean {
    const { width, clear } = CARD;
    return hexes.some((h) => {
      const spot = this.onScreen(h);
      return spot !== null && spot.x > left - clear && spot.x < left + width + clear && spot.y > top - clear && spot.y < top + height + clear;
    });
  }
}
