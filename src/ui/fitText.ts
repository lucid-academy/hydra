// A one-line text set a little smaller when it is wider than the room it has: a wider font (Cinzel's capitals),
// or a longer name in the data. Used where a label sits in a fixed space, such as a button.
import type * as Phaser from 'phaser';

/** Sets the text at `size` pixels, or as much smaller as it takes to be at most `width` wide. */
export function fitWidth(text: Phaser.GameObjects.Text, width: number, size: number): Phaser.GameObjects.Text {
  if (text.style.fontSize !== `${size}px`) text.setFontSize(`${size}px`);
  if (text.width > width) text.setFontSize(`${((size * width) / text.width).toFixed(2)}px`);
  return text;
}
