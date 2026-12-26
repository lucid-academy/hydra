import type * as Phaser from 'phaser';
import { getContext } from './context';
import { framesOf } from './mapScenery';

/** Camp figures keep the same box and footing as their still on the map. */
export function setCampMotion(image: Phaser.GameObjects.Image, phase: number): void {
  const still = image.texture.key;
  if (!still.startsWith('map_cultists')) return;
  const strip = still + '_idle';
  const count = framesOf(image.scene, getContext(image.scene).data, strip);
  if (count < 2) return;

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let frame = phase % count;
  const timer = image.scene.time.addEvent({
    delay: 250, loop: true,
    callback: () => {
      if (!image.visible || image.cameraFilter) return;
      frame = (frame + 1) % count;
      image.setFrame(frame);
    },
  });
  const sync = () => {
    timer.paused = reduced?.matches ?? false;
    if (timer.paused) image.setTexture(still);
    else image.setTexture(strip, frame);
  };
  sync();
  reduced?.addEventListener('change', sync);
  image.once('destroy', () => {
    reduced?.removeEventListener('change', sync);
    timer.remove();
  });
}
