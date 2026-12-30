// Shape of deeds.json: raids on the surface's settlements and what the races remember of the hydra
// (GAME_DESIGN.md §5.6, §10.3). index.ts validates the file with this and cross-checks the names in it.

import { z } from 'zod';
import { RAID_MARKS } from '../sim/map/types';

function section<T extends z.ZodRawShape>(shape: T) {
  return z.object({ ...shape, '//': z.string().optional() }).strict();
}

/** A map of named entries; its "//" note is left out. */
function entries<T extends z.ZodType>(value: T) {
  return z.preprocess(
    (raw) => (raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw).filter(([key]) => key !== '//')) : raw),
    z.record(z.string(), value),
  );
}

const name = z.string().min(1);
const ms = z.number().int().min(0);
const count = z.number().int().min(0);
const amount = z.number().min(0);
export const DEEDS = ['harm', 'mercy'] as const;
const ruinText = section({ name, text: name });

export const deedsSchema = section({
  raids: section({
    drownedMistRadius: z.number().int().min(0),
    patrolAfter: z.array(z.enum(RAID_MARKS)),
    ruins: entries(section({ trampled: ruinText.optional(), drowned: ruinText.optional(), emptied: ruinText.optional(), spared: ruinText.optional() })),
    settlements: entries(section({ event: name, variants: z.array(section({ event: name, chance: z.number().min(0).max(1) })).optional(), instead: z.array(section({ flag: name, event: name })).optional() })),
    streak: section({ withinTurns: z.number().int().min(0), upTo: z.number().int().min(2), bones: count, muck: count, fraying: z.number().int().max(0), movementBack: count, scorchFrom: z.number().int().min(2) }),
  }),
  races: entries(
    section({
      name,
      steps: z.array(section({ deed: z.enum(DEEDS), atLeast: z.number().int().min(1), setFlags: z.array(name).optional(), dialogue: name.optional() })),
    }),
  ),
  bynames: section({
    minDeeds: z.number().int().min(1),
    byDeed: z.array(section({ race: name, deed: z.enum(DEEDS), lines: z.array(name).min(1) })),
  }),
});

export type DeedsData = z.infer<typeof deedsSchema>;


/** How a raid plays out on the map (raidShow.json). Only the look and the sound. */
export const raidShowSchema = section({
  standAside: amount,
  stepMs: ms,
  trampled: section({ hits: z.number().int().min(1), hitMs: ms, rise: amount, shakeMs: ms, shake: amount, squash: z.number().min(0).max(0.3), dust: count, debris: count, villagers: count, embers: count, smokeMs: ms }),
  drowned: section({ sinkMs: ms, sink: amount, lean: amount, ripples: count, bubbles: count, mist: count, villagers: count, waterlines: entries(count) }),
  emptied: section({ rings: count, ringMs: ms, shakeMs: ms, shake: amount, villagers: count }),
  villager: section({ speed: amount, runMs: ms, hop: amount }),
  endMs: ms,
});
export type RaidShowData = z.infer<typeof raidShowSchema>;
