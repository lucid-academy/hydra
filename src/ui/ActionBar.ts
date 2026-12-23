// The action bar at the bottom right of the map: round brass medallions strung on a bronze serpent, whose head bites the
// End Turn plate, with mushrooms glowing at its tail and mist drifting round it (GAME_DESIGN.md §13: the hydra, the
// Serpent, the mist, the swamp). Each medallion is drawn in code (`plate`), so it can be swapped for art later.
// The bar only shows and presses; what a button may do now is worked out by the HUD (`ActionState`).

import * as Phaser from 'phaser';
import { playCue } from '../audio/SoundBoard';
import { FONT } from './fonts';
import { gilt, plate } from './metalwork';
import { paintIcon, paintSeal, SEAL_COLORS } from './seal';

type Ink = CanvasRenderingContext2D;

export type ActionId = 'goOn' | 'wait' | 'meditate' | 'lair' | 'find' | 'endTurn';

/** The small seals, left to right; End Turn, the big seal, comes after them. */
export const ACTION_ORDER: readonly ActionId[] = ['find', 'lair', 'meditate', 'wait', 'goOn'];

/** What a button can do now: usable, or why not (said when it is pressed anyway); `call`: it glows to be pressed. */
export interface ActionState {
  can: boolean;
  why?: string;
  call?: boolean;
}

export interface ActionWords {
  label: string;
  hint: string;
}

/** Layout in screen units (640×360). */
export const ACTION_BAR = {
  /** Centre of the rightmost small seal, and the step between them. */
  rightX: 566,
  y: 334,
  step: 32,
  radius: 13,
  labelY: 350,
  /** End Turn: the big seal at the serpent's head. */
  endTurn: { x: 608, y: 330, radius: 24 },
} as const;

const GLOW = SEAL_COLORS.glow;

class Medallion extends Phaser.GameObjects.Container {
  private readonly disc: Phaser.GameObjects.Image;
  private readonly halo: Phaser.GameObjects.Image;
  private readonly label: Phaser.GameObjects.Text;
  private now: ActionState = { can: true };
  private pulse: Phaser.Tweens.Tween | null = null;
  private readonly restScale: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    radius: number,
    readonly id: ActionId,
    words: ActionWords,
    onPress: (id: ActionId, state: ActionState) => void,
    onHover: (id: ActionId | null) => void,
  ) {
    super(scene, x, y);
    this.halo = halo(scene, radius).setAlpha(0);
    this.disc = sealButton(scene, id, radius);
    // The hit area is in the texture's own pixels; a little bigger than the seal, for fingers.
    const size = this.disc.width;
    this.disc.setInteractive({ useHandCursor: true, hitArea: new Phaser.Geom.Circle(size / 2, size / 2, size / 2), hitAreaCallback: Phaser.Geom.Circle.Contains });
    this.restScale = this.disc.scaleX;
    const inside = id === 'endTurn';
    this.label = inside
      ? scene.add
          .text(0, 0.5, words.label.toUpperCase().replace(' ', '\n'), { fontFamily: FONT.title, fontSize: '7px', color: '#fff1c9', align: 'center', lineSpacing: -2 })
          .setOrigin(0.5, 0.5)
      : scene.add
          .text(0, ACTION_BAR.labelY - y, words.label, { fontFamily: FONT.text, fontSize: '8px', color: '#efe0c2', stroke: '#05090a', strokeThickness: 2 })
          .setOrigin(0.5, 0.5);
    this.add([this.halo, this.disc, this.label]);
    this.disc.on('pointerdown', () => this.disc.setScale(this.restScale * 0.92));
    const lift = (): void => {
      this.disc.setScale(this.restScale);
    };
    this.disc.on('pointerout', () => {
      lift();
      onHover(null);
    });
    this.disc.on('pointerover', () => onHover(this.id));
    this.disc.on('pointerup', () => {
      lift();
      if (this.now.can) playCue(scene, 'ui', 'button');
      onPress(this.id, this.now);
    });
    scene.add.existing(this);
  }

  show(state: ActionState): void {
    this.now = state;
    this.disc.setAlpha(state.can ? 1 : 0.42);
    this.label.setAlpha(state.can ? 1 : 0.5);
    const calling = state.can && state.call === true;
    if (calling && !this.pulse) {
      this.halo.setAlpha(0.35);
      this.pulse = this.scene.tweens.add({ targets: this.halo, alpha: 0.9, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    } else if (!calling && this.pulse) {
      this.pulse.stop();
      this.pulse = null;
      this.halo.setAlpha(0);
    }
  }
}

export class ActionBar {
  private readonly buttons = new Map<ActionId, Medallion>();
  private readonly hint: Phaser.GameObjects.Text;
  private readonly words: Readonly<Record<ActionId, ActionWords>>;

  constructor(
    private readonly scene: Phaser.Scene,
    words: Readonly<Record<ActionId, ActionWords>>,
    onPress: (id: ActionId, state: ActionState) => void,
  ) {
    this.words = words;
    const { rightX, y, step, radius, endTurn } = ACTION_BAR;
    const leftX = rightX - step * (ACTION_ORDER.length - 1);
    // Mist behind everything, then the serpent, then the seals on it.
    mistWisps(scene, leftX - 20, endTurn.x, y);
    serpent(scene).setPosition((leftX + endTurn.x) / 2 - 10, y + 4);
    const hover = (hovered: ActionId | null): void => this.showHint(hovered);
    ACTION_ORDER.forEach((id, i) => {
      this.buttons.set(id, new Medallion(scene, leftX + step * i, y, radius, id, words[id], onPress, hover));
    });
    this.buttons.set('endTurn', new Medallion(scene, endTurn.x, endTurn.y, endTurn.radius, 'endTurn', words.endTurn, onPress, hover));
    this.hint = scene.add
      .text(endTurn.x + endTurn.radius, endTurn.y - endTurn.radius - 4, '', {
        fontFamily: FONT.text,
        fontSize: '9px',
        color: '#efe0c2',
        backgroundColor: '#05090add',
        padding: { x: 4, y: 2 },
        wordWrap: { width: 220 },
        align: 'right',
      })
      .setOrigin(1, 1)
      .setVisible(false);
  }

  show(states: Readonly<Record<ActionId, ActionState>>): void {
    for (const [id, button] of this.buttons) button.show(states[id]);
  }

  /** Testing and layout: where a seal is on the screen. */
  centre(id: ActionId): { x: number; y: number } {
    const button = this.buttons.get(id)!;
    return { x: button.x, y: button.y };
  }

  private showHint(id: ActionId | null): void {
    // Hover hints are for the mouse; a finger reads the label (and is told why, if a press can't be done).
    if (!id || this.scene.input.activePointer.wasTouch) {
      this.hint.setVisible(false);
      return;
    }
    this.hint.setText(this.words[id].hint).setVisible(true);
  }
}

// ------------------------------------------------------------ drawing

function sealButton(scene: Phaser.Scene, id: ActionId, r: number): Phaser.GameObjects.Image {
  const size = r * 2 + 6;
  return plate(scene, `ui_seal_${id}`, size, size, (c) => {
    paintSeal(c, r);
    // End Turn: a serpent biting its tail, its name written inside the ring (Medallion's label).
    paintIcon(c, r, ICONS[id]);
  });
}

const ICONS: Record<ActionId, (c: Ink) => void> = {
  // A serpent biting its own tail: the turn comes round.
  endTurn: (c) => {
    const R = 9.4;
    const from = -Math.PI / 2 + 0.5;
    const to = from + Math.PI * 2 - 0.75;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, R, from, to);
    c.stroke();
    c.lineWidth = 0.3;
    c.strokeStyle = '#6b3a16';
    for (let a = from + 0.2; a < to - 0.1; a += 0.32) {
      c.beginPath();
      c.arc(Math.cos(a) * R, Math.sin(a) * R, 0.55, a + 0.4, a + Math.PI - 0.4);
      c.stroke();
    }
    // The head at the end of the arc, jaws on the tail.
    c.save();
    c.translate(Math.cos(to) * R, Math.sin(to) * R);
    c.rotate(to + Math.PI / 2);
    c.fill(new Path2D('M-1.4 0.6 L0 -2.6 L1.4 0.6 Z'));
    c.restore();
  },
  // Dots of a marked way, and the way's head.
  goOn: (c) => {
    for (const [x, y, s] of [
      [-6.5, 3, 0.9],
      [-3.6, 1.2, 1.05],
      [-0.6, 0.2, 1.2],
    ] as const) {
      c.beginPath();
      c.arc(x, y, s, 0, Math.PI * 2);
      c.fill();
    }
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(2.2, -3.6);
    c.lineTo(6.4, 0);
    c.lineTo(2.2, 3.6);
    c.stroke();
  },
  // An eye just over the water.
  wait: (c) => {
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-6.5, 0);
    c.quadraticCurveTo(0, -6, 6.5, 0);
    c.quadraticCurveTo(0, 3.5, -6.5, 0);
    c.stroke();
    c.beginPath();
    c.ellipse(0, -0.7, 0.9, 2.2, 0, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 0.9;
    c.strokeStyle = '#8fd8c8';
    for (const y of [2.6, 5]) {
      c.beginPath();
      c.moveTo(-7, y);
      for (let x = -7; x <= 7; x += 3.5) c.quadraticCurveTo(x + 0.9, y - 1.1, x + 1.75, y), c.quadraticCurveTo(x + 2.6, y + 1.1, x + 3.5, y);
      c.stroke();
    }
  },
  // A coiled serpent: a spiral with a head at its end.
  meditate: (c) => {
    c.lineWidth = 1.2;
    c.beginPath();
    for (let t = 0; t <= 1; t += 0.01) {
      const a = t * Math.PI * 4.6;
      const r = 0.6 + t * 6.2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * 0.86;
      if (t === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    const a = Math.PI * 4.6;
    c.beginPath();
    c.ellipse(Math.cos(a) * 6.8, Math.sin(a) * 6.8 * 0.86, 1.6, 1.1, a + Math.PI / 2, 0, Math.PI * 2);
    c.fill();
  },
  // A hollow in the mud with two eggs.
  lair: (c) => {
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-7, 5);
    c.quadraticCurveTo(-6.5, -6.5, 0, -6.5);
    c.quadraticCurveTo(6.5, -6.5, 7, 5);
    c.stroke();
    c.beginPath();
    c.moveTo(-8, 5);
    c.lineTo(8, 5);
    c.stroke();
    for (const [x, tilt] of [
      [-2, -0.25],
      [2.2, 0.2],
    ] as const) {
      c.beginPath();
      c.ellipse(x, 1.6, 1.9, 2.8, tilt, 0, Math.PI * 2);
      c.fill();
    }
  },
  // Three necks from one body: where the hydra is.
  find: (c) => {
    c.lineWidth = 1.2;
    for (const [hx, hy, bend] of [
      [-4.6, -4, -3],
      [0, -6.2, 0],
      [4.6, -4, 3],
    ] as const) {
      c.beginPath();
      c.moveTo(0, 5);
      c.quadraticCurveTo(bend, 0, hx, hy);
      c.stroke();
      c.beginPath();
      c.ellipse(hx + (hx === 0 ? 0 : Math.sign(hx) * 0.6), hy - 0.4, 1.7, 1.1, Math.sign(hx) * 0.3, 0, Math.PI * 2);
      c.fill();
    }
    c.beginPath();
    c.ellipse(0, 5.5, 3.6, 1.5, 0, 0, Math.PI * 2);
    c.fill();
  },
};

/** A soft green ring behind a medallion that calls to be pressed. */
function halo(scene: Phaser.Scene, r: number): Phaser.GameObjects.Image {
  return plate(scene, `act_halo_${r}`, r * 2 + 14, r * 2 + 14, (c) => {
    const glow = c.createRadialGradient(0, 0, r - 2, 0, 0, r + 5);
    glow.addColorStop(0, 'rgba(198,224,74,0)');
    glow.addColorStop(0.45, 'rgba(198,224,74,0.75)');
    glow.addColorStop(1, 'rgba(198,224,74,0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, r + 5, 0, Math.PI * 2);
    c.fill();
  });
}

/** Width of the serpent's plate: from the mushrooms at its tail to its head at End Turn. */
const SERPENT = { width: 208, height: 36 } as const;

/**
 * The bronze serpent the medallions hang on: a tapering, scaled body that weaves under them, its tail curled among
 * glowing mushrooms on the left, its head on the right with its jaws round the End Turn plate.
 */
function serpent(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const { width } = SERPENT;
  return plate(scene, 'ui_serpent', SERPENT.width, SERPENT.height, (c) => {
    const left = -width / 2 + 10;
    const right = width / 2 - 27;
    const point = (t: number): { x: number; y: number; w: number } => {
      const x = left + (right - left) * t;
      // Weaves down between the medallions and up under them; flatter towards the head.
      const y = Math.sin(t * Math.PI * 5 + 0.4) * 2.6 * (1 - t * 0.5) - t * 3;
      return { x, y, w: 1 + t * 5.4 };
    };
    // Shadow, then the body in tapering pieces, then a lit edge and the scales.
    const steps = 120;
    for (const pass of ['shadow', 'body', 'light'] as const) {
      for (let i = 0; i < steps; i++) {
        const a = point(i / steps);
        const b = point((i + 1) / steps);
        c.beginPath();
        c.lineCap = 'round';
        if (pass === 'shadow') {
          c.strokeStyle = 'rgba(0,0,0,0.55)';
          c.lineWidth = a.w + 1.6;
          c.moveTo(a.x, a.y + 1.2);
          c.lineTo(b.x, b.y + 1.2);
        } else if (pass === 'body') {
          const bronze = c.createLinearGradient(0, a.y - a.w / 2, 0, a.y + a.w / 2);
          bronze.addColorStop(0, '#f0c36e');
          bronze.addColorStop(0.45, '#9a5a24');
          bronze.addColorStop(1, '#3a1f0e');
          c.strokeStyle = bronze;
          c.lineWidth = a.w;
          c.moveTo(a.x, a.y);
          c.lineTo(b.x, b.y);
        } else {
          c.strokeStyle = 'rgba(255,236,180,0.55)';
          c.lineWidth = Math.max(0.25, a.w * 0.14);
          c.moveTo(a.x, a.y - a.w * 0.3);
          c.lineTo(b.x, b.y - b.w * 0.3);
        }
        c.stroke();
      }
    }
    c.strokeStyle = 'rgba(40,18,6,0.7)';
    c.lineWidth = 0.3;
    for (let i = 4; i < steps - 2; i += 3) {
      const p = point(i / steps);
      c.beginPath();
      c.arc(p.x, p.y - p.w * 0.1, p.w * 0.32, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }
    // The tail curls round the mushrooms.
    const tail = point(0);
    c.strokeStyle = '#7a4a1e';
    c.lineWidth = 0.8;
    c.beginPath();
    c.arc(tail.x - 1.5, tail.y + 1.5, 1.8, -0.2, Math.PI * 1.4);
    c.stroke();
    for (const [x, y, s] of [
      [-5, 7, 1.6],
      [1, 9, 1.15],
      [-10, 10, 0.9],
    ] as const) mushroom(c, left + x, y, s);
    // The head, jaws open to the right, a green eye.
    const neck = point(1);
    c.save();
    c.translate(neck.x + 1, neck.y);
    c.scale(1.45, 1.45);
    const head = c.createLinearGradient(0, -4, 0, 4);
    head.addColorStop(0, '#f5cf80');
    head.addColorStop(0.5, '#a3642a');
    head.addColorStop(1, '#3a1f0e');
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.fill(new Path2D('M-2 -2.2 C2 -5.6 7 -5 11 -2.6 L13.6 -1.6 L8 -0.6 L13 1.8 L10 3.4 C6 5.4 1 4.4 -2 3.2 Z'));
    c.fillStyle = head;
    c.fill(new Path2D('M-2 -3.2 C2 -6.6 7 -6 11 -3.6 L13.6 -2.6 L8 -1.6 L13 0.8 L10 2.4 C6 4.4 1 3.4 -2 2.2 Z'));
    c.strokeStyle = gilt(c, -6, 4);
    c.lineWidth = 0.4;
    c.stroke(new Path2D('M-2 -3.2 C2 -6.6 7 -6 11 -3.6 L13.6 -2.6 L8 -1.6 L13 0.8 L10 2.4 C6 4.4 1 3.4 -2 2.2 Z'));
    // Two horns swept back, as on the cover's heads.
    c.fillStyle = '#6b3a16';
    c.fill(new Path2D('M2.5 -4.6 L-3.2 -8.4 L0.6 -4 Z M5 -5.2 L1.4 -9.6 L3.6 -4.8 Z'));
    c.fillStyle = '#fff6d8';
    c.fill(new Path2D('M9.2 -2 L9.8 -0.9 L10.4 -2.2 Z M9.4 0.6 L10 -0.6 L10.6 0.7 Z'));
    c.shadowColor = GLOW;
    c.shadowBlur = 2.5;
    c.fillStyle = GLOW;
    c.beginPath();
    c.ellipse(5.2, -3.3, 1.1, 0.7, -0.2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  });
}

function mushroom(c: Ink, x: number, y: number, s: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#d8cfb0';
  c.fillRect(-0.55, -3, 1.1, 3.2);
  c.shadowColor = GLOW;
  c.shadowBlur = 4;
  const cap = c.createLinearGradient(0, -5.5, 0, -2.5);
  cap.addColorStop(0, '#e9ff9a');
  cap.addColorStop(1, '#5d8a2a');
  c.fillStyle = cap;
  c.beginPath();
  c.ellipse(0, -3, 2.8, 2.2, 0, Math.PI, Math.PI * 2);
  c.fill();
  c.restore();
}

/** A few soft wisps of mist that drift slowly back and forth behind the bar. */
function mistWisps(scene: Phaser.Scene, left: number, right: number, y: number): void {
  const key = 'act_mist';
  for (let i = 0; i < 4; i++) {
    const wisp = plate(scene, key, 60, 18, (c) => {
      const g = c.createRadialGradient(0, 0, 1, 0, 0, 28);
      g.addColorStop(0, 'rgba(206,226,214,0.5)');
      g.addColorStop(1, 'rgba(206,226,214,0)');
      c.fillStyle = g;
      c.scale(1, 0.3);
      c.beginPath();
      c.arc(0, 0, 28, 0, Math.PI * 2);
      c.fill();
    });
    const x = left + ((right - left) * (i + 0.5)) / 4;
    wisp.setPosition(x, y + 6 + (i % 2) * 5).setAlpha(0.35);
    scene.tweens.add({ targets: wisp, x: x + 14, alpha: 0.18, duration: 5200 + i * 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 700 });
  }
}
