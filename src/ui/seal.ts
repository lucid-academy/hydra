// Round seals: the look of the map's buttons and the head counter (GAME_DESIGN.md §13, Piotr 2026-12-23: a round UI,
// like an ancient seal). A dark socket, teal enamel, a gilt rim and a band of stepped frets, as cut into old stone.
// Drawn in code until Astra's art comes (docs/ART_PROMPTS_UI.md); `plate` then shows the art under the same key.

import * as Phaser from 'phaser';
import { playCue } from '../audio/SoundBoard';
import { gilt, plate } from './metalwork';

type Ink = CanvasRenderingContext2D;

export const SEAL_COLORS = { icon: '#f6dc9c', glow: '#c6e04a' } as const;

/** Paints a seal of radius r round (0, 0); `band`: the ring of stepped frets (big seals). */
export function paintSeal(c: Ink, r: number, band = r >= 18): void {
  c.fillStyle = '#05090a';
  c.beginPath();
  c.arc(0, 0.7, r + 1.5, 0, Math.PI * 2);
  c.fill();
  const enamel = c.createRadialGradient(-r * 0.25, -r * 0.3, 1, 0, 0, r);
  enamel.addColorStop(0, '#2c6a5f');
  enamel.addColorStop(0.55, '#123937');
  enamel.addColorStop(1, '#061415');
  c.fillStyle = enamel;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  const gold = gilt(c, -r, r);
  c.strokeStyle = gold;
  c.lineWidth = r >= 18 ? 1.6 : 1.3;
  c.stroke();
  const inner = band ? r - 5 : r - 2.1;
  if (band) {
    // A band of stepped frets (greca), as round old seals and temple friezes have.
    c.fillStyle = '#2a1a0c';
    c.beginPath();
    c.arc(0, 0, r - 0.8, 0, Math.PI * 2);
    c.arc(0, 0, inner, 0, Math.PI * 2, true);
    c.fill();
    c.strokeStyle = gold;
    c.lineWidth = 0.55;
    const steps = Math.round(r * 0.9);
    for (let i = 0; i < steps; i++) {
      c.save();
      c.rotate((i / steps) * Math.PI * 2);
      const top = -r + 1.3;
      const bottom = -inner - 0.5;
      const w = ((Math.PI * 2 * (r - 2.5)) / steps) * 0.42;
      c.beginPath();
      c.moveTo(-w, bottom);
      c.lineTo(-w, top);
      c.lineTo(w, top);
      c.lineTo(w, (top + bottom) / 2);
      c.lineTo(0, (top + bottom) / 2);
      c.stroke();
      c.restore();
    }
  } else {
    c.fillStyle = '#b98a4c';
    const notches = 12;
    for (let i = 0; i < notches; i++) {
      c.save();
      c.rotate((i / notches) * Math.PI * 2);
      c.beginPath();
      c.moveTo(-0.9, -r + 0.7);
      c.quadraticCurveTo(0, -r + 2.2, 0.9, -r + 0.7);
      c.fill();
      c.restore();
    }
  }
  c.strokeStyle = gold;
  c.lineWidth = 0.35;
  c.beginPath();
  c.arc(0, 0, inner, 0, Math.PI * 2);
  c.stroke();
}

/** Glowing gold strokes for a seal's icon: call `draw` with the style set, scaled from a 13-unit seal. */
export function paintIcon(c: Ink, r: number, draw: (c: Ink) => void): void {
  c.save();
  c.scale(r / 13, r / 13);
  c.shadowColor = SEAL_COLORS.glow;
  c.shadowBlur = 3;
  c.strokeStyle = SEAL_COLORS.icon;
  c.fillStyle = SEAL_COLORS.icon;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  draw(c);
  c.restore();
}

/** A small round button of the HUD (Menu, the map's zoom): a seal with a glowing icon, and a hover hint. */
export class SealButton extends Phaser.GameObjects.Container {
  private readonly disc: Phaser.GameObjects.Image;
  private readonly restScale: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly radius: number,
    icon: { key: string; draw: (c: Ink) => void },
    onPress: () => void,
    onHover?: (over: boolean) => void,
  ) {
    super(scene, x, y);
    this.disc = this.sealImage(icon);
    this.restScale = this.disc.scaleX;
    this.add(this.disc);
    this.setSize(radius * 2, radius * 2);
    this.disc.on('pointerdown', () => this.disc.setScale(this.restScale * 0.92));
    this.disc.on('pointerout', () => {
      this.disc.setScale(this.restScale);
      onHover?.(false);
    });
    this.disc.on('pointerover', () => onHover?.(true));
    this.disc.on('pointerup', () => {
      this.disc.setScale(this.restScale);
      playCue(scene, 'ui', 'seal');
      onPress();
    });
    scene.add.existing(this);
  }

  /** Shows another icon (e.g. zoom in, then zoom out). */
  setIcon(icon: { key: string; draw: (c: Ink) => void }): this {
    const fresh = this.sealImage(icon);
    this.disc.setTexture(fresh.texture.key);
    fresh.destroy();
    return this;
  }

  private sealImage(icon: { key: string; draw: (c: Ink) => void }): Phaser.GameObjects.Image {
    const r = this.radius;
    const size = r * 2 + 6;
    const image = plate(this.scene, icon.key, size, size, (c) => {
      paintSeal(c, r);
      paintIcon(c, r, icon.draw);
    });
    if (!this.disc) {
      image.setInteractive({ useHandCursor: true, hitArea: new Phaser.Geom.Circle(image.width / 2, image.height / 2, image.width / 2), hitAreaCallback: Phaser.Geom.Circle.Contains });
    }
    return image;
  }
}

/** Icons of the small seals, drawn for a 13-unit seal. */
export const SEAL_ICONS = {
  menu: (c: Ink) => {
    c.lineWidth = 1.5;
    for (const y of [-3.6, 0, 3.6]) {
      c.beginPath();
      c.moveTo(-5, y);
      c.lineTo(5, y);
      c.stroke();
    }
  },
  zoomIn: (c: Ink) => magnifier(c, true),
  zoomOut: (c: Ink) => magnifier(c, false),
  /** Four corners pointing out: full screen. */
  fullscreen: (c: Ink) => {
    c.lineWidth = 1.4;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      c.beginPath();
      c.moveTo(sx * 5.5, sy * 1.5);
      c.lineTo(sx * 5.5, sy * 5.5);
      c.lineTo(sx * 1.5, sy * 5.5);
      c.stroke();
    }
  },
  /** A branching tree: the talent trees (the Meditate seal already has the spiral). */
  talents: (c: Ink) => {
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(0, 5.5);
    c.lineTo(0, -1);
    c.moveTo(0, 2);
    c.lineTo(-4, -2.5);
    c.moveTo(0, 2);
    c.lineTo(4, -2.5);
    c.moveTo(0, -1);
    c.lineTo(0, -4.5);
    c.stroke();
    for (const [x, y] of [[-4, -3.2], [4, -3.2], [0, -5]] as const) {
      c.beginPath();
      c.arc(x, y, 1.3, 0, Math.PI * 2);
      c.fill();
    }
  },
};

function magnifier(c: Ink, plus: boolean): void {
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(-1.2, -1.2, 4.6, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(2.4, 2.4);
  c.lineTo(6, 6);
  c.stroke();
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(-3.4, -1.2);
  c.lineTo(1, -1.2);
  if (plus) {
    c.moveTo(-1.2, -3.4);
    c.lineTo(-1.2, 1);
  }
  c.stroke();
}
