// A greyed copy of a texture, made once with a canvas filter: for things that can't be used now or aren't had yet
// (the action seals, the heads the hydra lacks). Opaque on purpose (Piotr 2026-12-23: a see-through seal can't be seen).

import type * as Phaser from 'phaser';

/** Makes (once) and returns the key of `key` drawn through the CSS filter `filter`, under `key` + `suffix`. */
export function filteredCopy(scene: Phaser.Scene, key: string, filter: string, suffix: string): string {
  const copy = `${key}${suffix}`;
  if (scene.textures.exists(copy)) return copy;
  // The copy has the original's frame size (a loaded picture's source can have more pixels than its frame), so it
  // can replace it with setTexture without changing its size or its hit area.
  const original = scene.textures.get(key);
  const source = original.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const frame = original.get();
  const texture = scene.textures.createCanvas(copy, frame.width, frame.height)!;
  const c = texture.context;
  c.filter = filter;
  c.drawImage(source, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, frame.width, frame.height);
  c.filter = 'none';
  texture.refresh();
  return copy;
}

/** The grey of a seal that can't be pressed now. */
export const GREY_FILTER = 'grayscale(1) brightness(0.72) contrast(0.9)';
