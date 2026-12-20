// The painting stays intact. The gold lettering, serpent's eye and enamel are drawn once, after the book fonts load.
import * as Phaser from 'phaser';
import { playCue } from '../audio/SoundBoard';
import { SCREEN } from '../scaling';
import { FONT } from '../ui/fonts';
import { makeSoftTextures, LIGHT_TEXTURE } from './mapLight';
import { animateCover } from './titleMotion';

type Ink = CanvasRenderingContext2D;
const SKY_X = 438;
const MENU_Y = 319;

/** Reuse the same small, smooth textures on returning from the Book of Lineages. */
function plate(scene: Phaser.Scene, key: string, width: number, height: number, paint: (c: Ink) => void): Phaser.GameObjects.Image {
  const scale = 4;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, width * scale, height * scale)!;
    const c = texture.context;
    c.save();
    c.scale(scale, scale);
    c.translate(width / 2, height / 2);
    paint(c);
    c.restore();
    texture.refresh();
    texture.setSmoothPixelArt(false);
  }
  return scene.add.image(0, 0, key).setScale(1 / scale);
}

function gilt(c: Ink, top: number, bottom: number): CanvasGradient {
  const gold = c.createLinearGradient(0, top, 0, bottom);
  gold.addColorStop(0, '#fff3bf');
  gold.addColorStop(0.35, '#f3c477');
  gold.addColorStop(0.58, '#ae6528');
  gold.addColorStop(0.84, '#efbc67');
  gold.addColorStop(1, '#ffe4a3');
  return gold;
}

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
  plate(scene, 'title_gold', 260, 96, c => lettering(c, title)).setPosition(SKY_X, 49);
  scene.add.text(SKY_X, 96, subtitle, {
    fontFamily: FONT.story, fontStyle: 'italic', fontSize: '13px', color: '#fff2d6', stroke: '#191510', strokeThickness: 1, shadow,
  }).setOrigin(0.5);
}

function enamel(c: Ink, primary: boolean): void {
  const face = c.createLinearGradient(0, -16, 0, 16);
  face.addColorStop(0, primary ? '#28635b' : '#263332');
  face.addColorStop(0.45, primary ? '#123937' : '#101b1c');
  face.addColorStop(1, '#050e10');
  const edge = new Path2D('M-70 -15 H70 L75 -10 V-5 L80 0 L75 5 V10 L70 15 H-70 L-75 10 V5 L-80 0 L-75 -5 V-10 Z');
  c.strokeStyle = '#070704';
  c.lineWidth = 3;
  c.stroke(edge);
  c.fillStyle = face;
  c.fill(edge);
  c.strokeStyle = primary ? gilt(c, -15, 15) : '#a28963';
  c.lineWidth = primary ? 1.25 : 0.75;
  c.stroke(edge);
  c.scale(0.975, 0.85);
  c.lineWidth = 0.45;
  c.stroke(edge);
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    c.fillStyle = c.strokeStyle;
    c.fill(new Path2D('M69 0 L64 -4 L59 0 L64 4 Z'));
    if (primary) c.fill(new Path2D('M61 0 L54 -1 L49 0 L54 1 Z'));
    c.restore();
  }
}

export function titleButton(scene: Phaser.Scene, x: number, label: string, primary: boolean, press: () => void): { x: number; y: number } {
  const face = plate(scene, primary ? 'title_primary' : 'title_secondary', 164, 34, c => enamel(c, primary));
  face.setPosition(x, MENU_Y).setInteractive({ useHandCursor: true });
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
