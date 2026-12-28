// An illustrated event opens as a scene: its picture across the whole screen with living light (eventScenes.json),
// the event's name under it, then after a few seconds or a tap it fades and the event page opens.
// Only the look: the run is not touched.

import * as Phaser from 'phaser';
import { SCREEN } from '../scaling';
import { FONT } from './fonts';
import { compile } from '../scenes/depthMotion';
import type { EventScenesData } from '../data/schemas';

const NIGHT = 0x02080a;
const shadow = { color: '#020908', blur: 5, offsetY: 1, fill: true, stroke: true };

export interface EventSceneView {
  key: string;
  name: string;
  /** "Added to the Book of Places", or null when the book already had it. */
  added: string | null;
}

/** Shows the scene and calls `done` once it has faded out. Returns a function that ends it at once. */
export function playEventScene(scene: Phaser.Scene, data: EventScenesData, view: EventSceneView, motion: boolean, done: () => void): () => void {
  const { width, height } = SCREEN;
  const layer = scene.add.container(0, 0).setDepth(95).setScrollFactor(0).setAlpha(0);
  const backdrop = scene.add.rectangle(0, 0, width, height, NIGHT).setOrigin(0).setInteractive();
  layer.add(backdrop);

  const picture = scene.add.image(0, 0, view.key).setOrigin(0);
  const source = picture.frame;
  // Layout units per pixel of the picture file: the picture fills the width.
  const scale = width / source.realWidth;
  const top = 34;
  const art = scene.add.container(width / 2, top);
  picture.setPosition(-source.realWidth / 2, 0);
  art.setScale(scale);
  art.add(picture);
  const effects = data.scenes[view.key];
  let ink: Phaser.GameObjects.Graphics | null = null;
  if (effects) {
    // Effects are measured in pixels of the file; the frame may count a 2x file as half as many units.
    const filePixels = (picture.texture.getSourceImage() as HTMLImageElement).width / source.realWidth;
    ink = scene.add.graphics().setPosition(-source.realWidth / 2, 0).setScale(1 / filePixels).setBlendMode(Phaser.BlendModes.ADD);
    art.add(ink);
  }
  layer.add(art);
  // Soft edges into the night, top and bottom.
  const pictureHeight = source.realHeight * scale;
  const fade = scene.add.graphics();
  fade.fillGradientStyle(NIGHT, NIGHT, NIGHT, NIGHT, 0, 0, 1, 1).fillRect(0, top + pictureHeight - 40, width, 41);
  fade.fillGradientStyle(NIGHT, NIGHT, NIGHT, NIGHT, 1, 1, 0, 0).fillRect(0, top - 1, width, 24);
  // The slow zoom pushes the picture's lower edge down a little: keep it under the night.
  fade.fillStyle(NIGHT, 1).fillRect(0, top + pictureHeight, width, 14);
  layer.add(fade);

  const title = scene.add.text(width / 2, top + pictureHeight + 22, view.name, {
    fontFamily: FONT.title, fontSize: '24px', color: '#ffe3a2', stroke: '#21150a', strokeThickness: 2, shadow, align: 'center',
  }).setOrigin(0.5);
  layer.add(title);
  if (view.added) {
    layer.add(scene.add.text(width / 2, top + pictureHeight + 50, view.added, { fontFamily: FONT.text, fontSize: '9px', color: '#e3b763', shadow }).setOrigin(0.5));
  }
  const hint = scene.add.text(width / 2, height - 14, data.texts.tapToGo, { fontFamily: FONT.text, fontSize: '8px', color: '#8a9890' }).setOrigin(0.5).setAlpha(0);
  layer.add(hint);

  const draw = effects ? compile(effects) : null;
  let frame = 0;
  let elapsed = 0;
  const tick = (_time: number, delta: number): void => {
    if (!draw || !ink) return;
    elapsed += delta;
    const next = Math.floor(elapsed / 100);
    if (next === frame && frame > 0) return;
    frame = next;
    ink.clear();
    draw(ink, frame);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  tick(0, 0);

  scene.tweens.add({ targets: layer, alpha: 1, duration: motion ? 450 : 1 });
  if (motion) scene.tweens.add({ targets: art, scale: scale * 1.04, duration: data.holdMs + 1500, ease: 'Sine.easeOut' });
  scene.tweens.add({ targets: hint, alpha: 1, delay: 1200, duration: 600 });

  let ending = false;
  const finish = (): void => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, tick);
    layer.destroy();
    done();
  };
  const end = (): void => {
    if (ending) return;
    ending = true;
    timer.remove();
    if (!motion) return finish();
    scene.tweens.add({ targets: layer, alpha: 0, duration: 350, onComplete: finish });
  };
  const timer = scene.time.delayedCall(data.holdMs, end);
  backdrop.on('pointerdown', end);
  const key = (event: KeyboardEvent): void => {
    if (event.key === ' ' || event.key === 'Enter' || event.key === 'Escape') end();
  };
  scene.input.keyboard?.on('keydown', key);
  layer.once(Phaser.GameObjects.Events.DESTROY, () => scene.input.keyboard?.off('keydown', key));
  return end;
}
