// Panel shown while the hydra stands at a place, or next to a closed threshold, or at an event: what it is, its words,
// what can be done there, and Leave (an event has Continue, once a choice is made). An action that needs a head class starts with the class, e.g. "[Biter] Gnaw through the roots.";
// one that can't be done now is greyed out, with the reason under it.

import type * as Phaser from 'phaser';
import { discoverySeal } from '../scenes/titleArt';
import { EVENT_HEIGHT, EVENT_WIDTH, locationPage, TEXT_X } from './locationArt';
import type { LocationArt } from './locationArt';
import { Button } from './Button';
import { FONT } from './fonts';
import { SCREEN } from '../scaling';

export interface PlacePanelAction {
  id: string;
  label: string;
  enabled: boolean;
  /** Why it can't be done now (null when it can). */
  why: string | null;
}

/** Everything the panel shows. The HUD builds it from the run state and the data files. */
export interface PlacePanelView {
  art: LocationArt;
  /** "A landmark", "A threshold"... */
  kind: string;
  name: string;
  text: string;
  /** A line about the state of things, e.g. how far the digging got (null = none). */
  status: string | null;
  /** What was said after the last action here (null = none). */
  result: string | null;
  actions: PlacePanelAction[];
  /** The label of the button that closes the panel, or null for none (an event waits for a choice). */
  leave: string | null;
}

const LEAVE = { width: 126, height: 24 };

/** Where the panel's buttons are on screen (game pixels), for tests. */
export interface PlacePanelButtons {
  leave: { x: number; y: number } | null;
  actions: Array<{ id: string; x: number; y: number; enabled: boolean }>;
}

export class PlacePanel {
  private readonly container: Phaser.GameObjects.Container;
  /** What is on screen now, to rebuild only when it changes. */
  private shown = '';
  buttons: PlacePanelButtons = { leave: { x: 0, y: 0 }, actions: [] };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly onAction: (id: string) => void,
    private readonly onLeave: () => void,
  ) {
    const { width, height } = SCREEN;
    this.container = scene.add.container(width / 2, height / 2).setDepth(90).setVisible(false);
  }

  /** Shows the panel with this content, or hides it (null). */
  show(view: PlacePanelView | null): void {
    const key = view ? JSON.stringify(view) : '';
    if (key !== this.shown) {
      this.shown = key;
      if (view) this.build(view);
    }
    this.container.setVisible(view !== null);
  }

  get visible(): boolean {
    return this.container.visible;
  }

  private build(view: PlacePanelView): void {
    const { add } = this.scene;
    this.container.removeAll(true);

    // Laid out top to bottom first; the box is sized to fit and everything is then moved to centre it.
    const parts: (Phaser.GameObjects.Text | Phaser.GameObjects.Image)[] = [];
    const illustrated = view.art.panorama && this.scene.textures.exists(view.art.panorama);
    const compact = view.actions.length >= 5;
    let y = 0;
    const line = (text: string, size: number, fill: string, gapAfter: number, font: string = FONT.story): Phaser.GameObjects.Text => {
      const t = add.text(0, y, text, { fontFamily: font, fontSize: `${size}px`, color: fill, align: 'center', wordWrap: { width: EVENT_WIDTH } }).setOrigin(0.5, 0);
      parts.push(t);
      y += t.height + gapAfter;
      return t;
    };
    line(view.kind, 11, '#dec089', 2, FONT.title);
    line(view.name, compact ? 17 : 21, '#ffe2a3', 1, FONT.title);
    parts.push(discoverySeal(this.scene).setPosition(0, y + 3).setScale(0.18));
    y += compact ? 10 : 16;
    line(view.text, compact ? 11 : 12, '#f2e7d2', 6);
    if (view.status) line(view.status, 11, '#becec8', 5, FONT.text);
    if (view.result) line(view.result, 11, '#c9e494', 6);
    y += compact ? 0 : 6;

    const style = { width: EVENT_WIDTH, height: compact ? 21 : 25, fill: 0x103538, border: 0xa6804c, textColor: '#fff3d4', fontSize: '11px' };
    const actionButtons: Button[] = [];
    for (const action of view.actions) {
      const button = new Button(this.scene, 0, y + style.height / 2, action.label, style, () => this.onAction(action.id)).setEnabled(action.enabled);
      if (!action.enabled) button.setAlpha(0.58);
      actionButtons.push(button);
      y += style.height + 4;
      if (action.why) {
        y -= 3;
        line(action.why, 10, '#eda968', 4, FONT.text);
      }
    }
    y += 4;
    const leave = view.leave
      ? new Button(this.scene, 0, y + LEAVE.height / 2, view.leave, { ...style, width: LEAVE.width, height: LEAVE.height, fill: 0x1a1f20, border: 0x5a6a6a, fontSize: '11px' }, () => this.onLeave())
      : null;
    y += leave ? LEAVE.height : 0;

    // Measure the actual wrapped story, disabled-choice hints and buttons first.
    // Only the illustration gives up space to a longer event.
    const band = illustrated ? Math.max(0, Math.min(EVENT_HEIGHT, SCREEN.height - 12 - 22 - 6 - y)) : 0;
    const extra = band ? band + 6 : 0;
    const boxHeight = band ? extra + y + 22 : Math.min(SCREEN.height - 12, Math.max(256, y + 32));
    // Some combinations of eggs, inherited mutations and unavailable actions take extra lines.
    const scale = illustrated ? 1 : Math.min(1, (boxHeight - 22) / y);
    const all = [...parts, ...actionButtons, ...(leave ? [leave] : [])];
    for (const part of all) {
      part.setPosition(band ? 0 : TEXT_X, Math.round((part.y - y / 2) * scale + extra / 2)).setScale(part.scaleX * scale);
    }
    this.container.add([...locationPage(this.scene, view.art, boxHeight, band), ...all]);
    const screen = (b: Button) => ({ x: this.container.x + b.x, y: this.container.y + b.y });
    this.buttons = {
      leave: leave ? screen(leave) : null,
      actions: view.actions.map((a, i) => ({ id: a.id, ...screen(actionButtons[i]!), enabled: a.enabled })),
    };
  }
}
