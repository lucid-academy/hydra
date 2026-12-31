// A simple tappable text button, sized for fingers as well as the mouse.

import * as Phaser from 'phaser';
import { FONT } from './fonts';
import { fitWidth } from './fitText';
import { bezel, bezelFitting, FITTING_WIDTH } from './metalwork';
import { playCue } from '../audio/SoundBoard';

export interface ButtonStyle {
  width: number;
  height: number;
  fill: number;
  border: number;
  textColor: string;
  fontSize?: string;
  brass?: 'small' | 'primary';
}

/** Room kept between the label (or a primary button's fittings) and the button's edge. */
const EDGE = 4;
/** Gap between the label and the gilt fittings beside it. */
const FITTING_GAP = 2;
/**
 * Only a button this wide has the gilt fittings: in a narrower one a label in capitals leaves them no room, and
 * buttons of one size look alike (in the menu the wide rows have them, the half-width pairs don't).
 */
const FITTINGS_MIN_WIDTH = 120;

export class Button extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Image;
  private readonly label: Phaser.GameObjects.Text;
  /** A wide primary button's gilt diamonds either side of the label (left, right), shown only when they fit. */
  private readonly fittings: Phaser.GameObjects.Image[] = [];
  private readonly fontSize: string;
  private enabled = true;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, style: ButtonStyle, onPress: () => void) {
    super(scene, x, y);
    const primary = style.brass === 'primary';
    this.fontSize = style.fontSize ?? '11px';
    this.background = style.brass
      ? bezel(scene, style.width, style.height, primary)
      : scene.add.rectangle(0, 0, style.width, style.height, style.fill).setStrokeStyle(1, style.border);
    this.background.setInteractive({ useHandCursor: true });
    this.label = scene.add
      .text(0, 0, text, { fontFamily: primary ? FONT.title : FONT.text, fontSize: this.fontSize, color: style.textColor })
      .setOrigin(0.5);
    if (primary && style.width >= FITTINGS_MIN_WIDTH) for (const flip of [true, false]) this.fittings.push(bezelFitting(scene).setFlipX(flip));
    this.add([this.background, ...this.fittings, this.label]);
    this.setSize(style.width, style.height);
    this.fit();

    this.background.on('pointerdown', () => this.background.setAlpha(0.7));
    this.background.on('pointerout', () => this.background.setAlpha(1));
    this.background.on('pointerup', () => {
      this.background.setAlpha(1);
      if (!this.enabled) return;
      playCue(scene, 'ui', 'button');
      onPress();
    });
    scene.add.existing(this);
  }

  setLabel(text: string): this {
    if (text === this.label.text) return this;
    this.label.setText(text);
    this.fit();
    return this;
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.setAlpha(enabled ? 1 : 0.4);
    return this;
  }

  /**
   * Keeps the label inside the button whatever the font: a label too long for it is set a little smaller, and the
   * gilt fittings stand just outside the label, or are left off when there is no room for them.
   */
  private fit(): void {
    fitWidth(this.label, this.width - 2 * EDGE, parseFloat(this.fontSize));
    const x = this.label.width / 2 + FITTING_GAP + FITTING_WIDTH / 2;
    const fits = x + FITTING_WIDTH / 2 <= this.width / 2 - EDGE;
    this.fittings.forEach((fitting, i) => fitting.setVisible(fits).setX(i === 0 ? -x : x));
  }
}
