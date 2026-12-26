// How the map hydra's heavy walk looks at a point of its way: pure numbers, no Phaser, so they can be tested.
// The values come from src/data/hydraWalk.json. The painted steps share the clock of the procedural gait.

/**
 * The hydra walks like something heavy: one footfall per hex. On each step one diagonal pair of legs swings
 * (pair 0: front left and back right; pair 1: front right and back left) while the body rises a little, slows down
 * and sinks as the pair lands on the next hex, and the heads nod after the weight comes down.
 */
export interface GaitFeel {
  /** One diagonal pair takes half of the two-hex cycle. */
  framesPerHex: number;
  /** How much the walk slows at each footfall and surges between them, 0 = evenly, below 1. */
  lurch: number;
  /** How far the body rises while a pair of legs swings, in map pixels. */
  bobPixels: number;
  /** How much the body squashes (wider, lower) as the feet land, as a share of its height. */
  landingSquash: number;
  /** How far the body leans away from the swinging pair, in degrees. */
  rollDegrees: number;
}

/** The hydra's pose at one moment of a walk. */
export interface GaitPose {
  /** Index on the walk strip, or null for the standing picture. */
  walkFrame: number | null;
  /** The share of the way gone along the hexes, in steps (1 = the first hex reached), with the lurch in it. */
  along: number;
  /** Which pair of legs is in the air, and how high (0..1); null while all four stand. */
  swinging: { pair: 0 | 1; lift: number } | null;
  /** How far the heads nod down after a footfall, 0..1. */
  nod: number;
  /** Map pixels the body is raised above its feet. */
  rise: number;
  /** Horizontal and vertical scale of the body (squash on landing). */
  scaleX: number;
  scaleY: number;
  /** Lean, in degrees (clockwise is positive). */
  angle: number;
}

/** A still hydra: four feet down, heads level. */
export const STANDING: GaitPose = { walkFrame: null, along: 0, swinging: null, nod: 0, rise: 0, scaleX: 1, scaleY: 1, angle: 0 };

/** Share of a step, after the feet land, during which the body squashes and comes back. */
const SQUASH_SHARE = 0.25;
/** Share of a step, after the feet land, during which the heads nod down and back up. */
const NOD_SHARE = 0.55;

/**
 * The pose `travelled` steps into a walk of `steps` hexes (0..steps, evenly in time at the step's own pace).
 * A walk starts and ends with all four feet down; every whole step is a footfall.
 */
export function gaitPose(travelled: number, steps: number, feel: GaitFeel): GaitPose {
  if (steps <= 0 || travelled <= 0) return STANDING;
  if (travelled >= steps) return { ...STANDING, along: steps, nod: 0 };
  const index = Math.floor(travelled);
  const phase = travelled - index;
  const swing = Math.sin(Math.PI * phase);
  // Slow at the footfalls (whole steps), quick in between: the way gone bends but never goes back.
  const along = travelled - (Math.min(feel.lurch, 0.95) / (2 * Math.PI)) * Math.sin(2 * Math.PI * phase);
  const pair: 0 | 1 = index % 2 === 0 ? 0 : 1;
  const landed = index > 0;
  const squash = landed ? feel.landingSquash * Math.max(0, 1 - phase / SQUASH_SHARE) : 0;
  const nod = landed && phase < NOD_SHARE ? Math.sin((Math.PI * phase) / NOD_SHARE) : 0;
  return {
    // Sample the step's clock before the positional lurch, so all four poses get equal time at speed.
    walkFrame: pair * feel.framesPerHex + Math.floor(phase * feel.framesPerHex),
    along,
    swinging: { pair, lift: swing },
    nod,
    rise: feel.bobPixels * swing,
    scaleX: 1 + squash * 0.6,
    scaleY: 1 - squash,
    angle: feel.rollDegrees * swing * (pair === 0 ? 1 : -1),
  };
}

/** The footfalls between two moments of a walk: the whole steps passed, each with the pair that landed there. */
export function footfallsBetween(from: number, to: number, steps: number): { step: number; pair: 0 | 1 }[] {
  const falls: { step: number; pair: 0 | 1 }[] = [];
  for (let step = Math.max(1, Math.floor(from) + 1); step <= Math.min(steps, Math.floor(to)); step++) {
    // The pair that swung during step k-1 lands at whole step k.
    falls.push({ step, pair: (step - 1) % 2 === 0 ? 0 : 1 });
  }
  return falls;
}
