// The painting stays intact. The gold lettering, serpent's eye and enamel are drawn once, after the book fonts load.
import * as Phaser from 'phaser';
import { playCue } from '../audio/SoundBoard';
import { SCREEN } from '../scaling';
import { FONT, inCapitals } from '../ui/fonts';
import { enamelPanel, grecaBand } from '../ui/frieze';
import { gilt, plate } from '../ui/metalwork';
import { makeSoftTextures, LIGHT_TEXTURE } from './mapLight';
import { animateCover } from './titleMotion';

type Ink = CanvasRenderingContext2D;
const SKY_X = 438;
const MENU_Y = 319;

function lettering(c: Ink, title: string): void {
  c.font = '63px ' + FONT.title;
  c.textAlign = 'center';
  c.letterSpacing = '3px';
  c.translate(1.5, 0);
  const bounds = c.measureText(title);
  const y = (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2;
  c.lineJoin = 'round';
  c.shadowColor = '#04090b';
  c.shadowBlur = 20;
  c.shadowOffsetY = 9;
  c.strokeStyle = '#140e09';
  c.lineWidth = 3;
  c.strokeText(title, 0, y + 1, 226);
  c.shadowColor = 'transparent';
  c.lineWidth = 1.5;
  c.strokeStyle = '#673510';
  c.strokeText(title, 0, y + 1, 226);
  c.lineWidth = 0.75;
  c.strokeStyle = '#ffedb3';
  c.strokeText(title, 0, y - 0.25, 226);
  c.fillStyle = gilt(c, -21, 21);
  c.fillText(title, 0, y, 226);

  // The pupil sits on the same centre line as the two swept-back horns.
  c.translate(-1.5, 33);
  serpentEye(c);
}

/** The same small gilt mark separates the title from its line on a discovery. */
export function discoverySeal(scene: Phaser.Scene): Phaser.GameObjects.Image {
  return plate(scene, 'discovery_eye', 220, 14, serpentEye);
}

function serpentEye(c: Ink): void {
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    c.fillStyle = gilt(c, -4, 4);
    c.fill(new Path2D('M8 0 Q15 -5 27 -3 Q19 -3 13 0 Q19 3 32 2 Q18 6 8 0 M16 0 L87 -0.5 L107 0 L87 0.5 Z M5 -2 L10 -6 L8 -2 Z'));
    c.restore();
  }
  c.fill(new Path2D('M-9 0 Q0 -8 9 0 Q0 8 -9 0'));
  c.fillStyle = '#180f08';
  c.fill(new Path2D('M-7 0 Q0 -6 7 0 Q0 6 -7 0'));
  c.fillStyle = '#ffb338';
  c.fill(new Path2D('M0 -3 Q5 0 0 3 Q-5 0 0 -3 M0 -2.7 Q-1.6 0 0 2.7 Q1.6 0 0 -2.7'));
}

const shadow = { color: '#020908', blur: 5, offsetY: 1, fill: true, stroke: true };

export function titleArt(scene: Phaser.Scene, title: string, subtitle: string): void {
  const { width, height } = SCREEN;
  const cover = scene.add.image(width / 2, height / 2, 'title_illustration');
  cover.setScale(Math.max(width / cover.width, height / cover.height));
  makeSoftTextures(scene);
  animateCover(scene, cover);
  // Shade only the strip behind the menu and the clouds behind the subtitle. Keep the sunset bright.
  scene.add.image(SKY_X, 83, LIGHT_TEXTURE).setDisplaySize(307, 112).setTint(0x030907).setAlpha(0.75);
  scene.add.image(width / 2, 344, LIGHT_TEXTURE).setDisplaySize(1020, 174).setTint(0x020908).setAlpha(0.95);
  plate(scene, 'title_gold', 260, 96, c => lettering(c, inCapitals(title))).setPosition(SKY_X, 49);
  scene.add.text(SKY_X, 96, subtitle, {
    fontFamily: FONT.story, fontStyle: 'italic', fontSize: '13px', color: '#fff2d6', stroke: '#191510', strokeThickness: 1, shadow,
  }).setOrigin(0.5);
}

export function titleButton(scene: Phaser.Scene, x: number, label: string, primary: boolean, press: () => void): { x: number; y: number } {
  // The menu's seal style (Piotr 2026-12-23): an enamel tablet in a gilt edge; the main button has a band of frets.
  const face = enamelPanel(scene, primary ? 'title_primary_tablet' : 'title_secondary_tablet', 164, 34, primary);
  face.setPosition(x, MENU_Y).setInteractive({ useHandCursor: true });
  if (primary) grecaBand(scene, x - 44, MENU_Y + 10, 88, 2.5);
  const caption = scene.add.text(x, MENU_Y, label, {
    fontFamily: FONT.title, fontSize: primary ? '17px' : '13px', color: primary ? '#fff1c9' : '#efdcb8', shadow,
  }).setOrigin(0.5);
  face.on('pointerover', () => caption.setColor('#ffffff'));
  face.on('pointerdown', () => face.setTint(0xbababa));
  face.on('pointerout', () => {
    face.clearTint();
    caption.setColor(primary ? '#fff1c9' : '#efdcb8');
  });
  face.on('pointerup', () => {
    face.clearTint();
    playCue(scene, 'ui', 'button');
    press();
  });
  return { x, y: MENU_Y };
}
