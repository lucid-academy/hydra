// How the depth scenery's light, heat, steam and song look. Where they sit (in source pixels of a single
// picture or one strip frame) lives in src/data/mapEffects.json, so a redrawn picture needs only new numbers there.
// MapLife applies the image's origin, scale, facing, visibility and phase at 10 fps.
import type * as Phaser from 'phaser';
import type { MapEffect, MapEffectsData } from '../data/schemas';
import { countingSquareMotion } from './countingSquare';
import { ringsAt, type HornCount } from './theCount';

type Ink = Phaser.GameObjects.Graphics;
/** Draws one frame: `frame` may be shifted per picture (so neighbours don't pulse together); `clock` is the same everywhere. */
type Detail = (g: Ink, frame: number, clock?: number) => void;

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
function songRing(g: Ink, age: number, x: number, y: number, reach: number, angle: number): void {
  const r = reach * (0.12 + 0.88 * age);
  const cx = x + Math.cos(angle) * r * 0.55;
  const cy = y + Math.sin(angle) * r * 0.55;
  const alpha = Math.sin(Math.PI * Math.min(1, age * 1.6 + 0.1)) * 0.6 * (1 - age * 0.5);
  g.lineStyle(3, 0x9ff5e8, alpha).beginPath().arc(cx, cy, r * 0.5, angle - 0.75, angle + 0.75).strokePath();
  g.lineStyle(2, 0xe2fff9, alpha * 0.6).beginPath().arc(cx, cy, r * 0.5 - 3, angle - 0.5, angle + 0.5).strokePath();
}

function song(g: Ink, f: number, x: number, y: number, reach: number, angle: number): void {
  const RINGS = 3;
  for (let i = 0; i < RINGS; i++) songRing(g, (f / 34 + i / RINGS) % 1, x, y, reach, angle);
  glow(g, x, y, reach * 0.22, 0x68efe2, 0.25 + 0.15 * Math.sin(f * 0.18));
}

// With the count (theCount.json, GAME_DESIGN.md §1): every horn on the map rings on the same beats, one ring a beat,
// two, three, five, seven, eleven, thirteen, with a pause after each group, and its mouth flares on each beat.
function countedSong(g: Ink, clock: number, x: number, y: number, reach: number, angle: number, horns: HornCount): void {
  const rings = ringsAt(horns, clock);
  for (const age of rings) songRing(g, age, x, y, reach, angle);
  const youngest = rings.length > 0 ? Math.min(...rings) : 1;
  const flare = youngest < 0.25 ? 1 - youngest / 0.25 : 0;
  glow(g, x, y, reach * (0.2 + 0.08 * flare), 0x68efe2, 0.18 + 0.5 * flare);
}

// Build the course once, stepping by distance instead of by vertex. Broad,
// hot surges travel downstream on a slower bed of darkening molten rock.
function stream(width: number, speed: number, points: readonly (readonly [number, number])[]): Detail {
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

// The valve weeps into a pool. A bead gathers, accelerates and breaks into a widening ripple.
function waterDrop(g: Ink, f: number, x: number, y: number, drop: number): void {
  const age = f % 19;
  if (age < 7) {
    g.fillStyle(0xbffffb, 0.9).fillRect(x - 1, y, 3, 1 + Math.floor(age / 2));
  } else if (age < 13) {
    const tip = Math.round(y + 4 + (drop - 4) * ((age - 6) / 7) ** 2);
    g.fillStyle(0x71cacd, 0.75).fillRect(x - 1, tip - 4, 3, 5);
    g.fillStyle(0xe5ffff).fillRect(x, tip - 2, 1, 3);
  } else {
    const r = 1 + (age - 13) * 3;
    g.lineStyle(1, 0xaaffff, (19 - age) / 6).strokeEllipse(x, y + drop, r * 2, 1 + r / 3);
  }
}

// Thin, broken highlights follow the hot air rising from the open shell.
function heatHaze(g: Ink, f: number, x: number, y: number, reach: number): void {
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 20; j++) {
      const age = ((j + f * 0.65 + i * 7) % 20) / 20;
      const wave = Math.sin(age * 11 - f * 0.23 + i * 4);
      const u = Math.round(x + (i - 1) * 8 + wave * (2 + 5 * age) - age * 10);
      const v = Math.round(y - reach * age);
      g.fillStyle(0xffbf79, 0.14 * Math.sin(age * Math.PI) * (1 + wave)).fillRect(u, v, 2, Math.ceil(reach / 20));
    }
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

// Six candles in a draught: the tips bend together, each wick burns unevenly.
function candles(g: Ink, f: number, at: readonly (readonly [number, number])[]): void {
  for (const [x, y] of at) {
    const pulse = 0.54 + 0.28 * Math.sin(f * 0.89 + x) + 0.18 * Math.sin(f * 1.67 + y);
    glow(g, x, y, 16 + pulse * 25, 0xffab29, 0.42 + pulse * 0.58);
    const tip = y - Math.round(3 + 6 * pulse);
    g.fillStyle(0xffdf71).fillRect(x - 2, tip + 2, 5, y - tip);
    g.fillStyle(0xffffd6).fillRect(x - 1 + Math.round(2 * Math.sin(f * 0.63 + x / 30)), tip, 3, 5);
  }
}

// A gust passes down a chain of lamps, one after another (size = lamp width).
function lampGust(g: Ink, f: number, lamps: readonly (readonly [number, number, number])[], step: number): void {
  let delay = 0;
  for (const [x, y, size] of lamps) {
    const light = 0.5 + 0.36 * Math.sin(f * 0.38 - delay) + 0.14 * Math.sin(f * 1.35 + x);
    glow(g, x, y, size * (2 + 3 * light), 0xffc329, 0.26 + light * 0.74);
    g.fillStyle(0xfffec4, light).fillRect(x - (size >> 1), y - 3, size, 6);
    delay += step;
  }
}

// Light bars swaying over water, one under another.
function shimmer(g: Ink, f: number, x: number, y: number, bars: number, gap: number, width: number, sway: number): void {
  for (let i = 0; i < bars; i++) {
    const wave = Math.sin(f * 0.53 + i * 1.8);
    g.fillStyle(0xa6fff6, 0.55 + 0.4 * wave).fillRect(x + Math.round(sway * wave), y + i * gap, width, 4);
  }
}

// Glyphs running round flat paving, foreshortened into an oval.
function glyphRing(g: Ink, f: number, x: number, y: number, rx: number, ry: number): void {
  for (let i = 0; i < 8; i++) {
    const a = f * 0.17 - i * 0.14;
    const u = Math.round(x + rx * Math.cos(a));
    const v = Math.round(y + ry * Math.sin(a));
    if (i === 0 || i === 3) glow(g, u, v, 20, 0x34fce6, 0.84 - i * 0.14);
    g.fillStyle(0xc0fff8, 0.93 - i * 0.12).fillRect(u - 4, v - 2, 8, 4);
  }
}

// A shaft of light from a crack: a soft wedge that breathes, brighter at its core.
function beam(g: Ink, f: number, x: number, y: number, toX: number, toY: number, width: number, c: number, strength: number, pulse: number, speed: number): void {
  const a = strength + pulse * Math.sin(f * speed) + pulse * 0.4 * Math.sin(f * speed * 2.7 + 1);
  for (let i = 3; i > 0; i--) {
    const w = (width * i) / 3;
    g.fillStyle(c, a * 0.45).fillTriangle(x - w * 0.35, y, x + w * 0.35, y, toX, toY);
    g.fillStyle(c, a * 0.35).fillTriangle(x + w * 0.35, y, toX + w * 0.5, toY, toX - w * 0.5, toY);
  }
}

// Airborne dust drifts continuously. Dust on stone jumps together on a pulse
// and falls back to the same ledge, with a little variation in flight time.
function motes(g: Ink, f: number, e: Extract<MapEffect, { effect: 'motes' }>, c: number): void {
  const { x, y, width, height, count, rise = 0, drift = 0, jump = 0 } = e;
  for (let i = 0; i < count; i++) {
    const age = jump ? (f % 22) / (9 + i % 6) : (f / (40 + (i % 5) * 9) + i * 0.137) % 1;
    if (age >= 1) continue;
    const lift = jump * 4 * age * (1 - age);
    const sway = jump ? 0 : Math.sin(f * 0.05 + i) * 4;
    const u = Math.round(x + ((i * 37) % 100) / 100 * width + sway + drift * age);
    const v = Math.round(y + ((i * 61) % 100) / 100 * height - rise * age - lift);
    g.fillStyle(c, Math.sin(Math.PI * age) * 0.8).fillRect(u, v, 2, 2);
  }
}

const colour = (hex: string): number => parseInt(hex.slice(1), 16);

function one(e: MapEffect, horns?: HornCount): Detail {
  const later = e.delay ?? 0;
  switch (e.effect) {
    case 'glow': {
      const c = colour(e.colour);
      const { x, y, radius, strength, pulse = 0, speed = 0, phase = 0, radiusPulse = 0 } = e;
      return (g, f) => {
        const wave = Math.sin((f + later) * speed + phase);
        glow(g, x, y, radius + radiusPulse * wave, c, strength + pulse * wave);
      };
    }
    case 'glint': {
      const c = colour(e.colour);
      const { x, y, width, height, strength, pulse = 0, speed = 0 } = e;
      return (g, f) => { g.fillStyle(c, strength + pulse * Math.sin((f + later) * speed)).fillEllipse(x, y, width, height); };
    }
    case 'lantern': return (g, f) => lantern(g, f + later, e.x, e.y, e.size);
    case 'sparks': return (g, f) => sparks(g, f + later, e.x, e.y, e.height, e.count);
    case 'steam':
      if (e.breathe) {
        const period = e.breathe;
        // Breathes in and out over `breathe` frames, silent half the time.
        return (g, f) => {
          const breath = Math.cos((f + later) * 2 * Math.PI / period);
          if (breath > 0) steam(g, f + later, e.x, e.y, e.reach, e.jet, breath);
        };
      }
      return (g, f) => steam(g, f + later, e.x, e.y, e.reach, e.jet);
    case 'song':
      // Counting horns keep the same clock everywhere, so all the horns in sight ring together.
      if (horns) return (g, f, clock) => countedSong(g, clock ?? f, e.x, e.y, e.reach, e.angle, horns);
      return (g, f) => song(g, f + later, e.x, e.y, e.reach, e.angle);
    case 'draught': return (g, f) => draught(g, f + later, e.x, e.y, e.radius);
    case 'signal': return (g, f) => signal(g, f + later, e.x, e.y, e.radius);
    case 'drip': return (g, f) => drip(g, f + later, e.x, e.y, e.drop);
    case 'waterDrop': return (g, f) => waterDrop(g, f + later, e.x, e.y, e.drop);
    case 'heatHaze': return (g, f) => heatHaze(g, f + later, e.x, e.y, e.reach);
    case 'shimmer': return (g, f) => shimmer(g, f + later, e.x, e.y, e.bars, e.gap, e.width, e.sway);
    case 'glyphRing': return (g, f) => glyphRing(g, f + later, e.x, e.y, e.radiusX, e.radiusY);
    case 'lava': {
      const flow = stream(e.width, e.speed, e.path);
      return (g, f) => flow(g, f + later);
    }
    case 'beam': {
      const c = colour(e.colour);
      return (g, f) => beam(g, f + later, e.x, e.y, e.toX, e.toY, e.width, c, e.strength, e.pulse ?? 0, e.speed ?? 0);
    }
    case 'motes': {
      const c = colour(e.colour);
      return (g, f) => motes(g, f + later, e, c);
    }
    case 'candles': return (g, f) => candles(g, f + later, e.at);
    case 'lampGust': return (g, f) => lampGust(g, f + later, e.lamps, e.delayStep);
    case 'countingSquare': {
      const square = countingSquareMotion(e.x, e.y, e.size, e.side, e.start);
      return (g, f) => square(g, f - later);
    }
  }
}

/** The drawing for any list of effects (also used for the event scenes). With `horns`, the horns ring the count. */
export function compile(effects: readonly MapEffect[], horns?: HornCount): Detail {
  const parts = effects.map((e) => one(e, horns));
  return (g, f, clock) => { for (const draw of parts) draw(g, f, clock); };
}

// Built once per effect list: lava courses are sampled up front.
const built = new WeakMap<readonly MapEffect[], Detail>();

/** The motion over one picture, or over one frame of a strip (Phaser numbers strip frames from zero). */
export function depthMotion(data: MapEffectsData, key: string, frame: number, horns?: HornCount): Detail | undefined {
  const effects = data.pictures[key] ?? data.strips[key]?.[String(frame)];
  if (!effects) return undefined;
  let draw = built.get(effects);
  if (!draw) built.set(effects, draw = compile(effects, horns));
  return draw;
}
