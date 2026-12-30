// The mark of a quest on the map (quests.json): a small wax seal on two ribbon ends, floating over the site of a step
// that waits for her, like the sign over a Seer's Hut in Heroes. Drawn in code until a painted file takes its key
// in the manifest (docs/ASSETS.md, map_quest_seal); drawn in the map's own density, so it stays sharp at every zoom.

import type { PlaceholderDrawer } from './drawing';
import { artDensity } from './density';

export const drawQuestSeal: PlaceholderDrawer = (scene, key, width, height) => {
  const density = artDensity(key);
  const texture = scene.textures.createCanvas(key, width * density, height * density)!;
  const c = texture.context;
  c.scale(density, density);
  const cx = width / 2;
  const cy = 4.3;
  // Two ribbon ends hanging below the wax, notched at the tips.
  const ribbon = (x0: number, x1: number, tip: number) => {
    c.beginPath();
    c.moveTo(x0, cy + 1);
    c.lineTo(x0 + tip, height - 0.3);
    c.lineTo(x0 + tip + 0.9, height - 1.4);
    c.lineTo(x1 + tip, height - 0.2);
    c.lineTo(x1, cy + 1.5);
    c.closePath();
    c.fillStyle = 'rgba(8,6,4,0.85)';
    c.fill();
    c.fillStyle = '#7d2a20';
    c.save();
    c.translate(0.25, -0.1);
    c.scale(0.94, 0.97);
    c.fill();
    c.restore();
  };
  ribbon(2.4, 4.4, -0.9);
  ribbon(4.6, 6.6, 0.9);
  // The wax: a dark edge, then a rounded, slightly uneven disc lit from the upper left.
  c.fillStyle = 'rgba(8,6,4,0.9)';
  c.beginPath();
  c.arc(cx, cy, 4.2, 0, Math.PI * 2);
  c.fill();
  const wax = c.createRadialGradient(cx - 1.3, cy - 1.4, 0.4, cx, cy, 3.8);
  wax.addColorStop(0, '#e2735c');
  wax.addColorStop(0.55, '#b43c2c');
  wax.addColorStop(1, '#6e1c14');
  c.fillStyle = wax;
  c.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 3.6 + (i % 3 === 0 ? 0.25 : 0);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
  c.fill();
  // Pressed into it: a coil, the sign of a promise still open.
  c.strokeStyle = '#f3b39a';
  c.lineWidth = 0.55;
  c.lineCap = 'round';
  c.beginPath();
  for (let t = 0; t <= 1; t += 0.04) {
    const a = t * Math.PI * 3.4;
    const r = 0.4 + t * 2.1;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (t === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
  texture.refresh();
  // As useDensity (scenes/view.ts) does for loaded pictures; inlined, so the tests can load this file without Phaser.
  for (const source of texture.source) source.resolution = density;
  texture.get().setTrim(width, height, 0, 0, width, height);
};
