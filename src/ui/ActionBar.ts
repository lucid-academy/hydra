// The action seals at the bottom right of the map (Piotr 2026-12-23: round and compact, after Heroes VII): End Turn is
// the big seal in the corner, the other seals lie on an arc round it, on the coils of a serpent ring, with mist and
// glowing mushrooms (GAME_DESIGN.md §13: the hydra, the Serpent, the mist, the swamp). Every piece is drawn in code
// (`plate`) until Astra's art comes under the same key (docs/ART_PROMPTS_UI.md).
// The seals only show and press; what each may do now is worked out by the HUD (`ActionState`).

import * as Phaser from 'phaser';
import { playCue } from '../audio/SoundBoard';
import { FONT } from './fonts';
import { gilt, plate } from './metalwork';
import { filteredCopy, GREY_FILTER } from './greyTexture';
import { paintIcon, paintSeal, SEAL_COLORS } from './seal';

type Ink = CanvasRenderingContext2D;

export type ActionId = 'goOn' | 'wait' | 'meditate' | 'lair' | 'find' | 'endTurn';

/** The small seals along the arc, from the lower left up to the top; End Turn is the big seal in the middle. */
export const ACTION_ORDER: readonly ActionId[] = ['goOn', 'wait', 'meditate', 'lair', 'find'];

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
  /** End Turn: the big seal in the corner, the middle of the arc; far enough in that the whole ring shows (Piotr 2026-12-23). */
  endTurn: { x: 582, y: 302, radius: 24 },
  /** The small seals: their radius, how far from End Turn's middle, and the arc they lie on (degrees, 180 = left, 270 = up). */
  radius: 11,
  arc: { distance: 46, from: 158, to: 270 },
  /** Labels sit this far out from a seal's edge, away from End Turn. */
  labelGap: 4,
  /** The serpent ring behind the seals. */
  ring: 114,
} as const;

/** Where the i-th small seal stands. */
export function sealCentre(i: number): { x: number; y: number; angle: number } {
  const { endTurn, arc } = ACTION_BAR;
  const degrees = arc.from + ((arc.to - arc.from) * i) / (ACTION_ORDER.length - 1);
  const angle = (degrees * Math.PI) / 180;
  return { x: endTurn.x + Math.cos(angle) * arc.distance, y: endTurn.y + Math.sin(angle) * arc.distance, angle };
}

const GLOW = SEAL_COLORS.glow;

class Medallion extends Phaser.GameObjects.Container {
  private readonly disc: Phaser.GameObjects.Image;
  private readonly halo: Phaser.GameObjects.Image;
  private readonly label: Phaser.GameObjects.Text;
  private now: ActionState = { can: true };
  private pulse: Phaser.Tweens.Tween | null = null;
  private readonly restScale: number;
  /** The seal's texture, and its grey copy (made the first time it is needed). */
  private readonly keys: { lit: string; grey?: string; labelColor: string };

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    radius: number,
    readonly id: ActionId,
    words: ActionWords,
    onPress: (id: ActionId, state: ActionState) => void,
    onHover: (id: ActionId | null) => void,
    labelAngle = 0,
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
          .text(0, 7, words.label.toUpperCase().replace(' ', '\n'), { fontFamily: FONT.title, fontSize: '7px', color: '#fff1c9', align: 'center', lineSpacing: -2 })
          .setOrigin(0.5, 0.5)
      : outwardLabel(scene, words.label, radius, labelAngle);
    this.keys = { lit: this.disc.texture.key, labelColor: String(this.label.style.color) };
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
    // Can't be pressed now: grey, but solid, so it is still seen (Piotr 2026-12-23).
    const key = state.can ? this.keys.lit : (this.keys.grey ??= filteredCopy(this.scene, this.keys.lit, GREY_FILTER, '_grey'));
    if (this.disc.texture.key !== key) {
      // The copy may have another pixel size than the art it was made from: keep the seal's size on the screen.
      const { displayWidth, displayHeight } = this.disc;
      this.disc.setTexture(key).setDisplaySize(displayWidth, displayHeight);
    }
    this.label.setColor(state.can ? this.keys.labelColor : '#9a978c');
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
    const { radius, endTurn } = ACTION_BAR;
    // Mist behind everything, on the side away from the seals (the corner), then the serpent ring, then the seals.
    mistWisps(scene, endTurn.x - 4, endTurn.x + ACTION_BAR.ring / 2 - 14, endTurn.y + ACTION_BAR.arc.distance - 26);
    ring(scene).setPosition(endTurn.x, endTurn.y);
    const hover = (hovered: ActionId | null): void => this.showHint(hovered);
    ACTION_ORDER.forEach((id, i) => {
      const at = sealCentre(i);
      this.buttons.set(id, new Medallion(scene, at.x, at.y, radius, id, words[id], onPress, hover, at.angle));
    });
    this.buttons.set('endTurn', new Medallion(scene, endTurn.x, endTurn.y, endTurn.radius, 'endTurn', words.endTurn, onPress, hover));
    this.hint = scene.add
      .text(endTurn.x - ACTION_BAR.arc.distance - radius - 30, endTurn.y - ACTION_BAR.arc.distance + 4, '', {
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
    // A small hourglass above the name: two glass bulbs, sand running down.
    c.lineWidth = 0.55;
    c.beginPath();
    c.moveTo(-2.3, -6.6);
    c.lineTo(2.3, -6.6);
    c.moveTo(-2.3, -1.4);
    c.lineTo(2.3, -1.4);
    c.moveTo(-1.8, -6.6);
    c.quadraticCurveTo(-1.8, -4.4, 0, -4);
    c.quadraticCurveTo(1.8, -3.6, 1.8, -1.4);
    c.moveTo(1.8, -6.6);
    c.quadraticCurveTo(1.8, -4.4, 0, -4);
    c.quadraticCurveTo(-1.8, -3.6, -1.8, -1.4);
    c.stroke();
    c.fillStyle = SEAL_COLORS.glow;
    c.fill(new Path2D('M-1.2 -5.6 L1.2 -5.6 L0 -4.3 Z M-1.3 -1.6 L1.3 -1.6 L0 -2.6 Z'));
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

/**
 * The bronze serpent coiled into a ring round End Turn: the small seals lie on its coils. Its head rests on its tail at
 * the top right; mushrooms glow on it at the right, away from the seals.
 */
function ring(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const size = ACTION_BAR.ring;
  const R = ACTION_BAR.arc.distance;
  return plate(scene, 'ui_ring', size, size, (c) => {
    const body = 9;
    // Shadow, the coil, a lit edge, scales.
    c.strokeStyle = 'rgba(0,0,0,0.55)';
    c.lineWidth = body + 2;
    c.beginPath();
    c.arc(0, 1.2, R, 0, Math.PI * 2);
    c.stroke();
    const bronze = c.createRadialGradient(0, 0, R - body / 2, 0, 0, R + body / 2);
    bronze.addColorStop(0, '#3a1f0e');
    bronze.addColorStop(0.45, '#9a5a24');
    bronze.addColorStop(0.75, '#f0c36e');
    bronze.addColorStop(1, '#5a3214');
    c.strokeStyle = bronze;
    c.lineWidth = body;
    c.beginPath();
    c.arc(0, 0, R, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = 'rgba(40,18,6,0.7)';
    c.lineWidth = 0.35;
    for (let a = 0; a < Math.PI * 2; a += 0.085) {
      c.beginPath();
      c.arc(Math.cos(a) * R, Math.sin(a) * R, body * 0.3, a + 0.3, a + Math.PI - 0.3);
      c.stroke();
    }
    // A carved fret along its back.
    c.strokeStyle = gilt(c, -R, R);
    c.lineWidth = 0.4;
    c.beginPath();
    c.arc(0, 0, R + body * 0.32, 0, Math.PI * 2);
    c.stroke();
    // Head at the top right, resting on its tail.
    const a = -Math.PI / 4;
    c.save();
    c.translate(Math.cos(a) * R, Math.sin(a) * R);
    c.rotate(a + Math.PI / 2);
    const head = c.createLinearGradient(-5, 0, 5, 0);
    head.addColorStop(0, '#f5cf80');
    head.addColorStop(1, '#5a3214');
    c.fillStyle = head;
    c.fill(new Path2D('M-5.5 2 C-6 -4 -3 -9 0 -9.5 C3 -9 6 -4 5.5 2 Z'));
    c.fillStyle = '#6b3a16';
    c.fill(new Path2D('M-4 -3 L-7.5 -8 L-2.5 -4.5 Z M4 -3 L7.5 -8 L2.5 -4.5 Z'));
    c.shadowColor = GLOW;
    c.shadowBlur = 2.5;
    c.fillStyle = GLOW;
    c.beginPath();
    c.arc(-2.2, -4.5, 0.9, 0, Math.PI * 2);
    c.arc(2.2, -4.5, 0.9, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // Mushrooms on the coil at the right, away from the seals.
    for (const [deg, s] of [
      [16, 1.5],
      [24, 1.1],
      [9, 0.9],
    ] as const) {
      const m = (deg * Math.PI) / 180;
      mushroom(c, Math.cos(m) * (R - 3), Math.sin(m) * (R - 3), s);
    }
  });
}

/** A seal's name, just outside it, on the side away from End Turn. */
function outwardLabel(scene: Phaser.Scene, words: string, radius: number, angle: number): Phaser.GameObjects.Text {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const out = radius + ACTION_BAR.labelGap;
  return scene.add
    .text(cos * out, sin * out, words, { fontFamily: FONT.text, fontSize: '8px', color: '#efe0c2', stroke: '#05090a', strokeThickness: 2 })
    .setOrigin(cos < -0.35 ? 1 : cos > 0.35 ? 0 : 0.5, sin < -0.35 ? 1 : sin > 0.35 ? 0 : 0.5);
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
