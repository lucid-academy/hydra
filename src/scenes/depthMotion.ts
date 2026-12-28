// Measured in source pixels, relative to a single sprite or sheet frame. MapLife
// applies the image's origin, scale, facing, visibility and phase at 10 fps.
import type * as Phaser from 'phaser';

type Ink = Phaser.GameObjects.Graphics;
type Detail = (g: Ink, frame: number) => void;

function glow(g: Ink, x: number, y: number, r: number, colour: number, strength: number): void {
  for (let i = 7; i > 0; i--) {
    g.fillStyle(colour, strength * (0.197 - i * 0.025)).fillCircle(x, y, r * i / 7);
  }
}

// A slowly wandering pool of light and a faster, irregular flame behind the glass.
function lantern(g: Ink, f: number, x: number, y: number, size = 1): void {
  const pulse = 0.55 + 0.25 * Math.sin(f * 0.73 + x) + 0.2 * Math.sin(f * 1.97 + y);
  const reach = size * (19 + pulse * 34);
  glow(g, x, y, reach, 0xfed834, 0.4 + pulse * 0.65);
  g.fillStyle(0xfff77b, 0.75).fillRect(x - 5, y - 6, 10, 12);
  const height = 5 + Math.round(9 * pulse);
  g.fillStyle(0xffffde).fillRect(x - 2, y + 5 - height, 5, height);
  g.fillRect(x - 1 + Math.round(Math.sin(f) * 2), y + 2 - height, 3, 5);
}

function sparks(g: Ink, f: number, x: number, y: number, height: number, count = 4): void {
  for (let i = 0; i < count; i++) {
    const age = (f / (10 + i * 2) + i * 0.38) % 1;
    const dx = Math.sin(i * 5 + f * 0.29) * (4 + 8 * age) + age * 12;
    g.fillStyle(i % 2 ? 0xff9a28 : 0xffdf79, 1 - age * age)
      .fillRect(Math.round(x + dx), Math.round(y - height * age), 3, age < 0.4 ? 6 : 3);
  }
}

// A pressure jet travels out along the mouth of a pipe, loses momentum and
// turns upwards. Older wisps split and spread. Their trailing shade stays cool.
// Piotr (2026-12-26): far too much steam; pipes may steam, the Hushed horns never do (they carried the song).
const STEAM = { wisps: 8, strength: 0.6 } as const;

function steam(g: Ink, f: number, x: number, y: number, reach: number, jet = 0, strength = 1): void {
  const wind = 0.12 * reach;
  for (let i = 0; i < STEAM.wisps; i++) {
    const age = (f / 21 + i / STEAM.wisps) % 1;
    const pressure = 0.64 + 0.36 * Math.sin((f - age * 21) * 0.32);
    const drift = jet * (1 - (1 - age) ** 4) + wind * age + Math.sin(age * 8 - f * 0.35) * wind * age;
    const cx = x + Math.round(drift + Math.cos(i * 5) * age * wind);
    const cy = y - Math.round(reach * age * (jet ? 0.3 + 0.7 * age : 1));
    const r = Math.round(reach * (0.04 + age * 0.13) * (0.7 + pressure * 0.4));
    const opacity = (1 - age ** 1.6) * pressure * STEAM.strength * strength;
    g.fillStyle(0x73999b, 0.28 * opacity).fillRect(cx - r, cy - r / 2, 2 * r, r);
    g.fillStyle(0xc5e1d9, 0.45 * opacity).fillRect(cx - r + 2, cy - r, 2 * r - 2, r + 2);
    g.fillStyle(0xecfff1, 0.37 * opacity).fillRect(cx - r + 3, cy - r - 2, r, r);
  }
}

// The song leaving a Hushed horn: faint turquoise rings that open from the mouth along `angle` (radians, 0 = right,
// -PI/2 = up), grow and fade, slow as a held note. No steam, no particles: it is sound, so it barely shows.
function song(g: Ink, f: number, x: number, y: number, reach: number, angle: number): void {
  const RINGS = 3;
  for (let i = 0; i < RINGS; i++) {
    const age = (f / 34 + i / RINGS) % 1;
    const r = reach * (0.12 + 0.88 * age);
    const cx = x + Math.cos(angle) * r * 0.55;
    const cy = y + Math.sin(angle) * r * 0.55;
    const alpha = Math.sin(Math.PI * age) * 0.55;
    g.lineStyle(3, 0x9ff5e8, alpha).beginPath().arc(cx, cy, r * 0.5, angle - 0.75, angle + 0.75).strokePath();
    g.lineStyle(2, 0xe2fff9, alpha * 0.6).beginPath().arc(cx, cy, r * 0.5 - 3, angle - 0.5, angle + 0.5).strokePath();
  }
  glow(g, x, y, reach * 0.22, 0x68efe2, 0.25 + 0.15 * Math.sin(f * 0.18));
}

// Build the course once, stepping by distance instead of by vertex. Broad,
// hot surges travel downstream on a slower bed of darkening molten rock.
function stream(width: number, speed: number, ...points: [number, number][]): Detail {
  const samples: { x: number; y: number; distance: number }[] = [];
  let distance = 0;
  let next = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1]!;
    const [endX, endY] = points[i]!;
    const length = Math.hypot(endX - x, endY - y);
    while (next < distance + length) {
      const t = (next - distance) / length;
      samples.push({ x: Math.round(x + (endX - x) * t), y: Math.round(y + (endY - y) * t), distance: next });
      next += 2.5;
    }
    distance += length;
  }
  return (g, frame) => {
    for (const p of samples) {
      const wave = (p.distance - frame * speed) * 0.081;
      const heat = 0.5 + 0.37 * Math.cos(wave) + 0.13 * Math.sin(2.4 * wave);
      const size = Math.round(width * (0.67 + heat * 0.36));
      const radius = size >> 1;
      const shoulder = Math.max(1, radius - 2);
      // The yellow core narrows at the edge of a surge, exposing the orange banks.
      g.fillStyle(0xff5508, 0.28 + heat * 0.3).fillRect(p.x - radius, p.y - radius, size, size);
      g.fillStyle(heat > 0.43 ? 0xffb120 : 0xff700d, 0.9).fillRect(p.x - shoulder, p.y - shoulder, 2 * shoulder + 1, 2 * shoulder + 1);
      if (heat > 0.54) g.fillStyle(0xfff7a3, (heat - 0.54) * 2).fillRect(p.x - 1, p.y - 1, 3, 3);
    }
  };
}

function drip(g: Ink, f: number, x: number, y: number, drop: number): void {
  const age = f % 18;
  if (age <= 11) {
    const at = Math.round(y + drop * (age / 11) ** 2);
    const h = Math.min(5 + age, at - y + 3);
    g.fillStyle(0xff6103).fillRect(x - 3, at - h, 6, h + 3);
    g.fillStyle(0xffdc57).fillRect(x - 1, at - h, 3, h);
  } else {
    const spread = age - 11;
    g.fillStyle(0xffb529, 1 - spread / 7).fillRect(x - spread * 2, y + drop, spread * 4, 3);
  }
}

// Cold motes stretch as the updraft accelerates out of the shaft.
function draught(g: Ink, f: number, x: number, y: number, r: number): void {
  glow(g, x, y, r, 0x54f0ec, 0.6 + 0.35 * Math.sin(f * 0.31));
  for (let i = 0; i < 10; i++) {
    const age = (f / (19 + i) + i * 0.37) % 1;
    const dx = (Math.cos(i * 5) * 0.65 + 0.16 * Math.sin(f * 0.32 + i)) * r;
    g.fillStyle(0xc0fff8, Math.sin(Math.PI * age) * 0.9)
      .fillRect(Math.round(x + dx), Math.round(y - r * age * (1 + age)), 3, 3 + Math.round(9 * age));
  }
}

function signal(g: Ink, f: number, x: number, y: number, r: number): void {
  const pulse = 0.5 + 0.5 * Math.sin(f * 0.34);
  glow(g, x, y, r * (1 + pulse * 1.7), 0x2ceedf, 0.3 + pulse * 0.7);
  for (let i = 0; i < 8; i++) {
    const angle = f * 0.26 - i * 0.18;
    const u = Math.round(x + r * Math.cos(angle));
    const v = Math.round(y + r * Math.sin(angle));
    g.fillStyle(0xbffff6, 1 - i / 8).fillRect(u - 2, v - 2, 5, 5);
  }
}

const seam = stream(4, 3, [142, 71], [133, 87], [136, 91], [116, 117], [113, 141], [98, 154], [89, 180], [56, 191]);
const spill = stream(8, 6, [59, 99], [49, 114], [34, 128], [34, 174], [41, 183], [23, 189]);
const runoff = stream(5, 4, [133, 79], [150, 88], [152, 108], [135, 125], [136, 151], [115, 173], [95, 181], [95, 204], [75, 215]);
const steps = stream(9, 5, [175, 309], [175, 361], [191, 372], [172, 380]);
const rift = stream(6, 4, [158, 26], [146, 51], [111, 63], [93, 74], [72, 72], [48, 86]);
const vein = stream(6, 4, [105, 22], [95, 38], [126, 54], [114, 71], [103, 82], [102, 98]);
const pool = stream(11, 5, [190, 33], [209, 49], [172, 60], [138, 72], [160, 88], [144, 100]);
const trickle = stream(5, 3, [76, 35], [73, 85], [78, 111], [56, 136], [51, 160]);

const objects: Readonly<Record<string, Detail>> = {
  map_clump_songChannels_ledgeHouse(g, f) {
    song(g, f, 162, 43, 80, -0.6);
    glow(g, 113, 113, 26, 0x68efe2, 0.5 + 0.3 * Math.sin(f * 0.4));
  },
  map_clump_songChannels_brokenBridge(g, f) {
    steam(g, f, 169, 61, 72, 48);
  },
  map_clump_songChannels_mouth(g, f) {
    draught(g, f, 126, 148, 48);
  },
  map_landmark_songChannels(g, f) {
    draught(g, f, 183, 312, 66);
    glow(g, 174, 118, 36, 0xb6fff7, 0.45 + 0.4 * Math.sin(f * 0.32));
  },
  map_clump_cultMines_headframe(g, f) {
    lantern(g, f, 40, 100);
    // Warm glints on the lip of the shaft below the bucket.
    g.fillStyle(0xf6ad32, 0.45 + 0.32 * Math.sin(f * 0.4)).fillEllipse(147, 195, 40, 6);
  },
  map_clump_cultMines_scrawlwall(g, f) {
    // The draught bends the candle tips together, each wick burns unevenly.
    for (const [x, y] of [[45, 87], [171, 81], [233, 117], [35, 145], [74, 163], [162, 159]] as const) {
      const pulse = 0.54 + 0.28 * Math.sin(f * 0.89 + x) + 0.18 * Math.sin(f * 1.67 + y);
      glow(g, x, y, 16 + pulse * 25, 0xffab29, 0.42 + pulse * 0.58);
      const tip = y - Math.round(3 + 6 * pulse);
      g.fillStyle(0xffdf71).fillRect(x - 2, tip + 2, 5, y - tip);
      g.fillStyle(0xffffd6).fillRect(x - 1 + Math.round(2 * Math.sin(f * 0.63 + x / 30)), tip, 3, 5);
    }
  },
  map_clump_cultMines_dormitory(g, f) {
    lantern(g, f, 56, 98);
    lantern(g, f + 6, 237, 102, 0.8);
    glow(g, 150, 192, 38 + 12 * Math.sin(f * 1.6), 0xff9c18, 1);
    sparks(g, f, 148, 193, 60);
  },
  map_landmark_cultMines(g, f) {
    lantern(g, f, 148, 91, 0.85);
    // A gust passes down the spiral. The lamps get smaller on each level.
    let delay = 0;
    for (const [x, y, size] of [
      [282, 153, 7], [146, 130, 7], [64, 164, 7], [40, 216, 8], [257, 291, 8],
      [287, 247, 6], [147, 181, 6], [94, 210, 6], [105, 277, 5], [199, 228, 5], [140, 247, 4],
    ] as const) {
      const light = 0.5 + 0.36 * Math.sin(f * 0.38 - delay) + 0.14 * Math.sin(f * 1.35 + x);
      glow(g, x, y, size * (2 + 3 * light), 0xffc329, 0.26 + light * 0.74);
      g.fillStyle(0xfffec4, light).fillRect(x - (size >> 1), y - 3, size, 6);
      delay += 0.72;
    }
  },
  map_clump_ashVeins_spires(g, f) {
    seam(g, f);
    sparks(g, f, 76, 186, 66);
    steam(g, f + 9, 185, 199, 61);
  },
  map_clump_ashVeins_vents(g, f) {
    // Let the smaller sulphur vents breathe in turn, leaving the hot centre clear.
    for (const [x, y, delay] of [[78, 95, 0], [218, 139, 21], [49, 162, 42]] as const) {
      const breath = Math.cos((f + delay) * 2 * Math.PI / 63);
      if (breath > 0) steam(g, f + delay, x, y, 48, 0, breath);
    }
    sparks(g, f, 149, 121, 82);
  },
  map_clump_ashVeins_buriedPipes(g, f) {
    song(g, f, 221, 40, 90, -0.7);
    signal(g, f, 104, 120, 10);
    sparks(g, f + 4, 131, 203, 54, 2);
  },
  map_landmark_ashVeins(g, f) {
    steam(g, f, 202, 158, 116);
    glow(g, 254, 226, 47, 0xff4116, 0.5 + 0.4 * Math.sin(f * 0.35));
    sparks(g, f, 255, 233, 89);
  },
  map_clump_hiveCathedrals_melted(g, f) {
    spill(g, f);
    runoff(g, f);
    drip(g, f, 194, 44, 58);
    glow(g, 35, 178, 45 + Math.sin(f * 0.5) * 13, 0xff6419, 0.94);
    sparks(g, f, 32, 181, 74);
    steam(g, f + 7, 208, 64, 77, 17);
  },
  map_clump_hiveCathedrals_spires(g, f) {
    drip(g, f, 63, 117, 69);
    drip(g, f + 8, 167, 89, 39);
    drip(g, f + 12, 208, 115, 34);
    sparks(g, f, 112, 208, 104);
    glow(g, 158, 198, 41, 0xff6611, 0.7 + Math.sin(f * 0.47) * 0.3);
  },
  map_clump_hiveCathedrals_nursery(g, f) {
    for (const [x, y] of [[68, 144], [143, 87], [194, 167]] as const) {
      glow(g, x, y, 44, 0xffae22, 0.5 + 0.5 * Math.sin(f * 0.31 + x));
    }
    drip(g, f, 149, 157, 21);
    sparks(g, f, 60, 179, 52);
  },
  map_landmark_hiveCathedrals(g, f) {
    steps(g, f);
    sparks(g, f, 174, 368, 120, 8);
    drip(g, f, 43, 276, 64);
    drip(g, f + 8, 290, 216, 79);
    glow(g, 172, 181, 76, 0xffbc41, 0.62 + 0.34 * Math.sin(f * 0.35));
  },
  map_clump_hushedRuins_organ(g, f) {
    song(g, f, 85, 55, 90, -2.3);
    song(g, f + 12, 188, 87, 75, -0.6);
    song(g, f + 22, 130, 9, 60, -Math.PI / 2);
  },
  map_clump_hushedRuins_aqueduct(g, f) {
    steam(g, f, 164, 71, 88, 85);
  },
  map_clump_hushedRuins_houses(g, f) {
    signal(g, f, 85, 114, 10);
    signal(g, f + 8, 143, 68, 8);
  },
  map_landmark_hushedRuins(g, f) {
    song(g, f, 181, 101, 110, -2.65);
    signal(g, f, 106, 246, 24);
  },
};

// Phaser numbers strip frames from zero. Keep heat, steam and reflected light
// attached to the individual pieces, including several sharing the same hex.
const sheets: Readonly<Record<string, Record<number, Detail>>> = {
  map_props_songChannels: {
    6: (g, f) => sparks(g, f, 83, 140, 56),
  },
  map_patches_songChannels: {
    5: (g, f) => steam(g, f, 127, 58, 66, 8),
  },
  map_props_cultMines: {
    3: (g, f) => lantern(g, f, 89, 117, 1.55),
  },
  map_patches_cultMines: {
    5(g, f) {
      lantern(g, f, 62, 19, 0.86);
      lantern(g, f + 7, 137, 50, 0.7);
      lantern(g, f + 15, 179, 30, 0.85);
    },
  },
  map_props_ashVeins: {
    1: (g, f) => steam(g, f, 72, 131, 57),
    4: (g, f) => sparks(g, f, 71, 142, 102, 3),
  },
  map_patches_ashVeins: {
    1: rift,
    3: (g, f) => steam(g, f, 125, 53, 128),
    4: (g, f) => sparks(g, f, 104, 59, 137),
  },
  map_props_hiveCathedrals: {
    0: trickle,
    1: (g, f) => glow(g, 74, 126, 57, 0xff810d, 0.65 + 0.35 * Math.sin(f * 0.39)),
    6: (g, f) => sparks(g, f, 74, 139, 128),
  },
  map_patches_hiveCathedrals: {
    0: vein,
    1: (g, f) => glow(g, 93, 62, 60, 0xff9c22, 0.5 + 0.5 * Math.sin(f * 0.4)),
    5(g, f) { pool(g, f); sparks(g, f, 143, 70, 127); },
  },
  map_props_hushedRuins: {
    0: (g, f) => song(g, f, 51, 36, 90, -2.4),
    3: (g, f) => signal(g, f, 66, 122, 12),
  },
  map_patches_hushedRuins: {
    2: (g, f) => steam(g, f, 114, 62, 92, 12),
    3(g, f) {
      for (let i = 0; i < 4; i++) {
        const wave = Math.sin(f * 0.53 + i * 1.8);
        g.fillStyle(0xa6fff6, 0.55 + 0.4 * wave).fillRect(71 + Math.round(18 * wave), 37 + i * 6, 28, 4);
      }
    },
    5(g, f) {
      // The glyphs lie flat, foreshortened into an oval around the paving.
      for (let i = 0; i < 8; i++) {
        const a = f * 0.17 - i * 0.14;
        const x = Math.round(119 + 67 * Math.cos(a));
        const y = Math.round(61 + 35 * Math.sin(a));
        if (i === 0 || i === 3) glow(g, x, y, 20, 0x34fce6, 0.84 - i * 0.14);
        g.fillStyle(0xc0fff8, 0.93 - i * 0.12).fillRect(x - 4, y - 2, 8, 4);
      }
    },
  },
};

export function depthMotion(key: string, frame: number): Detail | undefined {
  return objects[key] ?? sheets[key]?.[frame];
}
