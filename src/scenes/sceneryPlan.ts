// Where the scenery of the map stands (GAME_DESIGN.md §13): props, flat patches and big clumps, laid out
// once per map from the map and its seed. Plain TypeScript, no Phaser, so it can be tested (tests/sceneryPlan.test.ts).
//
// Piotr's note of 2026-12-22: pictures were too big, scattered evenly like confetti, or repeated like a copy-paste.
// So the layout follows a few rules, all numbers in biomes.json `sceneryLayout`:
// - every picture has a role (tall, bush, small, story) with its own size range, so a spire is never a crumb's size;
// - a low, smooth noise splits each chamber into lush and bare parts (`bareShare`), different in every world;
// - props come in groups: a tall or bushy one in the middle, smaller ones round it, of one or two kinds only, and a
//   group that starts by a wall or a shore runs along it, so the pictures read as one thing that continues;
// - a story prop (a cart, a helmet) or story patch (footprints) comes at most once per chamber, never near a copy;
// - the same tall or bushy prop is never near a copy of itself in another group, nor the same big clump;
// - patches of one kind cover a stretch of ground (a second noise picks the kind), not every hex a different one;
// - hexes beside a thing on the map (a place, an enemy, the lair) get only small pieces, so things stay readable.

import { GLOWING_DECORATIONS } from '../assets/mapArt';
import type { DecorationKind } from '../assets/mapArt';
import type { GameData } from '../data';
import { hex, hexDistance, hexKey, hexNeighbors } from '../sim/hex';
import type { Hex } from '../sim/hex';
import type { Tile } from '../sim/map';
import { Rng } from '../sim/rng';

export type PropRole = 'tall' | 'bush' | 'small' | 'story';

/** One prop a biome can show: a frame of its props sheet, or one of the older single pictures. */
export interface PropKind {
  image: string;
  frame?: number;
  role: PropRole;
  /** Stands in water (reeds, lilies); the others stand on dry ground. */
  wet: boolean;
  glow: boolean;
  /** Lies flat (a puddle): no contact shadow. */
  flat?: boolean;
  /** Its own size against its role's (biomes.json propScales): a helmet is far smaller than a bush. */
  size?: number;
}

export interface PatchKind {
  image: string;
  frame: number;
  story: boolean;
  onWater: boolean;
  onLand: boolean;
}

export interface ClumpKind {
  image: string;
  /** May stand in water. */
  wet: boolean;
  /** Its own size against the usual (biomes.json clumpScales). */
  size?: number;
}

/** What a biome has to lay out. `unit` scales its props (the older 14-unit pictures are drawn bigger than the sheets). */
export interface SceneryKit {
  props: PropKind[];
  patches: PatchKind[];
  clumps: ClumpKind[];
  /** One purely scenic landmark on the surface. Underground landmarks are interactive objects. */
  landmark?: string;
  unit: number;
  /** Props that look good together (biomes.json propCombos): the first leads a group, the others go round it. */
  combos?: PropKind[][];
  /** Hexes in a group, instead of the layout's (loose finds come in ones and twos). */
  groupSize?: Range;
  /** The leading prop stands once in a group, not in every core hex (made things, not growing ones). */
  leaderOnce?: boolean;
}

/** Older single pictures by role, for a biome without its props sheet (they are drawn this much bigger). */
const DECORATION_ROLES: Record<DecorationKind, PropRole> = {
  stalagmite: 'tall',
  brokenPillar: 'tall',
  reeds: 'tall',
  mushroom: 'bush',
  glowMushroom: 'bush',
  crystal: 'bush',
  roots: 'bush',
  sprout: 'bush',
  urn: 'story',
  bones: 'small',
  pebbles: 'small',
  puddle: 'small',
};
const DECORATION_UNIT = 1.5;

/**
 * Everything a biome can lay out, with each picture's role, from biomes.json and the pictures that exist:
 * `frames(key)` is how many frames a sheet has (1 for a single picture), 0 while it has no picture.
 */
export function kitFromData(data: GameData, biome: string, frames: (key: string) => number, level = 1): SceneryKit {
  const def = data.biomes.biomes[biome];
  const s = def?.scenery;
  // What this level lets the biome show (depths.json levels[].scenery): the Hushed come in pieces before they come whole.
  const here = data.depths.levels.find((l) => l.level === level)?.scenery?.[biome];
  const sheet = frames(`map_props_${biome}`);
  const minus1 = (numbers: readonly number[] | undefined) => (numbers ?? []).map((n) => n - 1);
  const clumps = (s?.clumps ?? [])
    .filter((name) => frames(`map_clump_${biome}_${name}`) > 0 && (!here?.onlyClumps || here.onlyClumps.includes(name)))
    .map((name) => ({ image: `map_clump_${biome}_${name}`, wet: (s?.clumpsInWater ?? []).includes(name), size: s?.clumpScales?.[name] ?? 1 }));
  let props: PropKind[];
  let unit = 1;
  if (sheet > 0) {
    const [rare, tall, small, inWater, glowing] = [s?.rareProps, s?.tallProps, s?.smallProps, s?.propsInWater, s?.glowingProps].map(minus1) as number[][];
    // Pictures that are curios here (curios.json) are never plain scenery, so a thing with a glow has no look-alike.
    const unusedProps = minus1(s?.unusedProps);
    const curioFrames = new Set(Object.values(data.curios?.curios ?? {}).filter((c) => c.biome === biome).map((c) => c.picture - 1));
    props = Array.from({ length: sheet }, (_, frame): PropKind => ({
      image: `map_props_${biome}`,
      frame,
      role: rare!.includes(frame) ? 'story' : tall!.includes(frame) ? 'tall' : small!.includes(frame) ? 'small' : 'bush',
      wet: inWater!.includes(frame),
      glow: glowing!.includes(frame),
      size: s?.propScales?.[String(frame + 1)] ?? 1,
    })).filter((kind) => kind.frame === undefined || (!curioFrames.has(kind.frame) && !unusedProps.includes(kind.frame) && (!here?.onlyProps || here.onlyProps.includes(kind.frame + 1))));
  } else {
    unit = DECORATION_UNIT;
    props = [...new Set(def?.decorations ?? [])].map((kind) => ({
      image: `map_deco_${kind}`,
      role: DECORATION_ROLES[kind],
      wet: kind === 'reeds',
      glow: GLOWING_DECORATIONS.includes(kind),
      flat: kind === 'puddle',
    }));
  }
  const inWater = minus1(s?.patchesInWater);
  const onLand = s?.patchesOnLand ? minus1(s.patchesOnLand) : null;
  const stories = minus1(s?.storyPatches);
  const unusedPatches = minus1(s?.unusedPatches);
  const patches = Array.from({ length: frames(`map_patches_${biome}`) }, (_, frame) => ({
    image: `map_patches_${biome}`,
    frame,
    story: stories.includes(frame),
    onWater: inWater.includes(frame),
    onLand: onLand === null || onLand.includes(frame),
  })).filter((kind) => !unusedPatches.includes(kind.frame));
  // Story props stay once per chamber, so they never join a combo.
  const combos = (s?.propCombos ?? [])
    .map((numbers) => numbers.map((n) => props.find((k) => k.frame === n - 1)).filter((k): k is PropKind => k !== undefined && k.role !== 'story'))
    .filter((combo) => combo.length >= 2);
  const landmark = `map_landmark_${biome}`;
  const groupSize = here?.groupSize ?? s?.groupSize;
  const leaderOnce = here?.leaderOnce ?? s?.leaderOnce;
  return { props, patches, clumps, unit, combos,
    ...(groupSize ? { groupSize } : {}),
    ...(leaderOnce ? { leaderOnce } : {}),
    ...(biome === data.biomes.surfaceBiome && frames(landmark) > 0 ? { landmark } : {}) };
}

type Range = readonly [number, number];

export interface SceneryLayout {
  bareShare: number;
  groupSpacing: number;
  groupSize: Range;
  storyChance: number;
  storySpacing: number;
  sameImageSpacing: number;
  looseSmallChance: number;
  patchChance: { lush: number; bare: number };
  patchAlpha: number;
  /** How far in from a patch's outline its edge fades, as a share of the picture's height (featherEdges.ts). */
  patchSoftEdge: number;
  scale: { tall: Range; bush: Range; small: Range; story: Range; patch: Range; clump: Range };
  clumps: { oneFrom: number; twoFrom: number; awayFromLair: number; spacing: number };
}

export interface ScenePiece {
  hex: Hex;
  layer: 'patch' | 'prop' | 'clump';
  image: string;
  frame?: number;
  role?: PropRole;
  /** Offset of its feet (its middle, for a patch) from the hex's middle, in map units. */
  dx: number;
  dy: number;
  scale: number;
  flip: boolean;
  glow: boolean;
  flat: boolean;
  /** A big clump: the hexes it stands over. */
  covers?: Hex[];
}

export interface SceneryMap {
  tiles: ReadonlyMap<string, Tile>;
  chambers: readonly { readonly hexes: readonly Hex[] }[];
  lair: Hex | null;
}

export interface SceneryPlan {
  /** What stands on each hex, by hexKey, back to front. */
  byHex: Map<string, ScenePiece[]>;
  clumps: ScenePiece[];
}

/** Where pieces stand within a hex (map units from its middle): back left, back right, front. */
const SLOTS: readonly { x: number; y: number }[] = [
  { x: -6, y: -3 },
  { x: 6, y: -2 },
  { x: 0, y: 5 },
];
/** A lone leading prop stands a little back of the middle. */
const LEAD_SLOT = { x: 0, y: -2 };
/** Tall props of a group at most (a row of identical timber props looks stamped; 2026-12-29). */
const MAX_TALL_IN_GROUP = 2;
/** The noise that splits chambers into lush and bare parts changes over about this many hexes. */
const DENSITY_WAVELENGTH = 4.5;
/** The noise that picks a patch's kind changes over about this many hexes. */
const PATCH_WAVELENGTH = 6;

/** Flat coordinates of a hex (neighbours 1 apart), so the noise is round, not skewed along an axis. */
function flat(h: Hex): { x: number; y: number } {
  return { x: h.q + h.r / 2, y: (h.r * Math.sqrt(3)) / 2 };
}

function hash(seed: number, x: number, y: number): number {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1): close points get close values. Two octaves, so the edges are not too round. */
export function valueNoise(seed: number, x: number, y: number): number {
  const octave = (s: number, px: number, py: number): number => {
    const x0 = Math.floor(px);
    const y0 = Math.floor(py);
    const fx = px - x0;
    const fy = py - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = hash(s, x0, y0) + (hash(s, x0 + 1, y0) - hash(s, x0, y0)) * sx;
    const b = hash(s, x0, y0 + 1) + (hash(s, x0 + 1, y0 + 1) - hash(s, x0, y0 + 1)) * sx;
    return a + (b - a) * sy;
  };
  return octave(seed, x, y) * 0.7 + octave((seed ^ 0x5bd1e995) >>> 0, x * 2.3 + 17, y * 2.3 + 31) * 0.3;
}

function inRange(rng: Rng, [from, to]: Range): number {
  return from + (to - from) * rng.next();
}

/** Fields have no chambers. Group nearby fields into districts to give the rare
 * pictures and patches the same breathing room as in an underground chamber.
 * The existing renderer still tends the forests and the river's reeds. */
export function planSurfaceScenery(tiles: ReadonlyMap<string, Tile>, seed: number, kit: SceneryKit, layout: SceneryLayout): SceneryPlan {
  const districts = new Map<string, { hexes: Hex[] }>();
  const blocked = new Set<string>();
  const span = layout.clumps.spacing;
  for (const [key, tile] of tiles) {
    if (tile.terrain !== 'field' && tile.terrain !== 'hill') {
      blocked.add(key);
      continue;
    }
    const { x, y } = flat(tile.hex);
    const id = `${Math.floor(x / span)},${Math.floor(y / span)}`;
    const district = districts.get(id) ?? { hexes: [] };
    district.hexes.push(tile.hex);
    districts.set(id, district);
  }
  // Without a props sheet, leave the original single decorations to MapScene.
  const fields = { ...kit, props: kit.props.filter(p => p.frame !== undefined) };
  const chambers = [...districts.values()].sort((a, b) => b.hexes.length - a.hexes.length);
  return planScenery({ tiles, chambers, lair: null }, seed ^ 0x6d3e, () => fields, layout, blocked);
}

/**
 * Lays out the scenery of a map. The same map and seed always give the same layout.
 * `blocked`: hexes that must stay clear besides those with a thing or a fast lane (e.g. a current's way).
 */
export function planScenery(map: SceneryMap, seed: number, kitOf: (biome: string) => SceneryKit, layout: SceneryLayout, blocked: ReadonlySet<string> = new Set()): SceneryPlan {
  const rng = new Rng((seed ^ 0x5ce4e) >>> 0);
  const tileAt = (h: Hex) => map.tiles.get(hexKey(h));
  const open = (h: Hex) => {
    const t = tileAt(h);
    return t !== undefined && t.terrain !== 'rock';
  };
  const wet = (t: Tile) => t.terrain === 'water';
  const free = (t: Tile) => t.terrain !== 'rock' && t.region !== 'outside' && t.object === null && !t.lane && !blocked.has(hexKey(t.hex));
  // Beside a thing (or the lair): only small pieces, so a place or an enemy never hides in the scenery.
  const things = [...map.tiles.values()].filter((t) => t.object !== null).map((t) => t.hex);
  const nearThing = (h: Hex, within: number) => (map.lair !== null && hexDistance(h, map.lair) <= within) || things.some((at) => hexDistance(at, h) <= within);
  const crowded = (h: Hex) => nearThing(h, 1);

  const byHex = new Map<string, ScenePiece[]>();
  const add = (piece: ScenePiece) => {
    const key = hexKey(piece.hex);
    const list = byHex.get(key) ?? [];
    list.push(piece);
    byHex.set(key, list);
  };
  const piecesOn = (h: Hex) => byHex.get(hexKey(h))?.filter((p) => p.layer === 'prop').length ?? 0;
  /** Where each picture already stands (image#frame), for keeping copies apart. */
  const placed = new Map<string, Hex[]>();
  const nameOf = (image: string, frame?: number) => (frame === undefined ? image : `${image}#${frame}`);
  const nearCopy = (name: string, h: Hex, spacing: number) => (placed.get(name) ?? []).some((at) => hexDistance(at, h) < spacing);
  const remember = (name: string, h: Hex) => placed.set(name, [...(placed.get(name) ?? []), h]);

  // Zones: each chamber, the lair's swamp, and the rest (corridors, pockets) together.
  const inChamber = new Set<string>();
  const zones: Tile[][] = [];
  for (const chamber of map.chambers) {
    const tiles = chamber.hexes.map(tileAt).filter((t): t is Tile => t !== undefined && free(t));
    chamber.hexes.forEach((h) => inChamber.add(hexKey(h)));
    zones.push(tiles);
  }
  const rest = [...map.tiles.values()].filter((t) => free(t) && !inChamber.has(hexKey(t.hex)));
  zones.push(rest.filter((t) => t.region === 'lair'), rest.filter((t) => t.region !== 'lair'));

  // Lush and bare: the lowest `bareShare` of each zone's noise stays bare.
  const densitySeed = (seed ^ 0xd3a5) >>> 0;
  const lush = new Set<string>();
  for (const zone of zones) {
    const scored = zone.map((t) => {
      const p = flat(t.hex);
      return { t, n: valueNoise(densitySeed, p.x / DENSITY_WAVELENGTH, p.y / DENSITY_WAVELENGTH) };
    });
    scored.sort((a, b) => a.n - b.n);
    scored.slice(Math.floor(scored.length * layout.bareShare)).forEach(({ t }) => lush.add(hexKey(t.hex)));
  }

  const wallBehind = (h: Hex) => !open(hex(h.q, h.r - 1)) || !open(hex(h.q + 1, h.r - 1));
  const byWall = (h: Hex) => hexNeighbors(h).some((n) => !open(n));
  const byShore = (h: Hex) => {
    const t = tileAt(h)!;
    return hexNeighbors(h).some((n) => {
      const m = tileAt(n);
      return m !== undefined && m.terrain !== 'rock' && wet(m) !== wet(t);
    });
  };

  // 1. Big clumps against a back wall, or in a clear stretch of countryside.
  const clumps: ScenePiece[] = [];
  const covered = new Set<string>();
  const footprint = (h: Hex) => [h, hex(h.q - 1, h.r), hex(h.q + 1, h.r)];
  const lairTiles = rest.filter((t) => t.region === 'lair').map((t) => t.hex);
  for (const hexes of [...map.chambers.map((c) => c.hexes), lairTiles]) {
    const count = hexes.length >= layout.clumps.twoFrom ? 2 : hexes.length >= layout.clumps.oneFrom ? 1 : 0;
    for (let n = 0; n < count; n++) {
      const spots = hexes.filter((h) => {
        const t = tileAt(h);
        if (!t || !free(t) || !lush.has(hexKey(h)) || covered.has(hexKey(h)) || nearThing(h, 2)) return false;
        const kit = kitOf(t.biome);
        if (t.region === 'surface') {
          // One scene per district. Keep both wings off roads, woods and the river too.
          if (n > 0 || !footprint(h).every(m => {
            const neighbour = tileAt(m);
            return neighbour && free(neighbour);
          })) return false;
          if (clumps.some(c => hexDistance(c.hex, h) < layout.groupSpacing)) return false;
          if (kit.landmark && clumps.length === 0) return true;
        } else if (!wallBehind(h)) return false;
        if (map.lair !== null && hexDistance(h, map.lair) < layout.clumps.awayFromLair) return false;
        return kit.clumps.some((c) => c.wet || !wet(t)) && hexNeighbors(h).every((m) => !covered.has(hexKey(m)));
      });
      if (spots.length === 0) break;
      const anchor = rng.pick(spots);
      const tile = tileAt(anchor)!;
      const kit = kitOf(tile.biome);
      const shore = byShore(anchor);
      // Water clumps (reeds) in water or on a shore; dry ones on dry ground.
      const fitting = kit.clumps.filter((c) => (wet(tile) ? c.wet : !c.wet || shore));
      const pool = fitting.length > 0 ? fitting : kit.clumps.filter((c) => c.wet || !wet(tile));
      const fresh = pool.filter((c) => !nearCopy(c.image, anchor, layout.clumps.spacing));
      const landmark = kit.landmark && clumps.length === 0 ? { image: kit.landmark, size: 1 } : null;
      if (!landmark && fresh.length === 0) continue;
      const choice = landmark ?? rng.pick(fresh);
      const covers = footprint(anchor).filter(open);
      // A narrow ledge gets a smaller clump, so it never hangs over the facing cliff.
      const [from, to] = layout.scale.clump;
      const scale = (from + ((to - from) * (covers.length - 1)) / 2 + (rng.next() - 0.5) * 0.04) * (choice.size ?? 1);
      const piece: ScenePiece = { hex: anchor, layer: 'clump', image: choice.image, dx: 0, dy: 0, scale, flip: rng.chance(0.5), glow: false, flat: false, covers };
      clumps.push(piece);
      add(piece);
      remember(choice.image, anchor);
      for (const h of [...covers, ...hexNeighbors(anchor)]) covered.add(hexKey(h));
    }
  }

  // 2. Groups of props in the lush parts, their middles apart, starting by walls and shores first.
  const storyUsed = new Set<number>();
  const zoneOf = new Map<string, number>();
  zones.forEach((zone, i) => zone.forEach((t) => zoneOf.set(hexKey(t.hex), i)));
  const candidates = [...lush]
    .map((key) => map.tiles.get(key)!)
    .filter((t) => !covered.has(hexKey(t.hex)) && !crowded(t.hex))
    .map((t) => ({ t, score: (wallBehind(t.hex) ? 0.6 : 0) + (byWall(t.hex) ? 0.3 : 0) + (byShore(t.hex) ? 0.4 : 0) + rng.next() }))
    .sort((a, b) => b.score - a.score || hexKey(a.t.hex).localeCompare(hexKey(b.t.hex)));
  const centers: { at: Hex; filler: PropKind[] }[] = [];
  const inGroup = new Set<string>();
  const fits = (k: PropKind, t: Tile) => k.wet === wet(t);

  for (const { t } of candidates) {
    const at = t.hex;
    if (inGroup.has(hexKey(at)) || centers.some((c) => hexDistance(c.at, at) < layout.groupSpacing)) continue;
    const kit = kitOf(t.biome);
    const of = (role: PropRole) => kit.props.filter((k) => k.role === role && fits(k, t));
    // A tall one leads by a wall; a bush leads in the open (or a tall one, if the biome has no bush).
    const leaders = byWall(at) ? [...of('tall'), ...of('bush')] : of('bush').length > 0 ? of('bush') : of('tall');
    const freshLeaders = leaders.filter((k) => !nearCopy(nameOf(k.image, k.frame), at, layout.sameImageSpacing));
    // Mostly a combo of things that look good together (a stump with mushrooms), led by its first prop.
    const combos = (kit.combos ?? []).filter((c) => fits(c[0]!, t) && !nearCopy(nameOf(c[0]!.image, c[0]!.frame), at, layout.sameImageSpacing));
    const combo = combos.length > 0 && rng.chance(0.75) ? rng.pick(combos) : null;
    if (!combo && freshLeaders.length === 0) continue;
    const lead = combo ? combo[0]! : rng.pick(byWall(at) && of('tall').some((k) => freshLeaders.includes(k)) && rng.chance(0.65) ? freshLeaders.filter((k) => k.role === 'tall') : freshLeaders);
    // Its second kind: from the combo, else a bush beside a tall one, else small fillers.
    const comboRest = combo ? combo.slice(1) : [];
    const seconds = comboRest.length > 0 ? comboRest : kit.props.filter((k) => k !== lead && (k.role === 'small' || (lead.role === 'tall' && k.role === 'bush')));
    const second = seconds.length > 0 ? rng.pick(seconds) : null;
    const comboSmalls = comboRest.filter((k) => k.role === 'small');
    const smalls = comboSmalls.length > 0 ? comboSmalls : kit.props.filter((k) => k.role === 'small');
    centers.push({ at, filler: smalls.length > 0 ? smalls : second ? [second] : [] });

    // Grow along the wall or shore it starts by, else round it.
    const along = byShore(at) ? byShore : byWall(at) ? byWall : null;
    const groupSize = kit.groupSize ?? layout.groupSize;
    const size = rng.int(groupSize[0], groupSize[1]);
    const members: Hex[] = [at];
    while (members.length < size) {
      const next = members
        .flatMap(hexNeighbors)
        .filter((h, i, all) => all.findIndex((o) => hexKey(o) === hexKey(h)) === i)
        .filter((h) => {
          const m = tileAt(h);
          return m !== undefined && lush.has(hexKey(h)) && m.biome === t.biome && !crowded(h) && !covered.has(hexKey(h)) && !inGroup.has(hexKey(h)) && !members.some((o) => hexKey(o) === hexKey(h));
        })
        .map((h) => ({ h, score: (along?.(h) ? 1 : 0) + rng.next() * 0.8 }))
        .sort((a, b) => b.score - a.score)[0];
      if (!next) break;
      members.push(next.h);
    }
    members.forEach((h) => inGroup.add(hexKey(h)));

    // A story prop now and then, once in a zone.
    let story: PropKind | null = null;
    const storyAt = rng.int(members.length > 1 ? 1 : 0, members.length - 1);
    const zone = zoneOf.get(hexKey(members[storyAt]!)) ?? -1;
    if (!storyUsed.has(zone) && rng.chance(layout.storyChance)) {
      const spot = tileAt(members[storyAt]!)!;
      const stories = kit.props.filter((k) => k.role === 'story' && fits(k, spot) && !nearCopy(nameOf(k.image, k.frame), spot.hex, layout.storySpacing));
      if (stories.length > 0) {
        story = rng.pick(stories);
        storyUsed.add(zone);
      }
    }

    // A tall picture (a timber prop, a lamp post) twice in a row reads as copy-paste: at most this many of the
    // leader in a group, never in neighbouring hexes; elsewhere in the core a bush or nothing takes its place.
    const tallAt: Hex[] = [];
    members.forEach((h, i) => {
      const tile = tileAt(h)!;
      const list: { kind: PropKind; slot: { x: number; y: number }; shrink: number }[] = [];
      const pick = (kinds: readonly PropKind[]) => {
        const ok = kinds.filter((k) => fits(k, tile) && !list.some((l) => l.kind === k));
        return ok.length > 0 ? rng.pick(ok) : null;
      };
      const side = rng.chance(0.5) ? 0 : 1;
      // The middle and the members along its wall or shore are thick (the leader's kind, a second kind, a filler);
      // the far members thin out to a second kind and a filler, so the group fades into the bare ground.
      // One lamp or haystack per group, with smaller details leading away from it.
      const core = i === 0 || (tile.region !== 'surface' && i <= 3 && (along?.(h) ?? i <= 2));
      if (core && (i === 0 || !kit.leaderOnce)) {
        let leader = fits(lead, tile) ? lead : pick(kit.props.filter((k) => k.role === lead.role));
        if (leader?.role === 'tall' && (tallAt.length >= MAX_TALL_IN_GROUP || tallAt.some((t) => hexDistance(t, h) <= 1))) {
          leader = pick(kit.props.filter((k) => k.role === 'bush'));
        }
        if (leader?.role === 'tall') tallAt.push(h);
        if (leader) list.push({ kind: leader, slot: i === 0 ? LEAD_SLOT : SLOTS[side]!, shrink: i === 0 ? 1 : 0.88 });
      }
      if (i === storyAt && story) list.push({ kind: story, slot: SLOTS[1 - side]!, shrink: 1 });
      else if (second && fits(second, tile) && (core || rng.chance(0.6))) list.push({ kind: second, slot: core ? SLOTS[1 - side]! : SLOTS[side]!, shrink: 0.9 });
      const filler = pick(smalls);
      if (filler && (core || rng.chance(0.7))) list.push({ kind: filler, slot: SLOTS[2]!, shrink: 0.9 });
      for (const { kind, slot, shrink } of list) {
        // Nor beside a copy from a neighbouring group.
        if (kind.role === 'tall' && nearCopy(nameOf(kind.image, kind.frame), h, 2)) continue;
        putProp(h, kind, slot, shrink, kit.unit);
      }
    });
  }

  function putProp(h: Hex, kind: PropKind, slot: { x: number; y: number }, shrink: number, unit: number): void {
    const name = nameOf(kind.image, kind.frame);
    remember(name, h);
    add({
      hex: h,
      layer: 'prop',
      image: kind.image,
      ...(kind.frame !== undefined ? { frame: kind.frame } : {}),
      role: kind.role,
      dx: slot.x + rng.int(-2, 2),
      dy: slot.y + rng.int(-1, 1),
      scale: inRange(rng, layout.scale[kind.role]) * shrink * unit * (kind.size ?? 1),
      flip: rng.chance(0.5),
      glow: kind.glow,
      flat: kind.flat ?? false,
    });
  }

  // 3. Loose small fillers in the lush parts outside the groups, of the nearest group's kinds; crowded hexes too.
  for (const key of [...lush].sort()) {
    const t = map.tiles.get(key)!;
    if (inGroup.has(key) || covered.has(key) || piecesOn(t.hex) > 0 || !rng.chance(layout.looseSmallChance)) continue;
    const near = centers.filter((c) => hexDistance(c.at, t.hex) <= 4).sort((a, b) => hexDistance(a.at, t.hex) - hexDistance(b.at, t.hex))[0];
    const kit = kitOf(t.biome);
    const pool = (near?.filler ?? kit.props.filter((k) => k.role === 'small')).filter((k) => k.role === 'small' && fits(k, t));
    if (pool.length === 0) continue;
    putProp(t.hex, rng.pick(pool), { x: rng.int(-6, 6), y: rng.int(-3, 3) }, 1, kit.unit);
  }

  // 4. Flat patches: more in lush parts, of one kind over a stretch of ground; story patches once per zone.
  const patchSeed = (seed ^ 0x9a7c) >>> 0;
  const storyPatchUsed = new Set<number>();
  for (const zone of zones) {
    for (const t of zone) {
      const key = hexKey(t.hex);
      const kit = kitOf(t.biome);
      const ground = kit.patches.filter((p) => !p.story && (wet(t) ? p.onWater : p.onLand));
      if (ground.length === 0 || !rng.chance(lush.has(key) ? layout.patchChance.lush : layout.patchChance.bare)) continue;
      const p = flat(t.hex);
      const n = valueNoise(patchSeed, p.x / PATCH_WAVELENGTH, p.y / PATCH_WAVELENGTH);
      // Mostly the stretch's own kind, sometimes its neighbour in the list, so stretches blend at the edges.
      const index = Math.min(ground.length - 1, Math.floor(n * ground.length));
      const kind = rng.chance(0.75) ? ground[index]! : ground[(index + 1) % ground.length]!;
      putPatch(t.hex, kind);
    }
    const zoneIndex = zones.indexOf(zone);
    const lushHere = zone.filter((t) => lush.has(hexKey(t.hex)) && piecesOn(t.hex) === 0 && (t.region !== 'surface' || !covered.has(hexKey(t.hex))));
    if (lushHere.length === 0 || storyPatchUsed.has(zoneIndex) || !rng.chance(layout.storyChance)) continue;
    const t = rng.pick(lushHere);
    const stories = kitOf(t.biome).patches.filter((p) => p.story && (wet(t) ? p.onWater : p.onLand) && !nearCopy(nameOf(p.image, p.frame), t.hex, layout.storySpacing));
    if (stories.length === 0) continue;
    // A story patch replaces the hex's ground patch.
    const list = byHex.get(hexKey(t.hex));
    if (list) byHex.set(hexKey(t.hex), list.filter((piece) => piece.layer !== 'patch'));
    putPatch(t.hex, rng.pick(stories));
    storyPatchUsed.add(zoneIndex);
  }

  function putPatch(h: Hex, kind: PatchKind): void {
    remember(nameOf(kind.image, kind.frame), h);
    add({ hex: h, layer: 'patch', image: kind.image, frame: kind.frame, dx: rng.int(-3, 3), dy: rng.int(-2, 2), scale: inRange(rng, layout.scale.patch), flip: rng.chance(0.5), glow: false, flat: true });
  }

  // Back to front within each hex, patches first.
  for (const list of byHex.values()) list.sort((a, b) => (a.layer === 'patch' ? -1 : 0) - (b.layer === 'patch' ? -1 : 0) || a.dy - b.dy);
  return { byHex, clumps };
}
