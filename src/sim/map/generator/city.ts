// A whole city instead of caves (GAME_DESIGN.md §5.1, the Hushed city; Piotr 2026-12-29: "the whole level is a city").
// The caves step has already cut the gates through the rock bands; here everything else it carved is thrown away and
// the rings are laid out as a city from a plan (depths.json `city`): avenues out from the middle, ring roads, squares,
// and lanes between blocks of buildings. The rock bands between the rings are the city's walls, the thresholds its
// gates. Random on top of the plan: lanes that fell in (rubble), blind alleys, and what stands where (later steps).
//
// The result has the shape of the caves step's, so biomes and contents are laid as on any other level: the squares
// and stretches of street become "chambers", the blind alleys "dead ends".

import type { Rng } from '../../rng';
import { DRAUGHT_CRACK } from '../rules';
import { between, cheapestPath, pickSpread, shuffled } from './grid';
import type { HexGrid } from './grid';
import type { CaveChamber, CaveDeadEnd, Caves } from './caves';
import type { CityPlan, UndergroundGeneratorSettings } from './settings';
import { ZONE_LAIR } from './shape';
import type { WorldShape } from './shape';

/** The three hex axes lanes can run along. */
const LANE_AXES = {
  q: (q: number, _r: number) => q,
  r: (_q: number, r: number) => r,
  s: (q: number, r: number) => -q - r,
} as const;

export function layCity(rng: Rng, grid: HexGrid, shape: WorldShape, caves: Caves, s: UndergroundGeneratorSettings, plan: CityPlan): Caves | string {
  const n = grid.size;
  const rings = s.rings.length;
  const { zone } = shape;
  const inRing = (i: number) => zone[i]! >= 1 && zone[i]! <= rings;
  const ringOf = (i: number) => (zone[i] === ZONE_LAIR ? 1 : zone[i]!);

  // ---- What the caves step made that stays: the lair, the gates (tunnels and landings), the Draught Cracks' own dead ends.
  const open = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (zone[i] === ZONE_LAIR) open[i] = 1;
  const kept = caves.kept.slice();
  const forbidden = new Uint8Array(n);
  for (const t of caves.thresholds) {
    for (const i of t.tunnel) open[i] = 1;
    if (t.alwaysOpen) open[t.gate] = 1;
    if (t.kind !== DRAUGHT_CRACK) open[t.innerLanding] = 1;
    // Nothing of the inner ring may touch the tunnel past the gate, or the rings would meet round the gate.
    for (const i of t.tunnel) for (const j of grid.neighbors[i]!) if (zone[j] === t.border && j !== t.innerLanding) forbidden[j] = 1;
    for (const j of grid.neighbors[t.gate]!) if (zone[j] === t.border && j !== t.innerLanding) forbidden[j] = 1;
    // A Draught Crack is found only from its own dead end: the streets keep away from its landing.
    if (t.kind === DRAUGHT_CRACK) for (let i = 0; i < n; i++) if (zone[i] === t.border && grid.steps(i, t.innerLanding) <= 2) forbidden[i] = 1;
  }
  const crackEnds = caves.deadEnds.filter((d) => d.crack !== null);
  for (const d of crackEnds) {
    for (const i of [...d.spur, ...d.pocket]) open[i] = 1;
    // Its hexes keep to themselves: the street comes only to the spur's first hex.
    for (const i of [...d.spur.slice(1), ...d.pocket]) for (const j of grid.neighbors[i]!) if (!open[j]) forbidden[j] = 1;
  }
  const keptOpen = open.slice();

  // ---- The plan: where the streets and squares are, measured from the rings' middle (neighbours are 1 apart).
  const innerEdge = (k: number, angle: number) => (k <= 1 ? s.lairRadius + 0.6 : shape.edge(k - 1, angle) + shape.thickness(k - 1, angle) / 2);
  const outerEdge = (k: number, angle: number) => (k >= rings ? shape.edge(k, angle) : shape.edge(k, angle) - shape.thickness(k, angle) / 2);
  const at = (k: number, share: number, angle: number) => innerEdge(k, angle) + share * (outerEdge(k, angle) - innerEdge(k, angle));
  const turn = rng.next() * Math.PI * 2 * (plan.turnFreely ? 1 : 0);
  const rad = (degrees: number) => (degrees * Math.PI) / 180 + turn;
  const angleGap = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const street = new Uint8Array(n);
  const water = new Uint8Array(n);
  const square = new Int32Array(n).fill(-1);
  const squareCenters: number[] = [];

  plan.squares.forEach((sq, index) => {
    const angle = rad(sq.angle);
    const rho = sq.ring === 0 ? 0 : at(sq.ring, sq.at, angle);
    const x = shape.cx + Math.cos(angle) * rho;
    const y = shape.cy + Math.sin(angle) * rho;
    const center = grid.at(x, y);
    if (center === undefined) return;
    squareCenters.push(center);
    for (let i = 0; i < n; i++) if (Math.hypot(grid.x[i]! - x, grid.y[i]! - y) <= sq.radius + 0.3) square[i] = index;
  });

  for (let i = 0; i < n; i++) {
    if (!inRing(i)) continue;
    const k = zone[i]!;
    const angle = shape.angle[i]!;
    const rho = shape.rho[i]!;
    // Avenues: straight out from the middle, every `count`th of a turn.
    for (let a = 0; a < plan.avenues.count; a++) {
      const dir = rad(plan.avenues.offset + (360 / plan.avenues.count) * a);
      if (angleGap(angle, dir) < Math.PI / 2 && Math.abs(Math.sin(angle - dir) * rho) <= plan.avenues.width / 2) street[i] = 1;
    }
    // Ring roads: round the middle, at a share of the way across their ring.
    for (const road of plan.ringRoads) if (road.ring === k && Math.abs(rho - at(k, road.at, angle)) <= road.width / 2) street[i] = 1;
    // Lanes between the blocks.
    const lanes = plan.lanes.byRing[k - 1];
    if (lanes) {
      const h = grid.hexes[i]!;
      if (lanes.some((line) => (((LANE_AXES[line.axis](h.q, h.r) % line.spacing) + line.spacing) % line.spacing) === 0)) street[i] = 2;
    }
    // Canals straight across the city, crossed by bridges.
    for (const canal of plan.canals) {
      const dir = rad(canal.angle);
      if (Math.abs(Math.sin(angle - dir) * rho) > canal.width / 2) continue;
      const along = Math.cos(angle - dir) * rho;
      const bridge = (((Math.floor(along) % canal.bridgeEvery) + canal.bridgeEvery) % canal.bridgeEvery) < 2;
      street[i] = 1;
      if (!bridge) water[i] = 1;
    }
    if (square[i] !== -1) street[i] = 1;
  }
  for (let i = 0; i < n; i++) if (street[i] && !forbidden[i] && !kept[i]) open[i] = 1;
  for (let i = 0; i < n; i++) if (!open[i]) water[i] = 0;

  // ---- Lanes that fell in: a hex of a lane goes back to rubble, as long as what was on either side stays joined.
  const ringNeighbours = (i: number) => grid.neighbors[i]!;
  const staysJoined = (i: number) => {
    // The open neighbours, walked round the hex: they must form one unbroken arc.
    const around = [0, 1, 2, 3, 4, 5].map((d) => grid.neighborIn(i, d)).map((j) => j >= 0 && !!open[j]);
    const count = around.filter(Boolean).length;
    if (count < 2) return false;
    let arcs = 0;
    for (let d = 0; d < 6; d++) if (around[d] && !around[(d + 5) % 6]) arcs++;
    return arcs === 1;
  };
  for (const i of shuffled(rng, Array.from({ length: n }, (_, i) => i))) {
    if (street[i] !== 2 || square[i] !== -1 || keptOpen[i] || !open[i] || water[i]) continue;
    if (rng.chance(plan.rubbleShare) && staysJoined(i)) open[i] = 0;
  }

  // ---- Every ring in one piece: a stretch of street cut off (by a wall's curve, by rubble) is dug back to the rest.
  for (let k = 1; k <= rings; k++) {
    const mine = (i: number) => open[i] === 1 && (ringOf(i) === k || (k === 1 && zone[i] === ZONE_LAIR));
    const cells = Array.from({ length: n }, (_, i) => i).filter(mine);
    if (cells.length === 0) return `city: ring ${k} has no streets`;
    const label = new Int32Array(n).fill(-1);
    const parts: number[][] = [];
    for (const c of cells) {
      if (label[c] !== -1) continue;
      const part = [c];
      label[c] = parts.length;
      for (let head = 0; head < part.length; head++) for (const j of ringNeighbours(part[head]!)) if (label[j] === -1 && mine(j)) { label[j] = parts.length; part.push(j); }
      parts.push(part);
    }
    parts.sort((a, b) => b.length - a.length);
    const main = new Set(parts[0]);
    for (const part of parts.slice(1)) {
      const from = part[0]!;
      const to = [...main].reduce((best, j) => (grid.steps(from, j) < grid.steps(from, best) ? j : best));
      const path = cheapestPath(grid, from, to, (j) => (main.has(j) || part.includes(j) ? 0.5 : (ringOf(j) === k || zone[j] === ZONE_LAIR) && !forbidden[j] && !kept[j] ? 1 : null));
      if (!path) return `city: a stretch of ring ${k} can't be joined`;
      for (const j of path) open[j] = 1;
      for (const j of [...part, ...path]) main.add(j);
    }
  }

  // ---- Blind alleys: short spurs into a block, ending in a pocket; nothing else touches them.
  const deadEnds: CaveDeadEnd[] = [...crackEnds];
  const deadEndOf = new Int32Array(n).fill(-1);
  crackEnds.forEach((d, index) => [...d.spur, ...d.pocket].forEach((i) => (deadEndOf[i] = index)));
  const lonely = (j: number, from: number) => grid.neighbors[j]!.every((m) => m === from || (!open[m] && deadEndOf[m] === -1));
  for (let k = 1; k <= rings; k++) {
    const wanted = between(rng, s.rings[k - 1]!.deadEnds);
    const starts = shuffled(rng, Array.from({ length: n }, (_, i) => i).filter((i) => zone[i] === k && open[i] && !keptOpen[i] && square[i] === -1));
    let made = 0;
    for (const origin of starts) {
      if (made >= wanted) break;
      const length = between(rng, plan.alleyLength);
      const cells: number[] = [];
      let prev = origin;
      for (let step = 0; step < length; step++) {
        const options = shuffled(rng, grid.neighbors[prev]!).filter((j) => zone[j] === k && !open[j] && !forbidden[j] && !kept[j] && !cells.includes(j) && lonely(j, prev));
        if (options.length === 0) break;
        cells.push(options[0]!);
        prev = options[0]!;
      }
      if (cells.length < plan.alleyLength[0]) continue;
      for (const c of cells) open[c] = 1;
      const pocketSize = Math.min(cells.length - 1, 1);
      const index = deadEnds.length;
      deadEnds.push({ ring: k, spur: cells.slice(0, cells.length - pocketSize), pocket: cells.slice(cells.length - pocketSize), content: cells[cells.length - 1]!, crack: null });
      for (const c of cells) deadEndOf[c] = index;
      made++;
    }
  }

  // ---- Quarters: the open city cut into stretches round the squares and spread-out points, each a "chamber".
  const chamberOf = new Int32Array(n).fill(-1);
  const chambers: CaveChamber[] = [];
  for (let k = 1; k <= rings; k++) {
    const cells = Array.from({ length: n }, (_, i) => i).filter((i) => zone[i] === k && open[i] && deadEndOf[i] === -1 && !kept[i]);
    const squares = squareCenters.filter((c) => zone[c] === k && open[c]);
    const seeds = [...squares, ...pickSpread(rng, grid, cells, Math.max(1, between(rng, s.rings[k - 1]!.chambers)), s.chamberSpacing, () => 1, squares)];
    const queue: number[] = [];
    for (const seed of seeds) {
      if (chamberOf[seed] !== -1) continue;
      chamberOf[seed] = chambers.length;
      chambers.push({ ring: k, center: seed, hexes: [seed], links: 0, exits: 0 });
      queue.push(seed);
    }
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head]!;
      for (const j of grid.neighbors[i]!) {
        if (chamberOf[j] !== -1 || zone[j] !== k || !open[j] || deadEndOf[j] !== -1 || kept[j]) continue;
        chamberOf[j] = chamberOf[i]!;
        chambers[chamberOf[i]!]!.hexes.push(j);
        queue.push(j);
      }
    }
  }
  chambers.forEach((c, index) => {
    const others = new Set<number>();
    for (const i of c.hexes) for (const j of grid.neighbors[i]!) if (chamberOf[j] !== -1 && chamberOf[j] !== index) others.add(chamberOf[j]!);
    c.exits = Math.max(1, others.size);
    c.links = others.size;
  });

  return { open, chamberOf, narrow: new Uint8Array(n), deadEndOf, kept, chambers, thresholds: caves.thresholds, deadEnds, shaft: [], water };
}
