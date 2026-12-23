// Soft edges for flat ground patches (2026-12-23, Piotr: some pictures stand out instead of sitting in the ground).
// A patch picture is painted with its own bit of floor round it, and its hard outline reads as a sticker on the
// map's ground. This fades each frame's alpha towards its outline, so the patch melts into whatever floor it is on.
// Pure: works on raw RGBA pixels, no Phaser.

/**
 * Fades the alpha of an RGBA picture towards the outline of its opaque shape. `reach` is how many pixels in from
 * the outline the fade takes; a pixel that far in or further keeps its alpha. Frames (cells of `cellWidth` ×
 * `cellHeight`) are treated apart, so a sheet's neighbours never touch.
 */
export function featherEdges(rgba: Uint8ClampedArray, width: number, height: number, reach: number, cellWidth = width, cellHeight = height): void {
  const inf = 1e9;
  const dist = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) dist[i] = rgba[i * 4 + 3]! >= 128 ? inf : 0;
  const cellOf = (x: number, y: number) => Math.floor(x / cellWidth) + Math.floor(y / cellHeight) * 1e5;
  const d1 = 1;
  const d2 = Math.SQRT2;
  const relax = (x: number, y: number, nx: number, ny: number, step: number) => {
    // Outside the picture or across a cell's border counts as transparent.
    const outside = nx < 0 || ny < 0 || nx >= width || ny >= height || cellOf(nx, ny) !== cellOf(x, y);
    const nd = (outside ? 0 : dist[ny * width + nx]!) + step;
    const i = y * width + x;
    if (nd < dist[i]!) dist[i] = nd;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (dist[y * width + x] === 0) continue;
      relax(x, y, x - 1, y, d1);
      relax(x, y, x, y - 1, d1);
      relax(x, y, x - 1, y - 1, d2);
      relax(x, y, x + 1, y - 1, d2);
    }
  }
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      if (dist[y * width + x] === 0) continue;
      relax(x, y, x + 1, y, d1);
      relax(x, y, x, y + 1, d1);
      relax(x, y, x + 1, y + 1, d2);
      relax(x, y, x - 1, y + 1, d2);
    }
  }
  for (let i = 0; i < width * height; i++) {
    const d = dist[i]!;
    if (d === 0 || d >= reach) continue;
    const t = d / reach;
    rgba[i * 4 + 3] = Math.round(rgba[i * 4 + 3]! * t * t * (3 - 2 * t));
  }
}
