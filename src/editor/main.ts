// The city editor (city-editor/index.html): like the map editor of an old strategy game. Piotr opens a city from one
// of the game's plans, moves, adds and removes buildings, paints streets, squares, water and blocks, and sends the
// file to Claude as a sample of the style he wants. The ground is painted by the game's own GroundPainter, so it
// looks like the map in the game. Not part of the game: plain DOM and a 2D canvas, no Phaser.

import { loadGameData } from '../data';
import type { GameData } from '../data';
import { GroundPainter, HexGrid } from '../assets/groundPainter';
import type { GroundTexture, PixelRect } from '../assets/groundPainter';
import { MAP_FEET_BELOW_HEX_CENTER, MAP_ROCK_LIFT } from '../assets/mapArt';
import type { Pixels } from '../assets/terrain';
import { groundTextureKey, rockTextureKey } from '../assets/terrain';
import { hexKey, hexToPixel, parseHexKey, pixelToHex } from '../sim/hex';
import type { Hex } from '../sim/hex';
import { layoutFromFile, layoutToFile, nextPieceId, paintHexes } from './cityLayout';
import type { CityHexKind, CityLayout, CityPiece } from './cityLayout';
import { blankCity, cityFromTemplate, cityTemplates, EDITOR_LAYOUT } from './cityTemplate';

// ------------------------------------------------------------------ settings

/** Pixels of painted ground per map unit: the game's 2 on a computer, 1 on a phone (less memory). */
const DENSITY = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900 ? 1 : 2;
const CHUNK = 256;
/** Milliseconds of ground painting per frame, so the page stays responsive. */
const PAINT_BUDGET_MS = 14;
const ZOOM = { min: 0.25, max: 6 };
const STORAGE = { current: 'hydra.cityEditor.current', saves: 'hydra.cityEditor.saves' };
const UNDO_LIMIT = 60;
const KIND_INFO: ReadonlyArray<{ kind: CityHexKind; label: string; colour: string }> = [
  { kind: 'street', label: 'Ulica', colour: '#d9b36a' },
  { kind: 'square', label: 'Plac', colour: '#f0e0a0' },
  { kind: 'water', label: 'Woda', colour: '#3aa0d8' },
  { kind: 'block', label: 'Blok', colour: '#b0503a' },
  { kind: 'wall', label: 'Mur', colour: '#6a3a8a' },
  { kind: 'outside', label: 'Poza miastem', colour: '#202020' },
];
/** Palette group "Hushed city": pictures of the Hushed and the song channels, and any made for the city later. */
const CITY_PICTURES = /hushed|songChannels|hushedCity/i;

// ------------------------------------------------------------------ state

const data: GameData = loadGameData();
const templates = cityTemplates(data);
let layout: CityLayout;
let selected: CityPiece | null = null;
let stamp: { image: string; frame: number | null } | null = null;
let tool: 'move' | 'paint' = 'move';
let brushKind: CityHexKind = 'street';
let brushSize = 1;
let showKinds = false;
const camera = { x: 0, y: 0, zoom: 1 };
const undoStack: string[] = [];
const redoStack: string[] = [];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('view');
const ctx = canvas.getContext('2d')!;
const status = $<HTMLDivElement>('status');

// ------------------------------------------------------------------ pictures

interface Picture {
  image: HTMLImageElement;
  ready: boolean;
  /** Its size in map units (manifest), one frame of a sheet. */
  width: number;
  height: number;
  frames: number;
  alpha: ImageData | null;
}
const pictures = new Map<string, Picture>();

function picture(key: string): Picture | null {
  let p = pictures.get(key);
  if (p) return p;
  const entry = data.manifest.images[key];
  if (!entry?.file) return null;
  const image = new Image();
  p = { image, ready: false, width: entry.width, height: entry.height, frames: entry.frames ?? 1, alpha: null };
  const made = p;
  image.onload = () => {
    made.ready = true;
    redraw();
    refreshPalette();
  };
  image.src = `../${entry.file}`;
  pictures.set(key, p);
  return p;
}

/** Where a frame lies on its picture's file, in the file's pixels. */
function frameRect(p: Picture, frame: number | null): { sx: number; sy: number; sw: number; sh: number } {
  const sw = p.image.naturalWidth / (p.frames > 1 ? Math.max(1, Math.round(p.image.naturalWidth / (p.image.naturalHeight * (p.width / p.height)))) : 1);
  const columns = Math.max(1, Math.round(p.image.naturalWidth / sw));
  const sh = sw * (p.height / p.width);
  const f = frame ?? 0;
  return { sx: (f % columns) * sw, sy: Math.floor(f / columns) * sh, sw, sh };
}

function alphaAt(p: Picture, frame: number | null, u: number, v: number): number {
  if (!p.ready) return 0;
  if (!p.alpha) {
    const c = document.createElement('canvas');
    c.width = p.image.naturalWidth;
    c.height = p.image.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(p.image, 0, 0);
    p.alpha = g.getImageData(0, 0, c.width, c.height);
  }
  const f = frameRect(p, frame);
  const x = Math.floor(f.sx + u * f.sw);
  const y = Math.floor(f.sy + v * f.sh);
  if (x < 0 || y < 0 || x >= p.alpha.width || y >= p.alpha.height) return 0;
  return p.alpha.data[(y * p.alpha.width + x) * 4 + 3]!;
}

function loadPixels(key: string): Promise<Pixels | null> {
  const entry = data.manifest.images[key];
  if (!entry?.file) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const width = Math.round(entry.width * DENSITY);
      const height = Math.round(entry.height * DENSITY);
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const g = c.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      g.drawImage(image, 0, 0, width, height);
      resolve({ width, height, data: g.getImageData(0, 0, width, height).data as Uint8ClampedArray<ArrayBuffer> });
    };
    image.onerror = () => resolve(null);
    image.src = `../${entry.file}`;
  });
}

// ------------------------------------------------------------------ the ground

interface Ground {
  painter: GroundPainter;
  grid: HexGrid;
  textureIndex: Map<string, number>;
  originX: number;
  originY: number;
  across: number;
  down: number;
  chunks: Map<number, HTMLCanvasElement>;
  dirty: Set<number>;
}
let ground: Ground | null = null;

async function makeGround(radius: number): Promise<Ground> {
  const textures: GroundTexture[] = [];
  const textureIndex = new Map<string, number>();
  for (const [biome, def] of Object.entries(data.biomes.biomes)) {
    if (biome === data.biomes.surfaceBiome) continue;
    const keys: Array<[string, GroundTexture['kind'], string]> = [
      ...Object.keys(def.ground).map((t): [string, GroundTexture['kind'], string] => [groundTextureKey(biome, t), t === 'water' ? 'water' : 'ground', t]),
      [rockTextureKey(biome), 'rock', 'rock'],
    ];
    const rockIndex = textures.length + keys.length - 1;
    for (const [key, kind, terrain] of keys) {
      textureIndex.set(key, textures.length);
      const grounds: Readonly<Record<string, string | undefined>> = def.colors.grounds ?? {};
      const colour = kind === 'rock' ? def.colors.rock : (grounds[terrain] ?? (kind === 'water' ? def.colors.water : def.colors.ground));
      const pixels = (await loadPixels(key)) ?? plain(colour);
      const wall = kind === 'rock' ? await loadPixels(`texture_wall_${biome}`) : null;
      textures.push({
        kind,
        pixels,
        ...(terrain === 'water' || terrain === 'mud' ? { shoreTint: parseInt(def.colors.glow.slice(1), 16) } : {}),
        ...(wall ? { wall } : {}),
        ...(kind === 'rock' ? {} : { terraceFace: rockIndex }),
      });
    }
  }
  // The painted area: every hex centre with a margin, rock rising above the top row.
  const corner = hexToPixel(EDITOR_LAYOUT, { q: -radius, r: -radius });
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const h of [{ q: 0, r: -radius }, { q: radius, r: -radius }, { q: radius, r: 0 }, { q: 0, r: radius }, { q: -radius, r: radius }, { q: -radius, r: 0 }]) {
    const p = hexToPixel(EDITOR_LAYOUT, h);
    [minX, minY, maxX, maxY] = [Math.min(minX, p.x), Math.min(minY, p.y), Math.max(maxX, p.x), Math.max(maxY, p.y)];
  }
  void corner;
  const margin = 40;
  const originX = Math.floor(minX - margin);
  const originY = Math.floor(minY - margin - MAP_ROCK_LIFT);
  const width = Math.ceil((maxX - originX + margin) * DENSITY);
  const height = Math.ceil((maxY - originY + margin) * DENSITY);
  const grid = new HexGrid(radius + 4);
  const painter = new GroundPainter({ layout: EDITOR_LAYOUT, density: DENSITY, lift: MAP_ROCK_LIFT, originX, originY, width, height, seed: 7 }, grid, textures);
  return { painter, grid, textureIndex, originX, originY, across: Math.ceil(width / CHUNK), down: Math.ceil(height / CHUNK), chunks: new Map(), dirty: new Set() };
}

function plain(colour: string): Pixels {
  const value = parseInt(colour.slice(1), 16);
  const size = 32;
  const out = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const n = ((i * 2654435761) >>> 24) / 255 - 0.5;
    out[i * 4] = ((value >> 16) & 255) * (1 + n * 0.15);
    out[i * 4 + 1] = ((value >> 8) & 255) * (1 + n * 0.15);
    out[i * 4 + 2] = (value & 255) * (1 + n * 0.15);
    out[i * 4 + 3] = 255;
  }
  return { width: size, height: size, data: out };
}

function textureOf(kind: CityHexKind, biome: string): number {
  const g = ground!;
  const def = data.biomes.biomes[biome];
  const pick = (terrain: string) => g.textureIndex.get(groundTextureKey(biome, terrain));
  switch (kind) {
    case 'water':
      return pick('water') ?? 0;
    case 'square':
      return pick('salt') ?? pick('mud') ?? 0;
    case 'street':
      return pick('mud') ?? pick(Object.keys(def?.ground ?? {})[0] ?? 'mud') ?? 0;
    default:
      return g.textureIndex.get(rockTextureKey(biome)) ?? 0;
  }
}

/** Gives the painter each hex's look; marks for repainting the chunks around the hexes that changed. */
function syncGround(hexes: Iterable<Hex>): void {
  const g = ground!;
  const rects: PixelRect[] = [];
  for (const h of hexes) {
    const key = hexKey(h);
    const kind = layout.kinds.get(key) ?? 'outside';
    const biome = layout.biomes.get(key) ?? 'hushedRuins';
    const rock = kind === 'block' || kind === 'wall' || kind === 'outside';
    const changed = g.grid.setLook(h.q, h.r, { texture: textureOf(kind, biome), rock });
    g.grid.setKnown(h.q, h.r, true);
    if (changed) rects.push(g.painter.changedRect(h.q, h.r));
  }
  for (const rect of rects) {
    for (let cy = Math.max(0, Math.floor(rect.y0 / CHUNK)); cy < g.down && cy * CHUNK < rect.y1; cy++) {
      for (let cx = Math.max(0, Math.floor(rect.x0 / CHUNK)); cx < g.across && cx * CHUNK < rect.x1; cx++) g.dirty.add(cy * g.across + cx);
    }
  }
  redraw();
}

/** Rock beyond the map's edge, so the city's outer wall has a back. */
function borderHexes(radius: number): Hex[] {
  const out: Hex[] = [];
  const far = radius + 3;
  for (let q = -far; q <= far; q++) for (let r = Math.max(-far, -q - far); r <= Math.min(far, -q + far); r++) if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > radius) out.push({ q, r });
  return out;
}

function paintSomeChunks(deadline: number): boolean {
  const g = ground;
  if (!g || g.dirty.size === 0) return false;
  const view = visibleChunks();
  // The chunks on screen first.
  const order = [...g.dirty].sort((a, b) => Number(!view.has(a)) - Number(!view.has(b)));
  for (const index of order) {
    if (!view.has(index) && performance.now() > deadline - PAINT_BUDGET_MS / 2) break;
    if (performance.now() > deadline) break;
    g.dirty.delete(index);
    let chunk = g.chunks.get(index);
    if (!chunk) {
      chunk = document.createElement('canvas');
      chunk.width = CHUNK;
      chunk.height = CHUNK;
      g.chunks.set(index, chunk);
    }
    const left = (index % g.across) * CHUNK;
    const top = Math.floor(index / g.across) * CHUNK;
    const c = chunk.getContext('2d')!;
    const image = c.createImageData(CHUNK, CHUNK);
    g.painter.paint({ x0: left, y0: top, x1: left + CHUNK, y1: top + CHUNK }, { width: CHUNK, height: CHUNK, data: image.data as Uint8ClampedArray<ArrayBuffer> }, left, top);
    c.putImageData(image, 0, 0);
  }
  return true;
}

function visibleChunks(): Set<number> {
  const g = ground!;
  const out = new Set<number>();
  const a = toWorld(0, 0);
  const b = toWorld(canvas.clientWidth, canvas.clientHeight);
  const x0 = Math.max(0, Math.floor(((a.x - g.originX) * DENSITY) / CHUNK));
  const y0 = Math.max(0, Math.floor(((a.y - g.originY) * DENSITY) / CHUNK));
  const x1 = Math.min(g.across - 1, Math.floor(((b.x - g.originX) * DENSITY) / CHUNK));
  const y1 = Math.min(g.down - 1, Math.floor(((b.y - g.originY) * DENSITY) / CHUNK));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.add(y * g.across + x);
  return out;
}

// ------------------------------------------------------------------ drawing

let frameAsked = false;
function redraw(): void {
  if (frameAsked) return;
  frameAsked = true;
  requestAnimationFrame(draw);
}

function toWorld(sx: number, sy: number): { x: number; y: number } {
  return { x: camera.x + (sx - canvas.clientWidth / 2) / camera.zoom, y: camera.y + (sy - canvas.clientHeight / 2) / camera.zoom };
}

function feetOf(p: CityPiece): { x: number; y: number } {
  const c = hexToPixel(EDITOR_LAYOUT, p);
  return { x: c.x + p.dx, y: c.y + MAP_FEET_BELOW_HEX_CENTER + p.dy };
}

/** The piece's box on the map (map units): feet at the bottom middle. */
function boxOf(p: CityPiece): { x: number; y: number; w: number; h: number } | null {
  const pic = picture(p.image);
  if (!pic) return null;
  const feet = feetOf(p);
  const w = pic.width * p.scale;
  const h = pic.height * p.scale;
  return { x: feet.x - w / 2, y: feet.y - h, w, h };
}

let hover: Hex | null = null;

function draw(): void {
  frameAsked = false;
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05090a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!ground) return;
  const deadline = performance.now() + PAINT_BUDGET_MS;
  const painting = paintSomeChunks(deadline);
  const s = camera.zoom * dpr;
  ctx.setTransform(s, 0, 0, s, (w / 2 - camera.x * camera.zoom) * dpr, (h / 2 - camera.y * camera.zoom) * dpr);
  ctx.imageSmoothingEnabled = camera.zoom * dpr < DENSITY;
  const g = ground;
  for (const index of visibleChunks()) {
    const chunk = g.chunks.get(index);
    if (!chunk) continue;
    const x = g.originX + ((index % g.across) * CHUNK) / DENSITY;
    const y = g.originY + (Math.floor(index / g.across) * CHUNK) / DENSITY;
    ctx.drawImage(chunk, x, y, CHUNK / DENSITY + 0.02, CHUNK / DENSITY + 0.02);
  }
  if (showKinds || tool === 'paint') drawKinds();
  ctx.imageSmoothingEnabled = false;
  // Pieces, back to front by their feet, as in the game.
  const sorted = [...layout.pieces].sort((a, b) => feetOf(a).y - feetOf(b).y);
  for (const p of sorted) drawPiece(p, 1);
  if (selected) {
    const b = boxOf(selected);
    if (b) {
      ctx.strokeStyle = '#4bc8bb';
      ctx.lineWidth = 1.5 / camera.zoom;
      ctx.setLineDash([4 / camera.zoom, 3 / camera.zoom]);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.setLineDash([]);
      const f = feetOf(selected);
      ctx.fillStyle = '#4bc8bb';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.5 / camera.zoom + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (hover && stamp && tool === 'move') {
    const c = hexToPixel(EDITOR_LAYOUT, hover);
    drawPiece({ id: -1, image: stamp.image, frame: stamp.frame, q: hover.q, r: hover.r, dx: 0, dy: 0, scale: 1, flip: false, far: false }, 0.6);
    void c;
  }
  if (hover && tool === 'paint') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.2 / camera.zoom;
    for (const hx of brushHexes(hover)) strokeHex(hx);
  }
  status.textContent = `${layout.name} · ${layout.pieces.length} elementów · zoom ${camera.zoom.toFixed(2)}${hover ? ` · heks ${hover.q},${hover.r}` : ''}${painting ? ' · maluję teren…' : ''}`;
  // One more frame after the last chunk, so the status line stops saying it is painting.
  if (painting) redraw();
}

function drawPiece(p: CityPiece, alpha: number): void {
  const pic = picture(p.image);
  const b = boxOf(p);
  if (!pic || !b || !pic.ready) return;
  const f = frameRect(pic, p.frame);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (p.flip) {
    ctx.translate(b.x + b.w / 2, 0);
    ctx.scale(-1, 1);
    ctx.translate(-(b.x + b.w / 2), 0);
  }
  ctx.drawImage(pic.image, f.sx, f.sy, f.sw, f.sh, b.x, b.y, b.w, b.h);
  ctx.restore();
}

function hexPath(h: Hex): void {
  const c = hexToPixel(EDITOR_LAYOUT, h);
  const hw = EDITOR_LAYOUT.columnWidth / 2;
  const hh = (EDITOR_LAYOUT.rowHeight * 2) / 3;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - hh);
  ctx.lineTo(c.x + hw, c.y - hh / 2);
  ctx.lineTo(c.x + hw, c.y + hh / 2);
  ctx.lineTo(c.x, c.y + hh);
  ctx.lineTo(c.x - hw, c.y + hh / 2);
  ctx.lineTo(c.x - hw, c.y - hh / 2);
  ctx.closePath();
}

function strokeHex(h: Hex): void {
  hexPath(h);
  ctx.stroke();
}

function drawKinds(): void {
  const a = toWorld(0, 0);
  const b = toWorld(canvas.clientWidth, canvas.clientHeight);
  ctx.globalAlpha = 0.33;
  for (const [key, kind] of layout.kinds) {
    const h = parseHexKey(key);
    const c = hexToPixel(EDITOR_LAYOUT, h);
    if (c.x < a.x - 20 || c.x > b.x + 20 || c.y < a.y - 20 || c.y > b.y + 20) continue;
    ctx.fillStyle = KIND_INFO.find((k) => k.kind === kind)!.colour;
    hexPath(h);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function brushHexes(center: Hex): Hex[] {
  const out: Hex[] = [];
  const reach = brushSize - 1;
  for (let dq = -reach; dq <= reach; dq++) for (let dr = Math.max(-reach, -dq - reach); dr <= Math.min(reach, -dq + reach); dr++) out.push({ q: center.q + dq, r: center.r + dr });
  return out;
}

// ------------------------------------------------------------------ editing

function remember(): void {
  undoStack.push(layoutToFile(layout));
  if (undoStack.length > UNDO_LIMIT) undoStack.shift();
  redoStack.length = 0;
  updateButtons();
}

function changed(): void {
  saveSoon();
  updateSelected();
  redraw();
}

function restore(text: string): void {
  const before = layout;
  layout = layoutFromFile(text);
  selected = null;
  const hexes: Hex[] = [];
  for (const [key, kind] of layout.kinds) if (before.kinds.get(key) !== kind || before.biomes.get(key) !== layout.biomes.get(key)) hexes.push(parseHexKey(key));
  syncGround(hexes);
  changed();
}

function undo(): void {
  const text = undoStack.pop();
  if (!text) return;
  redoStack.push(layoutToFile(layout));
  restore(text);
  updateButtons();
}

function redo(): void {
  const text = redoStack.pop();
  if (!text) return;
  undoStack.push(layoutToFile(layout));
  restore(text);
  updateButtons();
}

/** Puts a piece's feet at a map point: on the nearest hex, with the rest as its offset. */
function placeFeet(p: CityPiece, x: number, y: number): void {
  const h = pixelToHex(EDITOR_LAYOUT, x, y - MAP_FEET_BELOW_HEX_CENTER);
  const c = hexToPixel(EDITOR_LAYOUT, h);
  p.q = h.q;
  p.r = h.r;
  p.dx = x - c.x;
  p.dy = y - c.y - MAP_FEET_BELOW_HEX_CENTER;
}

function pieceAt(x: number, y: number): CityPiece | null {
  const sorted = [...layout.pieces].sort((a, b) => feetOf(b).y - feetOf(a).y);
  let boxed: CityPiece | null = null;
  for (const p of sorted) {
    const b = boxOf(p);
    const pic = picture(p.image);
    if (!b || !pic || x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) continue;
    let u = (x - b.x) / b.w;
    if (p.flip) u = 1 - u;
    if (alphaAt(pic, p.frame, u, (y - b.y) / b.h) > 40) return p;
    boxed ??= p;
  }
  return boxed;
}

function select(p: CityPiece | null): void {
  selected = p;
  updateSelected();
  redraw();
}

function updateSelected(): void {
  const box = $<HTMLDivElement>('selected');
  box.hidden = !selected;
  if (!selected) return;
  $<HTMLDivElement>('selected-name').textContent = `${selected.image}${selected.frame !== null ? ` #${selected.frame}` : ''} · ${Math.round(selected.scale * 100)}%`;
  $<HTMLInputElement>('far').checked = selected.far;
}

function editSelected(fn: (p: CityPiece) => void): void {
  if (!selected) return;
  remember();
  fn(selected);
  changed();
}

function paintAt(h: Hex): void {
  const changedHexes = paintHexes(layout, h, brushSize, brushKind);
  if (changedHexes.length) {
    syncGround(changedHexes);
    saveSoon();
  }
}

// ------------------------------------------------------------------ input

const pointers = new Map<number, { x: number; y: number }>();
let drag: { kind: 'pan' | 'piece' | 'paint'; startX: number; startY: number; camX: number; camY: number; offX: number; offY: number; moved: boolean; remembered: boolean } | null = null;
let pinch: { distance: number; zoom: number; mid: { x: number; y: number }; world: { x: number; y: number } } | null = null;
let spaceDown = false;

function local(e: PointerEvent | WheelEvent): { x: number; y: number } {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  const at = local(e);
  pointers.set(e.pointerId, at);
  if (pointers.size === 2) {
    // Two fingers: move and zoom the map; whatever one finger began is dropped.
    if (drag?.remembered && drag.kind === 'piece' && !drag.moved) undoStack.pop();
    drag = null;
    const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: camera.zoom, mid, world: toWorld(mid.x, mid.y) };
    return;
  }
  if (pointers.size > 2) return;
  const world = toWorld(at.x, at.y);
  const base = { startX: at.x, startY: at.y, camX: camera.x, camY: camera.y, offX: 0, offY: 0, moved: false, remembered: false };
  if (e.button === 1 || e.button === 2 || spaceDown) {
    drag = { kind: 'pan', ...base };
    return;
  }
  if (tool === 'paint') {
    remember();
    drag = { kind: 'paint', ...base, remembered: true };
    paintAt(pixelToHex(EDITOR_LAYOUT, world.x, world.y));
    return;
  }
  if (stamp) {
    drag = { kind: 'pan', ...base };
    return;
  }
  const hit = pieceAt(world.x, world.y);
  if (hit) {
    select(hit);
    const f = feetOf(hit);
    remember();
    drag = { kind: 'piece', ...base, offX: f.x - world.x, offY: f.y - world.y, remembered: true };
  } else drag = { kind: 'pan', ...base };
});

canvas.addEventListener('pointermove', (e) => {
  const at = local(e);
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, at);
  const world = toWorld(at.x, at.y);
  hover = pixelToHex(EDITOR_LAYOUT, world.x, tool === 'move' && stamp ? world.y - MAP_FEET_BELOW_HEX_CENTER : world.y);
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    camera.zoom = clamp(pinch.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.distance), ZOOM.min, ZOOM.max);
    camera.x = pinch.world.x - (mid.x - canvas.clientWidth / 2) / camera.zoom;
    camera.y = pinch.world.y - (mid.y - canvas.clientHeight / 2) / camera.zoom;
    redraw();
    return;
  }
  if (drag) {
    const dx = at.x - drag.startX;
    const dy = at.y - drag.startY;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    if (drag.kind === 'pan') {
      camera.x = drag.camX - dx / camera.zoom;
      camera.y = drag.camY - dy / camera.zoom;
    } else if (drag.kind === 'piece' && selected && drag.moved) {
      placeFeet(selected, world.x + drag.offX, world.y + drag.offY);
    } else if (drag.kind === 'paint') paintAt(hover);
  }
  redraw();
});

function release(e: PointerEvent): void {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.kind === 'piece') {
    if (!d.moved && d.remembered) undoStack.pop();
    changed();
  } else if (d.kind === 'paint') changed();
  else if (d.kind === 'pan' && !d.moved && e.type === 'pointerup') {
    // A tap on the map: put down the chosen picture, or let go of the selection.
    const at = local(e);
    const world = toWorld(at.x, at.y);
    if (stamp) {
      remember();
      const piece: CityPiece = { id: nextPieceId(layout), image: stamp.image, frame: stamp.frame, q: 0, r: 0, dx: 0, dy: 0, scale: 1, flip: false, far: false };
      placeFeet(piece, world.x, world.y);
      layout.pieces.push(piece);
      select(piece);
      changed();
    } else select(null);
  }
  updateButtons();
}
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', () => {
  if (pointers.size === 0) {
    hover = null;
    redraw();
  }
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const at = local(e);
    zoomAt(camera.zoom * Math.exp(-e.deltaY * 0.0015), at.x, at.y);
  },
  { passive: false },
);

function zoomAt(zoom: number, sx: number, sy: number): void {
  const before = toWorld(sx, sy);
  camera.zoom = clamp(zoom, ZOOM.min, ZOOM.max);
  const after = toWorld(sx, sy);
  camera.x += before.x - after.x;
  camera.y += before.y - after.y;
  redraw();
}

window.addEventListener('keydown', (e) => {
  const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
  if (typing) return;
  const ctrl = e.ctrlKey || e.metaKey;
  if (e.key === ' ') spaceDown = true;
  if (ctrl && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  } else if (ctrl && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redo();
  } else if (ctrl && e.key.toLowerCase() === 'd') {
    e.preventDefault();
    duplicate();
  } else if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected();
  else if (e.key === 'Escape') {
    setStamp(null);
    select(null);
  } else if (e.key.toLowerCase() === 'f') editSelected((p) => (p.flip = !p.flip));
  else if (e.key === '+' || e.key === '=') editSelected((p) => (p.scale = Math.min(4, p.scale * 1.1)));
  else if (e.key === '-') editSelected((p) => (p.scale = Math.max(0.1, p.scale / 1.1)));
  else if (e.key.startsWith('Arrow') && selected) {
    e.preventDefault();
    const step = e.shiftKey ? 5 : 1;
    const f = feetOf(selected);
    const [dx, dy] = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key] ?? [0, 0];
    editSelected((p) => placeFeet(p, f.x + dx!, f.y + dy!));
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') spaceDown = false;
});
window.addEventListener('resize', redraw);

function duplicate(): void {
  if (!selected) return;
  const source = selected;
  remember();
  const copy = { ...source, id: nextPieceId(layout) };
  const f = feetOf(source);
  placeFeet(copy, f.x + 12, f.y + 6);
  layout.pieces.push(copy);
  select(copy);
  changed();
}

function deleteSelected(): void {
  if (!selected) return;
  const gone = selected;
  remember();
  layout.pieces = layout.pieces.filter((p) => p !== gone);
  select(null);
  changed();
}

// ------------------------------------------------------------------ the side panel

function setTool(next: 'move' | 'paint'): void {
  tool = next;
  if (next === 'paint') setStamp(null);
  $('tool-move').classList.toggle('on', next === 'move');
  $('tool-paint').classList.toggle('on', next === 'paint');
  $('paint-box').classList.toggle('hidden', next !== 'paint');
  redraw();
}

function setStamp(next: { image: string; frame: number | null } | null): void {
  stamp = next;
  if (next) setTool('move');
  $('palette-hint').textContent = next ? 'Stukaj w mapę, żeby stawiać. Esc albo ponowny wybór kończy.' : 'Wybierz grafikę, potem stukaj w mapę, żeby ją stawiać.';
  refreshPalette();
}

let paletteGroup: 'city' | 'all' = 'city';
const paletteThumbs = new Map<string, HTMLCanvasElement>();

function paletteItems(): Array<{ image: string; frame: number | null }> {
  const search = $<HTMLInputElement>('search').value.trim().toLowerCase();
  const items: Array<{ image: string; frame: number | null }> = [];
  for (const [key, entry] of Object.entries(data.manifest.images)) {
    if (!entry.file || !key.startsWith('map_') || key.startsWith('map_hydra')) continue;
    if (paletteGroup === 'city' && !CITY_PICTURES.test(key)) continue;
    if (search && !key.toLowerCase().includes(search)) continue;
    const frames = entry.frames ?? 1;
    for (let f = 0; f < frames; f++) items.push({ image: key, frame: frames > 1 ? f : null });
  }
  // Big buildings first.
  const size = (k: string) => (data.manifest.images[k]?.width ?? 0) * (data.manifest.images[k]?.height ?? 0);
  return items.sort((a, b) => size(b.image) - size(a.image) || a.image.localeCompare(b.image) || (a.frame ?? 0) - (b.frame ?? 0));
}

let paletteKey = '';
function refreshPalette(): void {
  const box = $<HTMLDivElement>('palette');
  const items = paletteItems();
  const key = `${paletteGroup}|${$<HTMLInputElement>('search').value}|${items.length}`;
  if (key !== paletteKey) {
    paletteKey = key;
    box.replaceChildren(
      ...items.map((item) => {
        const button = document.createElement('button');
        const id = `${item.image}#${item.frame ?? ''}`;
        button.dataset.id = id;
        let thumb = paletteThumbs.get(id);
        if (!thumb) {
          thumb = document.createElement('canvas');
          thumb.width = 140;
          thumb.height = 112;
          paletteThumbs.set(id, thumb);
        }
        const label = document.createElement('span');
        label.textContent = item.image.replace(/^map_/, '').replace(/_/g, ' ') + (item.frame !== null ? ` ${item.frame}` : '');
        button.append(thumb, label);
        button.title = item.image;
        button.addEventListener('click', () => {
          const same = stamp && stamp.image === item.image && stamp.frame === item.frame;
          setStamp(same ? null : item);
        });
        return button;
      }),
    );
  }
  for (const button of box.querySelectorAll<HTMLButtonElement>('button')) {
    const [image, frame] = button.dataset.id!.split('#') as [string, string];
    const f = frame === '' ? null : Number(frame);
    button.classList.toggle('on', !!stamp && stamp.image === image && stamp.frame === f);
    const thumb = button.querySelector('canvas')!;
    if (thumb.dataset.drawn) continue;
    const pic = picture(image);
    if (!pic?.ready) continue;
    const r = frameRect(pic, f);
    const g = thumb.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    const k = Math.min(thumb.width / r.sw, thumb.height / r.sh);
    g.drawImage(pic.image, r.sx, r.sy, r.sw, r.sh, (thumb.width - r.sw * k) / 2, thumb.height - r.sh * k, r.sw * k, r.sh * k);
    thumb.dataset.drawn = '1';
  }
}

function updateButtons(): void {
  $<HTMLButtonElement>('undo').disabled = undoStack.length === 0;
  $<HTMLButtonElement>('redo').disabled = redoStack.length === 0;
}

// ------------------------------------------------------------------ saving

let saveTimer: number | null = null;
function saveSoon(): void {
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    try {
      localStorage.setItem(STORAGE.current, layoutToFile(layout));
    } catch {
      status.textContent = 'Nie mogę zapisać w przeglądarce (brak miejsca?). Pobierz plik.';
    }
  }, 800);
}

function savedCities(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE.saves) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function showSaves(): void {
  const list = $<HTMLDivElement>('save-list');
  const saves = savedCities();
  const names = Object.keys(saves).sort();
  list.replaceChildren(
    ...(names.length === 0
      ? [Object.assign(document.createElement('p'), { className: 'hint', textContent: 'Nic jeszcze nie zapisano.' })]
      : names.map((name) => {
          const row = document.createElement('div');
          row.className = 'row';
          const open = Object.assign(document.createElement('button'), { textContent: name });
          open.style.flex = '1';
          open.addEventListener('click', () => {
            openLayout(layoutFromFile(saves[name]!), true);
            ($('saves-dialog') as HTMLDialogElement).close();
          });
          const remove = Object.assign(document.createElement('button'), { textContent: 'Usuń' });
          remove.addEventListener('click', () => {
            if (!confirm(`Usunąć „${name}”?`)) return;
            const all = savedCities();
            delete all[name];
            localStorage.setItem(STORAGE.saves, JSON.stringify(all));
            showSaves();
          });
          row.append(open, remove);
          return row;
        })),
  );
  $<HTMLInputElement>('save-name').value = layout.name;
}

function fileName(): string {
  return `miasto-${layout.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'hydra'}.json`;
}

// ------------------------------------------------------------------ opening a city

async function openLayout(next: CityLayout, keepUndo: boolean): Promise<void> {
  if (keepUndo && layout) remember();
  const fresh = !ground || ground.grid.size < 2 * (next.radius + 4) + 3;
  layout = next;
  selected = null;
  if (fresh) {
    status.textContent = 'Wczytuję tekstury…';
    ground = await makeGround(next.radius);
    syncGround(borderHexes(next.radius).map((h) => h));
    for (const h of borderHexes(next.radius)) ground.grid.setLook(h.q, h.r, { texture: textureOf('outside', next.biomes.values().next().value ?? 'hushedRuins'), rock: true });
  }
  syncGround([...layout.kinds.keys()].map(parseHexKey));
  for (const p of layout.pieces) picture(p.image);
  updateSelected();
  saveSoon();
  redraw();
}

function newFromTemplate(): void {
  const id = $<HTMLSelectElement>('template').value;
  const seed = Number($<HTMLInputElement>('seed').value) || 1;
  void openLayout(cityFromTemplate(data, id, seed), true);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

// ------------------------------------------------------------------ wiring

function wire(): void {
  const select = $<HTMLSelectElement>('template');
  for (const t of templates) select.append(new Option(t.name, t.id));
  $('new').addEventListener('click', () => {
    if (layout.pieces.length > 0 && !confirm('Zacząć nowe miasto? Bieżące możesz przywrócić przyciskiem ↶.')) return;
    newFromTemplate();
  });
  $('undo').addEventListener('click', undo);
  $('redo').addEventListener('click', redo);
  $('tool-move').addEventListener('click', () => setTool('move'));
  $('tool-paint').addEventListener('click', () => setTool('paint'));
  $('show-kinds').addEventListener('click', () => {
    showKinds = !showKinds;
    $('show-kinds').classList.toggle('on', showKinds);
    redraw();
  });
  const kinds = $<HTMLDivElement>('kinds');
  for (const k of KIND_INFO) {
    const b = document.createElement('button');
    b.innerHTML = `<span class="swatch" style="background:${k.colour}"></span>${k.label}`;
    b.dataset.kind = k.kind;
    b.classList.toggle('on', k.kind === brushKind);
    b.addEventListener('click', () => {
      brushKind = k.kind;
      for (const other of kinds.querySelectorAll('button')) other.classList.toggle('on', other === b);
    });
    kinds.append(b);
  }
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-size]')) {
    b.addEventListener('click', () => {
      brushSize = Number(b.dataset.size);
      for (const other of document.querySelectorAll('[data-size]')) other.classList.toggle('on', other === b);
    });
  }
  $('smaller').addEventListener('click', () => editSelected((p) => (p.scale = Math.max(0.1, p.scale / 1.1))));
  $('bigger').addEventListener('click', () => editSelected((p) => (p.scale = Math.min(4, p.scale * 1.1))));
  $('flip').addEventListener('click', () => editSelected((p) => (p.flip = !p.flip)));
  $('duplicate').addEventListener('click', duplicate);
  $('delete').addEventListener('click', deleteSelected);
  $<HTMLInputElement>('far').addEventListener('change', (e) => editSelected((p) => (p.far = (e.target as HTMLInputElement).checked)));
  $('search').addEventListener('input', refreshPalette);
  $('group-city').addEventListener('click', () => {
    paletteGroup = 'city';
    $('group-city').classList.add('on');
    $('group-all').classList.remove('on');
    refreshPalette();
  });
  $('group-all').addEventListener('click', () => {
    paletteGroup = 'all';
    $('group-all').classList.add('on');
    $('group-city').classList.remove('on');
    refreshPalette();
  });
  $('zoom-in').addEventListener('click', () => zoomAt(camera.zoom * 1.4, canvas.clientWidth / 2, canvas.clientHeight / 2));
  $('zoom-out').addEventListener('click', () => zoomAt(camera.zoom / 1.4, canvas.clientWidth / 2, canvas.clientHeight / 2));
  $('toggle-side').addEventListener('click', () => {
    $('side').classList.toggle('folded');
    redraw();
  });

  const send = $('send-dialog') as HTMLDialogElement;
  $('send').addEventListener('click', () => {
    $<HTMLInputElement>('name').value = layout.name;
    $<HTMLTextAreaElement>('notes').value = layout.notes;
    $('send-status').textContent = '';
    send.showModal();
  });
  const takeTexts = () => {
    const name = $<HTMLInputElement>('name').value.trim() || layout.name;
    const notes = $<HTMLTextAreaElement>('notes').value;
    if (name !== layout.name || notes !== layout.notes) {
      layout.name = name;
      layout.notes = notes;
      saveSoon();
    }
  };
  $('name').addEventListener('change', takeTexts);
  $('notes').addEventListener('change', takeTexts);
  $('download').addEventListener('click', () => {
    takeTexts();
    const blob = new Blob([layoutToFile(layout)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: fileName() });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    $('send-status').textContent = `Pobrano ${fileName()}. Wrzuć ten plik w czacie z Claude'em.`;
  });
  $('copy').addEventListener('click', async () => {
    takeTexts();
    try {
      await navigator.clipboard.writeText(layoutToFile(layout));
      $('send-status').textContent = 'Skopiowano. Wklej w czacie z Claude\'em.';
    } catch {
      $('send-status').textContent = 'Przeglądarka nie pozwoliła skopiować. Użyj „Pobierz plik”.';
    }
  });
  $('close-send').addEventListener('click', () => {
    takeTexts();
    send.close();
  });

  const saves = $('saves-dialog') as HTMLDialogElement;
  $('saves').addEventListener('click', () => {
    showSaves();
    saves.showModal();
  });
  $('save-as').addEventListener('click', () => {
    const name = $<HTMLInputElement>('save-name').value.trim();
    if (!name) return;
    layout.name = name;
    const all = savedCities();
    all[name] = layoutToFile(layout);
    try {
      localStorage.setItem(STORAGE.saves, JSON.stringify(all));
    } catch {
      alert('Brak miejsca w przeglądarce. Pobierz plik przyciskiem „Wyślij Claude\'owi”.');
    }
    saveSoon();
    showSaves();
  });
  $('close-saves').addEventListener('click', () => saves.close());
  $('blank').addEventListener('click', () => {
    void openLayout(blankCity(data), true);
    saves.close();
  });
  const file = $<HTMLInputElement>('file');
  const pickFile = () => file.click();
  $('import').addEventListener('click', pickFile);
  $('import2').addEventListener('click', pickFile);
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    file.value = '';
    if (!f) return;
    try {
      await openLayout(layoutFromFile(await f.text()), true);
      saves.close();
    } catch (error) {
      alert(error instanceof Error ? error.message : String(error));
    }
  });
}

async function start(): Promise<void> {
  wire();
  const params = new URLSearchParams(location.search);
  const saved = localStorage.getItem(STORAGE.current);
  let first: CityLayout | null = null;
  if (saved && !params.has('template')) {
    try {
      first = layoutFromFile(saved);
    } catch {
      first = null;
    }
  }
  const templateId = params.get('template') ?? templates[0]?.id;
  if (!first && templateId) first = cityFromTemplate(data, templateId, Number(params.get('seed') ?? 1));
  first ??= blankCity(data);
  if (templates.some((t) => t.id === first.template)) $<HTMLSelectElement>('template').value = first.template;
  $<HTMLInputElement>('seed').value = String(first.seed || 1);
  camera.zoom = Number(params.get('zoom') ?? (canvas.clientWidth < 700 ? 0.5 : 0.8));
  layout = first;
  await openLayout(first, false);
  refreshPalette();
  updateButtons();
  // For screenshots: ?select=<n> selects the n-th piece.
  const pick = params.get('select');
  if (pick !== null) select(layout.pieces[Number(pick)] ?? null);
  if (params.get('kinds') === '1') $('show-kinds').click();
  (window as unknown as { editorReady: () => boolean }).editorReady = () => !!ground && ground.dirty.size === 0;
}

void start();
