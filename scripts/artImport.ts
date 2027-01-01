// The art import, step by step, on plain RGBA pixels (scripts/art.mjs reads and writes the files and the manifest).
// A picture from GPT goes in; out come images at the game's exact size, ready for public/images/:
//   sprites:  magenta background removed, stray specks dropped, split into parts, trimmed, shrunk, placed in their box;
//   textures: squashed from a square to the camera angle (they fill the whole picture, no background);
//   cover:    a full-screen picture, cropped to the screen's shape and shrunk.
// Shrinking is pixel-art friendly: each game pixel takes the most common colour of the block of pixels it covers,
// so there are no blurred in-between colours.

import { isLifeStrip, isQuestFigure } from '../src/assets/density';

export interface Picture {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface ManifestEntry {
  file: string | null;
  width: number;
  height: number;
  frames?: number;
}

export type Align = 'center' | 'bottom' | 'top-right';

export interface ImportRule {
  /**
   * texture: fills the box, squashed; strip: fills the box like a texture, but seen from the front, so only cut to the
   * box's shape (walls); cover: fills the box keeping its shape, the overflow cut off; sprite: on magenta, trimmed and fitted.
   */
  fit: 'texture' | 'strip' | 'cover' | 'sprite';
  /**
   * A set of variants drawn apart on one picture (props, patches): it becomes a sheet of as many frames as there are
   * separate pieces (up to MAX_SET_PIECES), whatever the manifest's frame count says.
   */
  set?: boolean;
  /** Grey only, for images the game tints (head classes, mist, marks). */
  grey: boolean;
  /** Pieces drawn side by side on one picture, left to right; each becomes its own image, all at the same scale. */
  parts: Array<{ key: string; align: Align }>;
}

const TINTED = /^(battle_head|battle_head_jaw|battle_mist_puff|battle_shadow|battle_hex_mark|battle_hex_fill|map_glow|map_mark)$/;
/** battle_head_<class> and battle_head_<class>_jaw (battle_head_jaw itself is the tinted jaw, handled before). */
const CLASS_HEAD = /^battle_head_([a-z][A-Za-z]*?)(_jaw)?$/;
const STANDING = /^(battle_body|battle_enemy_.+|map_deco_.+|map_props_.+|map_clump_.+|map_landmark_.+|map_encounter_.+|map_place_.+|map_settlement_.+|map_(tree|castle|castle_open|passage_down|flame_shrine|flame_shrine_out|find|relight|broodling|lair|shrine|passage|muck|moisture|hydra|remains|hoard|muck_rich|moisture_rich|event|patrol|messenger|expedition|great_burning)|portrait_.+)$/;
/** Sets of variants on one picture (GAME_DESIGN.md §13, "Mapa bliżej Songs of Conquest"). */
const SET = /^(map_props_.+|map_patches_.+|map_current|map_corridor)$/;
/** A set keeps at most this many pieces. */
export const MAX_SET_PIECES = 12;
/** Open thresholds lie flat on the hex, centred on it, except the timber frame of the Old Workings, which stands. */
const STANDING_THRESHOLD = /^map_threshold_[A-Za-z]+$|^map_threshold_oldWorkings_open$/;

/** How a picture named after a manifest key is imported. */
export function ruleFor(key: string): ImportRule {
  if (key.startsWith('texture_wall_')) return { fit: 'strip', grey: false, parts: [{ key, align: 'center' }] };
  if (key.startsWith('texture_')) return { fit: 'texture', grey: false, parts: [{ key, align: 'center' }] };
  if (key.startsWith('discovery_') || key.startsWith('event_') || key.startsWith('talent_branch_')) return { fit: 'cover', grey: false, parts: [{ key, align: 'center' }] };
  if (SET.test(key)) return { fit: 'sprite', grey: false, set: true, parts: [{ key, align: STANDING.test(key) ? 'bottom' : 'center' }] };
  if (key === 'title_background' || key.startsWith('scene_generationEnd')) return { fit: 'cover', grey: false, parts: [{ key, align: 'center' }] };
  if (key === 'battle_head') {
    // The head and its lower jaw side by side; the jaw hangs under the head in the game (docs/ASSETS.md).
    return { fit: 'sprite', grey: true, parts: [{ key: 'battle_head', align: 'bottom' }, { key: 'battle_head_jaw', align: 'top-right' }] };
  }
  if (key === 'battle_head_jaw') return { fit: 'sprite', grey: true, parts: [{ key, align: 'top-right' }] };
  const classHead = CLASS_HEAD.exec(key);
  if (classHead) {
    // A class's own head, as battle_head but in its own colours: the game does not tint it (GAME_DESIGN.md §13).
    if (classHead[2]) return { fit: 'sprite', grey: false, parts: [{ key, align: 'top-right' }] };
    return { fit: 'sprite', grey: false, parts: [{ key, align: 'bottom' }, { key: `${key}_jaw`, align: 'top-right' }] };
  }
  const stands = STANDING.test(key) || STANDING_THRESHOLD.test(key) || isQuestFigure(key)
    || /^map_(mist_source_.+|bog|fungal_chimney|spore_bed|bellows)$/.test(key)
    || /^map_(cultists(?:_|$)|stairs_|passage_cinderShaft|trace_|cinderkin(?:_|$)|cinder_shaft$|event_|order_)/.test(key);
  return { fit: 'sprite', grey: TINTED.test(key), parts: [{ key, align: stands ? 'bottom' : 'center' }] };
}

/** Textures are drawn as squares straight from above; the game sees the ground from about 45°, so they get this flat. */
export const TEXTURE_SQUASH = 0.7;

export interface ImportResult {
  images: Array<{ key: string; picture: Picture; frames?: number }>;
  notes: string[];
}

/**
 * Imports one picture (or the frames of one animation, in order) for a manifest key.
 * `entries` are the manifest entries of every key the picture fills (several for a picture in parts).
 */
export function importArt(
  sources: Picture[], key: string, entries: Record<string, ManifestEntry>, palette: Rgb[] | null,
  replacements: { frame: number; source: Picture }[] = [],
): ImportResult {
  const rule = ruleFor(key);
  const notes: string[] = [];
  if (replacements.length && (!rule.set || sources.length !== 1)) throw new ImportError(`${key}: replacements need one base set`);
  for (const part of rule.parts) {
    if (!entries[part.key]) throw new ImportError(`${key}: the manifest has no image "${part.key}"`);
  }
  const finish = (picture: Picture): Picture => {
    let out = rule.grey ? toGrey(picture) : picture;
    if (palette && !rule.grey) out = toPalette(out, palette);
    return out;
  };

  if (key === 'texture_mist_surface' || key === 'map_mist_edge') {
    if (sources.length !== 1) throw new ImportError(`${key}: expected one mist layer`);
    return { images: [{ key, picture: shrinkMist(sources[0]!, entries[key]!) }], notes };
  }

  if (rule.fit !== 'sprite') {
    if (sources.length > 1) throw new ImportError(`${key}: textures and full-screen pictures have no frames`);
    const entry = entries[key]!;
    const source = sources[0]!;
    const crop = rule.fit === 'texture' ? centredCrop(source, 1) : centredCrop(source, entry.width / entry.height);
    if (rule.fit !== 'cover' && share(source, (r, g, b) => magentaness(r, g, b) >= 120) > 0.02) {
      notes.push(`${key}: a texture should fill the whole picture, but this one has magenta in it (did GPT draw a background?)`);
    }
    if (rule.fit === 'texture' && Math.abs(entry.height / entry.width - TEXTURE_SQUASH) > 0.02) {
      notes.push(`${key}: the manifest size ${entry.width}×${entry.height} is not a square squashed to ${TEXTURE_SQUASH}`);
    }
    return { images: [{ key, picture: finish(shrink(source, crop, entry.width, entry.height)) }], notes };
  }

  // A pre-aligned animation keeps the margins of its entire strip. Splitting
  // at transparent columns would recenter each pose and detach falling drops.
  const strip = sources[0]!;
  const box = entries[key]!;
  // Keep the standing canvas for raids. Likewise, one cell of still dust
  // contains several separate ridges that must stay together.
  if (/^map_(patches_stillDust|settlement_(village|mill|watchtower)_(damaged|ruin|drowned|emptied)|raid_(debris|dust)|villager_flee)$/.test(key)) {
    const width = box.width * (box.frames ?? 1);
    if (sources.length !== 1 || strip.width !== width || strip.height !== box.height) {
      throw new ImportError(`${key}: expected one aligned ${width}×${box.height} canvas`);
    }
    return { images: [{ key, picture: finish(removeMagenta(strip)), frames: box.frames }], notes };
  }
  if (isLifeStrip(key) && sources.length === 1 && !rule.set && box.frames && box.frames > 1 &&
      strip.width === box.width * box.frames && strip.height === box.height &&
      strip.data.some((value, i) => i % 4 === 3 && value === 0)) {
    return { images: [{ key, picture: finish(strip), frames: box.frames }], notes };
  }

  const cleaned = sources.map((s) => {
    const cutout = removeMagenta(s);
    // The thin trails of mist above the event markers have the backing
    // colour mixed into them. Despill before shrinking, retaining the
    // red of the hot vent and the violet caps of the fairy ring.
    if (key.startsWith('map_event_') || key === 'map_mist_source_oldWell' || key === 'map_fungal_chimney'
        || key === 'map_landmark_countingSquare' || /^map_(landmark|props|patches|clump)_hushedCity(?:_|$)/.test(key)) {
      const { data } = cutout;
      for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        const excess = Math.min(data[i]!, data[i + 2]!) - data[i + 1]!;
        if (excess < 12) continue;
        data[i + 2] = data[i + 2]! - excess;
        if (key !== 'map_event_heat') data[i] = data[i]! - excess;
      }
    }
    return dropSpecks(cutout);
  });
  cleaned.forEach((c, i) => {
    if (c.opaque === 0) throw new ImportError(`${key}${sources.length > 1 ? `, frame ${i + 1}` : ''}: nothing left after removing the magenta background`);
    if (c.magentaLeft > 0.01 * c.opaque) notes.push(`${key}: some purple or magenta is left: fine if the figure has purple, but check for holes or a pink edge`);
    if (c.opaque > 0.95 * sources[i]!.width * sources[i]!.height) notes.push(`${key}: almost nothing was removed: is the background really flat magenta?`);
  });

  // Several frames of one animation: one common box for all of them, so the character doesn't jump between frames.
  if (cleaned.length > 1) {
    if (rule.parts.length > 1) throw new ImportError(`${key}: a picture in parts can't have frames`);
    if (sources.some((s) => s.width !== sources[0]!.width || s.height !== sources[0]!.height)) {
      throw new ImportError(`${key}: all frames must be pictures of the same size`);
    }
    const entry = entries[key]!;
    const box = unionBox(cleaned.map((c) => c.box));
    const size = fitSize(box, entry, notes, key);
    const strip = blank(entry.width * cleaned.length, entry.height);
    cleaned.forEach((c, i) => paste(strip, place(shrink(c.picture, box, size.width, size.height), entry, rule.parts[0]!.align), i * entry.width, 0));
    return { images: [{ key, picture: finish(strip), frames: cleaned.length }], notes };
  }

  const only = cleaned[0]!;
  const entry = entries[key]!;
  if (entry.frames !== undefined || rule.set) {
    // A sprite sheet: the frames are separate figures on one picture, read left to right (a set: top row first).
    // In the Channels the two pebbles share one frame, as do the
    // carved block and its chips. Let splitPieces group loose fragments.
    const count = rule.set && key !== 'map_props_songChannels' ? Math.min(MAX_SET_PIECES, countPieces(only)) : entry.frames!;
    if (rule.set && count !== entry.frames) notes.push(`${key}: ${count} pieces found (the prompt asked for ${entry.frames ?? '?'}); the game uses all of them`);
    const pieces = splitPieces(only, count, key, rule.set);
    const scale = Math.min(...pieces.map((p) => Math.min(entry.width / p.box.width, entry.height / p.box.height)));
    const strip = blank(entry.width * pieces.length, entry.height);
    const sprites = pieces.map(piece => shrinkBy(piece, scale));
    const replaced = new Set<number>();
    for (const { frame, source } of replacements) {
      const old = sprites[frame - 1];
      if (!old || replaced.has(frame)) throw new ImportError(`${key}: missing or duplicate target frame ${frame}`);
      const piece = dropSpecks(removeMagenta(source));
      if (!piece.opaque) throw new ImportError(`${key}: empty replacement for frame ${frame}`);
      sprites[frame - 1] = shrinkBy(piece, Math.min(old.width / piece.box.width, old.height / piece.box.height));
      replaced.add(frame);
    }
    sprites.forEach((sprite, i) => paste(strip, place(sprite, entry, rule.parts[0]!.align), i * entry.width, 0));
    return { images: [{ key, picture: finish(strip), frames: pieces.length }], notes };
  }

  const pieces = rule.parts.length > 1 ? splitPieces(only, rule.parts.length, key) : [only];
  // All parts at the same scale (the one that makes every part fit its box), so they match in the game.
  const scale = Math.min(...pieces.map((p, i) => {
    const target = entries[rule.parts[i]!.key]!;
    return Math.min(target.width / p.box.width, target.height / p.box.height);
  }));
  if (scale > 1) notes.push(`${key}: the picture is smaller than the game image, it will look blocky`);
  const images = pieces.map((p, i) => {
    const part = rule.parts[i]!;
    const sprite = shrinkBy(p, scale, part.key === 'map_hydra');
    return { key: part.key, picture: finish(place(sprite, entries[part.key]!, part.align)) };
  });
  return { images, notes };
}

export class ImportError extends Error {}

// ------------------------------------------------------------------ background and pieces

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Cleaned {
  picture: Picture;
  box: Box;
  opaque: number;
  magentaLeft: number;
}

/** What part of a picture's pixels pass a test. */
function share(picture: Picture, test: (r: number, g: number, b: number) => boolean): number {
  let count = 0;
  for (let i = 0; i < picture.data.length; i += 4) if (test(picture.data[i]!, picture.data[i + 1]!, picture.data[i + 2]!)) count++;
  return count / (picture.width * picture.height);
}

/** How strongly a colour leans to magenta: both red and blue above green. */
function magentaness(r: number, g: number, b: number): number {
  return Math.abs(r - b) < Math.min(r, b) - g ? Math.min(r, b) - g : 0;
}

/** Clearly background: GPT never paints exactly #FF00FF, but its magenta is always at least this magenta (red and blue above green). */
const BACKGROUND_MAGENTANESS = 170;
/** A soft-edge pixel is the background mixed into a colour of the figure next to it: at least this share of background... */
const EDGE_MIN_MIX = 0.15;
/** ...within this distance (RGB) of such a mix, and each channel between the two colours, give or take EDGE_SLACK. */
const EDGE_TOLERANCE = 32;
const EDGE_SLACK = 10;
/** Magenta in shadow (GPT likes to darken the background under a figure) keeps almost no green: at most this share of red and blue. */
const SHADOW_GREEN = 0.12;
/**
 * Reddish magenta, with red above blue and little green, is the background bleeding into a warm figure (brown, green,
 * red): purple in a figure leans to blue instead (violet, lilac, the mycelium's glow), so it is not taken for this.
 */
const WARM_EDGE_GREEN = 0.45;

/**
 * Makes the magenta background see-through: every clearly magenta pixel (holes inside the figure too), then, from the
 * background inwards, its shadows and the soft edge around the figure: pixels that are the background mixed into a
 * colour of the figure next to them, or reddish magenta. Purple and pink in the figure stay, even where they touch
 * the background.
 */
export function removeMagenta(source: Picture): Picture {
  const { width, height } = source;
  const data = new Uint8ClampedArray(source.data);
  const background = new Uint8Array(width * height);
  const queue: number[] = [];
  let [sumR, sumG, sumB, painted] = [0, 0, 0, 0];
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 4]!;
    const g = data[i * 4 + 1]!;
    const b = data[i * 4 + 2]!;
    const clear = data[i * 4 + 3]! < 128;
    if (clear || (magentaness(r, g, b) >= BACKGROUND_MAGENTANESS && r >= 150 && b >= 150)) {
      background[i] = 1;
      queue.push(i);
      if (!clear) {
        sumR += r;
        sumG += g;
        sumB += b;
        painted++;
      }
    }
  }
  // The background's own colour, as GPT painted it this time.
  const bg: Rgb = painted > 0 ? [sumR / painted, sumG / painted, sumB / painted] : [255, 0, 255];

  /** Is pixel n more background: magenta in shadow, or the background mixed into a colour of the figure next to it? */
  const joinsBackground = (n: number, x: number, y: number): boolean => {
    const p: Rgb = [data[n * 4]!, data[n * 4 + 1]!, data[n * 4 + 2]!];
    if (magentaness(p[0], p[1], p[2]) < 50) return false;
    if (p[1] <= SHADOW_GREEN * Math.min(p[0], p[2]) + 6) return true;
    if (p[0] > p[2] + 16 && p[1] <= WARM_EDGE_GREEN * p[2]) return true;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const qx = x + dx;
        const qy = y + dy;
        if ((dx === 0 && dy === 0) || qx < 0 || qy < 0 || qx >= width || qy >= height) continue;
        const q = qy * width + qx;
        if (background[q]) continue;
        const c: Rgb = [data[q * 4]!, data[q * 4 + 1]!, data[q * 4 + 2]!];
        const d = [bg[0] - c[0], bg[1] - c[1], bg[2] - c[2]] as const;
        const length2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
        if (length2 < 60 * 60) continue; // background-coloured itself: tells nothing about the figure
        const e = [p[0] - c[0], p[1] - c[1], p[2] - c[2]] as const;
        const mix = (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / length2;
        if (mix < EDGE_MIN_MIX || mix > 1) continue;
        if (Math.hypot(e[0] - mix * d[0], e[1] - mix * d[1], e[2] - mix * d[2]) > EDGE_TOLERANCE) continue;
        const between = [0, 1, 2].every((k) => p[k]! >= Math.min(bg[k]!, c[k]!) - EDGE_SLACK && p[k]! <= Math.max(bg[k]!, c[k]!) + EDGE_SLACK);
        if (between) return true;
      }
    }
    return false;
  };

  while (queue.length > 0) {
    const i = queue.pop()!;
    const x = i % width;
    const y = (i - x) / width;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const n = ny * width + nx;
      if (background[n] || !joinsBackground(n, nx, ny)) continue;
      background[n] = 1;
      queue.push(n);
    }
  }
  for (let i = 0; i < width * height; i++) data[i * 4 + 3] = background[i] ? 0 : 255;
  return { width, height, data };
}

/** Groups of touching opaque pixels (diagonals count), each with its size and bounding box. */
function findPieces(picture: Picture): { labels: Int32Array; pieces: Array<Box & { area: number; label: number }> } {
  const { width, height, data } = picture;
  const labels = new Int32Array(width * height).fill(-1);
  const pieces: Array<Box & { area: number; label: number }> = [];
  const stack: number[] = [];
  for (let start = 0; start < width * height; start++) {
    if (labels[start] !== -1 || data[start * 4 + 3] === 0) continue;
    const label = pieces.length;
    let [minX, minY, maxX, maxY, area] = [width, height, -1, -1, 0];
    labels[start] = label;
    stack.push(start);
    while (stack.length > 0) {
      const i = stack.pop()!;
      const x = i % width;
      const y = (i - x) / width;
      area++;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const n = ny * width + nx;
          if (labels[n] !== -1 || data[n * 4 + 3] === 0) continue;
          labels[n] = label;
          stack.push(n);
        }
      }
    }
    pieces.push({ x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1, area, label });
  }
  return { labels, pieces };
}

/** Drops stray specks (tiny pieces far smaller than the figure) and measures what is left. */
export function dropSpecks(picture: Picture): Cleaned {
  const { labels, pieces } = findPieces(picture);
  const largest = Math.max(0, ...pieces.map((p) => p.area));
  const keep = new Set(pieces.filter((p) => p.area >= Math.max(4, largest * 0.005)).map((p) => p.label));
  const data = new Uint8ClampedArray(picture.data);
  let opaque = 0;
  let magentaLeft = 0;
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] === -1) continue;
    if (!keep.has(labels[i]!)) {
      data[i * 4 + 3] = 0;
      continue;
    }
    opaque++;
    if (magentaness(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!) >= 50) magentaLeft++;
  }
  const kept = pieces.filter((p) => keep.has(p.label));
  return { picture: { ...picture, data }, box: unionBox(kept), opaque, magentaLeft };
}

/**
 * Splits a cleaned picture into `count` pieces, left to right: the `count` biggest pieces, each also taking the
 * smaller bits nearest to it (a tooth or a glint drawn apart from the rest).
 */
/** How many separate figures a set has: pieces at least SET_PIECE_SHARE of the biggest one; smaller bits join the nearest. */
const SET_PIECE_SHARE = 0.03;
function countPieces(cleaned: Cleaned): number {
  const { pieces } = findPieces(cleaned.picture);
  const largest = Math.max(0, ...pieces.map((p) => p.area));
  return pieces.filter((p) => p.area >= largest * SET_PIECE_SHARE).length;
}

function splitPieces(cleaned: Cleaned, count: number, key: string, rows = false): Cleaned[] {
  const { labels, pieces } = findPieces(cleaned.picture);
  const bySize = [...pieces].sort((a, b) => b.area - a.area);
  const main = bySize.slice(0, count);
  const second = bySize[count];
  const minShare = rows ? SET_PIECE_SHARE : 0.05;
  if (main.length < count || main[count - 1]!.area < bySize[0]!.area * minShare) {
    const big = bySize.filter((p) => p.area >= bySize[0]!.area * 0.05).length;
    throw new ImportError(`${key}: expected ${count} separate pieces, found ${big}. They must not touch each other.`);
  }
  if (!rows && second && second.area >= bySize[0]!.area * 0.25) {
    throw new ImportError(`${key}: expected ${count} separate pieces, found more. Remove the extra ones or join them.`);
  }
  if (rows) {
    // Top row first, each row left to right: a piece starts a new row when it lies wholly below the row's first one.
    main.sort((a, b) => a.y - b.y);
    const ordered: typeof main = [];
    while (main.length > 0) {
      const first = main[0]!;
      const row = main.filter((p) => p.y < first.y + first.height);
      row.sort((a, b) => a.x - b.x);
      ordered.push(...row);
      for (const p of row) main.splice(main.indexOf(p), 1);
    }
    main.push(...ordered);
  } else main.sort((a, b) => a.x - b.x);
  const owner = new Map<number, number>();
  for (const p of pieces) {
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2;
    let best = 0;
    let bestDistance = Infinity;
    main.forEach((m, i) => {
      const dx = Math.max(m.x - cx, 0, cx - (m.x + m.width));
      const dy = Math.max(m.y - cy, 0, cy - (m.y + m.height));
      const d = Math.hypot(dx, dy);
      if (d < bestDistance) [best, bestDistance] = [i, d];
    });
    owner.set(p.label, best);
  }
  return main.map((_, index) => {
    const data = new Uint8ClampedArray(cleaned.picture.data);
    for (let i = 0; i < labels.length; i++) {
      if (labels[i] !== -1 && owner.get(labels[i]!) !== index) data[i * 4 + 3] = 0;
    }
    const mine = pieces.filter((p) => owner.get(p.label) === index);
    return { picture: { ...cleaned.picture, data }, box: unionBox(mine), opaque: mine.reduce((s, p) => s + p.area, 0), magentaLeft: 0 };
  });
}

// ------------------------------------------------------------------ shrinking and placing

/** Average premultiplied colours so wisps retain their partial coverage and clear pixels don't leave black rims. */
function shrinkMist(source: Picture, { width, height }: ManifestEntry): Picture {
  const out = blank(width, height);
  for (let y = 0; y < height; y++) {
    const top = Math.floor(y * source.height / height);
    const bottom = Math.max(top + 1, Math.floor((y + 1) * source.height / height));
    for (let x = 0; x < width; x++) {
      const left = Math.floor(x * source.width / width);
      const right = Math.max(left + 1, Math.floor((x + 1) * source.width / width));
      let a = 0, r = 0, g = 0, b = 0;
      for (let sy = top; sy < bottom; sy++) {
        for (let sx = left; sx < right; sx++) {
          const i = (sy * source.width + sx) * 4;
          const alpha = source.data[i + 3]!;
          a += alpha;
          r += source.data[i]! * alpha;
          g += source.data[i + 1]! * alpha;
          b += source.data[i + 2]! * alpha;
        }
      }
      // Even the densest part of the mist must leave the terrain visible.
      if (a) out.data.set([r / a, g / a, b / a, 0.6 * a / ((bottom - top) * (right - left))], 4 * (y * width + x));
    }
  }
  return out;
}

/** Feather opposite edges of a repeating material in place. Cliff tops and bottoms never meet. */
export function wrapTile({ width, height, data }: Picture, vertical: boolean): void {
  function join(lines: number, length: number, stride: number, step: number): void {
    const band = Math.round(length / 16);
    for (let line = 0; line < lines; line++) {
      for (let d = 0; d < band; d++) {
        const l = 4 * (line * stride + d * step);
        const r = 4 * (line * stride + (length - 1 - d) * step);
        const weight = 0.5 * (1 - d / band) ** 2;
        const al = data[l + 3]!, ar = data[r + 3]!;
        const left = al * (1 - weight) + ar * weight;
        const right = ar * (1 - weight) + al * weight;
        for (let c = 0; c < 3; c++) {
          const a = data[l + c]! * al, b = data[r + c]! * ar;
          data[l + c] = left ? (a * (1 - weight) + b * weight) / left : 0;
          data[r + c] = right ? (b * (1 - weight) + a * weight) / right : 0;
        }
        data[l + 3] = left;
        data[r + 3] = right;
      }
    }
  }
  join(height, width, width, 1);
  if (vertical) join(width, height, 1, width);
}

/** The biggest box of the given shape (width / height) in the middle of the picture. */
export function centredCrop(picture: Picture, aspect: number): Box {
  const width = Math.min(picture.width, Math.round(picture.height * aspect));
  const height = Math.min(picture.height, Math.round(width / aspect));
  return { x: Math.floor((picture.width - width) / 2), y: Math.floor((picture.height - height) / 2), width, height };
}

/**
 * Shrinks the `box` part of a picture to width × height. Each new pixel covers a block of old ones and takes their
 * most common colour (similar colours count together); it is see-through if most of the block is.
 */
export function shrink(source: Picture, box: Box, width: number, height: number, preserveHighlights = false): Picture {
  const out = blank(width, height);
  const counts = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let oy = 0; oy < height; oy++) {
    const y0 = box.y + Math.floor((oy * box.height) / height);
    const y1 = Math.max(y0 + 1, box.y + Math.floor(((oy + 1) * box.height) / height));
    for (let ox = 0; ox < width; ox++) {
      const x0 = box.x + Math.floor((ox * box.width) / width);
      const x1 = Math.max(x0 + 1, box.x + Math.floor(((ox + 1) * box.width) / width));
      counts.clear();
      let clear = 0;
      let total = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * source.width + x) * 4;
          total++;
          if (source.data[i + 3]! < 128) {
            clear++;
            continue;
          }
          const r = source.data[i]!;
          const g = source.data[i + 1]!;
          const b = source.data[i + 2]!;
          const bucket = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
          const c = counts.get(bucket);
          if (c) {
            c.n++;
            c.r += r;
            c.g += g;
            c.b += b;
          } else counts.set(bucket, { n: 1, r, g, b });
        }
      }
      if (clear * 2 > total || counts.size === 0) continue;
      let best = { n: 0, r: 0, g: 0, b: 0 };
      let bestScore = 0;
      for (const c of counts.values()) {
        // On the tiny map hydra, the dark outline can swallow the eyes, fangs and bronze ridges.
        // Give brighter clusters more votes while still picking a single colour from the art.
        const weight = preserveHighlights ? (1 + (c.r + c.g + c.b) / (255 * c.n)) ** 2 : 1;
        if (c.n * weight > bestScore) {
          best = c;
          bestScore = c.n * weight;
        }
      }
      const o = (oy * width + ox) * 4;
      out.data[o] = Math.round(best.r / best.n);
      out.data[o + 1] = Math.round(best.g / best.n);
      out.data[o + 2] = Math.round(best.b / best.n);
      out.data[o + 3] = 255;
    }
  }
  return out;
}

/** Shrinks a cleaned piece by a scale factor (its trimmed box times the scale, at least 1 pixel). */
function shrinkBy(piece: Cleaned, scale: number, preserveHighlights = false): Picture {
  const width = Math.max(1, Math.round(piece.box.width * scale));
  const height = Math.max(1, Math.round(piece.box.height * scale));
  return shrink(piece.picture, piece.box, width, height, preserveHighlights);
}

/** The size a trimmed box gets when fitted into an entry's box, keeping its shape. */
function fitSize(box: Box, entry: ManifestEntry, notes: string[], key: string): { width: number; height: number } {
  const scale = Math.min(entry.width / box.width, entry.height / box.height);
  if (scale > 1) notes.push(`${key}: the picture is smaller than the game image, it will look blocky`);
  return { width: Math.max(1, Math.round(box.width * scale)), height: Math.max(1, Math.round(box.height * scale)) };
}

/** Puts a shrunk figure into an empty image the size of the manifest entry. */
function place(figure: Picture, entry: ManifestEntry, align: Align): Picture {
  const out = blank(entry.width, entry.height);
  const x = align === 'top-right' ? entry.width - figure.width : Math.floor((entry.width - figure.width) / 2);
  const y = align === 'bottom' ? entry.height - figure.height : align === 'top-right' ? 0 : Math.floor((entry.height - figure.height) / 2);
  paste(out, figure, x, y);
  return out;
}

function paste(into: Picture, figure: Picture, left: number, top: number): void {
  for (let y = 0; y < figure.height; y++) {
    for (let x = 0; x < figure.width; x++) {
      const tx = left + x;
      const ty = top + y;
      if (tx < 0 || ty < 0 || tx >= into.width || ty >= into.height) continue;
      const from = (y * figure.width + x) * 4;
      if (figure.data[from + 3] === 0) continue;
      into.data.set(figure.data.subarray(from, from + 4), (ty * into.width + tx) * 4);
    }
  }
}

function blank(width: number, height: number): Picture {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}

function unionBox(boxes: Box[]): Box {
  if (boxes.length === 0) return { x: 0, y: 0, width: 1, height: 1 };
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const right = Math.max(...boxes.map((b) => b.x + b.width));
  const bottom = Math.max(...boxes.map((b) => b.y + b.height));
  return { x, y, width: right - x, height: bottom - y };
}

// ------------------------------------------------------------------ colours

export type Rgb = [number, number, number];

/** Grey only, stretched so the brightest part is white: the game tints it, and white takes the tint fully. */
export function toGrey(picture: Picture): Picture {
  const data = new Uint8ClampedArray(picture.data);
  const levels: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    levels.push(0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!);
  }
  levels.sort((a, b) => a - b);
  const bright = Math.max(1, levels[Math.floor(levels.length * 0.98)] ?? 255);
  for (let i = 0; i < data.length; i += 4) {
    const level = Math.min(255, Math.round(((0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!) * 255) / bright));
    data[i] = data[i + 1] = data[i + 2] = level;
  }
  return { ...picture, data };
}

/** Every colour replaced by the nearest colour of the palette (as the eye sees it, roughly). */
export function toPalette(picture: Picture, palette: Rgb[]): Picture {
  const data = new Uint8ClampedArray(picture.data);
  const cache = new Map<number, Rgb>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const key = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
    let near = cache.get(key);
    if (!near) {
      near = nearest([data[i]!, data[i + 1]!, data[i + 2]!], palette);
      cache.set(key, near);
    }
    data.set(near, i);
  }
  return { ...picture, data };
}

function nearest(c: Rgb, palette: Rgb[]): Rgb {
  let best = palette[0]!;
  let bestDistance = Infinity;
  for (const p of palette) {
    // "Redmean" distance: plain RGB distance weighted the way the eye weighs red, green and blue.
    const rm = (c[0] + p[0]) / 2;
    const dr = c[0] - p[0];
    const dg = c[1] - p[1];
    const db = c[2] - p[2];
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bestDistance) [best, bestDistance] = [p, d];
  }
  return best;
}

export function parseHexColor(hex: string): Rgb {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ------------------------------------------------------------------ manifest

/** The manifest written back the way it is laid out by hand: one image per line. */
export function formatManifest(manifest: { images: Record<string, ManifestEntry> }): string {
  const lines = Object.entries(manifest.images).map(([key, e]) => {
    const frames = e.frames !== undefined ? `, "frames": ${e.frames}` : '';
    return `    ${JSON.stringify(key)}: { "file": ${JSON.stringify(e.file)}, "width": ${e.width}, "height": ${e.height}${frames} }`;
  });
  return `{\n  "images": {\n${lines.join(',\n')}\n  }\n}\n`;
}
