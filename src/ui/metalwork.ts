import type * as Phaser from 'phaser';

type Ink = CanvasRenderingContext2D;

/** Plates drawn here (the rest under a plate's key is art from the manifest). */
const drawn = new Set<string>();

/**
 * A small, smooth picture drawn in code, reused on returning from the Book of Lineages. When the manifest has art
 * under the same key (e.g. ui_seal_endTurn from Astra), that art is shown instead, at the same size.
 */
export function plate(scene: Phaser.Scene, key: string, width: number, height: number, paint: (c: Ink) => void): Phaser.GameObjects.Image {
  const scale = 4;
  if (scene.textures.exists(key) && !drawn.has(key)) return scene.add.image(0, 0, key).setDisplaySize(width, height);
  if (!scene.textures.exists(key)) {
    drawn.add(key);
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

export function gilt(c: Ink, top: number, bottom: number): CanvasGradient {
  const gold = c.createLinearGradient(0, top, 0, bottom);
  gold.addColorStop(0, '#fff3bf');
  gold.addColorStop(0.35, '#f3c477');
  gold.addColorStop(0.58, '#ae6528');
  gold.addColorStop(0.84, '#efbc67');
  gold.addColorStop(1, '#ffe4a3');
  return gold;
}


/** Small brass fittings share the bevel and enamel colours of the cover. */
export function bezel(scene: Phaser.Scene, width: number, height: number, primary: boolean): Phaser.GameObjects.Image {
  return plate(scene, `hud_bezel_${width}_${height}_${primary}`, width, height, c => {
    const x = width / 2 - 1;
    const y = height / 2 - 1;
    const cut = Math.min(5, y * 0.43);
    const edge = new Path2D(`M${cut-x} ${-y} H${x-cut} L${x} ${cut-y} V${y-cut} L${x-cut} ${y} H${cut-x} L${-x} ${y-cut} V${cut-y} Z`);
    const face = c.createLinearGradient(0, -y, 0, y);
    face.addColorStop(0, primary ? '#28635b' : '#203332');
    face.addColorStop(0.5, primary ? '#123937' : '#101b1c');
    face.addColorStop(1, '#050e10');
    c.strokeStyle = '#090804';
    c.lineWidth = 2;
    c.stroke(edge);
    c.fillStyle = face;
    c.fill(edge);
    c.strokeStyle = primary ? gilt(c, -y, y) : '#af925e';
    c.lineWidth = primary ? 0.95 : 0.58;
    c.stroke(edge);
    if (!primary) return;
    c.scale((x - 1.65) / x, (y - 1.65) / y);
    c.lineWidth = 0.34;
    c.stroke(edge);
    c.fillStyle = c.strokeStyle;
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.fill(new Path2D('M31 0 L34 -2.4 L38 0 L34 2.4 Z M27 0 L29 -0.65 L31 0 L29 0.65 Z'));
      c.restore();
    }
  });
}

export function resourceIcon(scene: Phaser.Scene, resource: 'muck' | 'moisture' | 'bones'): Phaser.GameObjects.Image {
  return plate(scene, 'counter_' + resource, 15, 14, c => {
    if (resource === 'muck') {
      c.drawImage(scene.textures.get('map_muck_rich').getSourceImage() as HTMLImageElement, -7, -3.4, 14, 7.5);
      return;
    }
    const drop = resource === 'moisture';
    const path = drop
      ? new Path2D('M0 -5.8 C-0.8 -3 -4 0 -4 1.5 A4 4 0 0 0 4 1.5 C4 -0.4 1 -3 0 -5.8 Z')
      : new Path2D('M-3.8 1.7 L1.6 -3.7 C0 -7 5 -7 4.1 -4.4 C7.2 -5 7 -0.5 3.5 -1.6 L-1.6 3.7 C-0.1 6.8 -5.2 6.9 -4.2 4.1 C-7.3 5.2 -6.9 0.4 -3.8 1.7 Z');
    const material = c.createLinearGradient(-3, -3, 3, 4);
    material.addColorStop(0, drop ? '#b9ffff' : '#fff8d9');
    material.addColorStop(0.6, drop ? '#339ec2' : '#d6c295');
    material.addColorStop(1, drop ? '#11465f' : '#835f3c');
    c.fillStyle = material;
    c.fill(path);
    c.lineWidth = 0.45;
    c.strokeStyle = drop ? '#75daff' : '#e5cda0';
    c.stroke(path);
    c.strokeStyle = '#ffffee';
    c.lineWidth = 0.82;
    c.stroke(new Path2D(drop ? 'M-1 -1 Q-3 1 -2 2.4' : 'M-3.2 2.25 L1.7 -2.7'));
  });
}
