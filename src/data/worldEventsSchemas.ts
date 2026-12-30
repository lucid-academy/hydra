// Shape of worldEvents.json: things the world does by itself at the start of a turn, by depth level and biome
// (Piotr 2026-12-30, thread "Dodaj losowe zdarzenia na początku tury"). index.ts validates the file with this,
// cross-checks the names in it (worldEventsChecks.ts) and adds its scenes to the events of events.json.

import { z } from 'zod';
import { WORLD_EFFECTS, WORLD_FINDS } from '../sim/turn/worldEventTypes';
import { eventsSchema } from './schemas';

function section<T extends z.ZodRawShape>(shape: T) {
  return z.object({ ...shape, '//': z.string().optional() }).strict();
}

const name = z.string().min(1);
const turns = z.number().int().min(1);
const hexes = z.number().int().min(0);
/** [min, max]: a whole number is rolled between them, or a distance in hexes from the hydra. */
const span = (min = 0) => z.tuple([z.number().int().min(min), z.number().int().min(min)]).refine(([a, b]) => a <= b, 'a range is [min, max], min first');
const share = z.number().min(0).max(1);

const doesSchema = section({
  rubble: section({ threshold: name, within: span(1), digs: span(1), hurt: hexes, muck: span(0) }).optional(),
  breach: section({ within: span(1), ground: z.enum(['mud', 'roots', 'salt']) }).optional(),
  flood: section({ within: turns, turns, atLeast: turns, most: turns, moistureLeft: section({ count: hexes, amount: span(1) }) }).optional(),
  spores: section({ within: span(0), radius: hexes, turns, seenWithin: hexes }).optional(),
  find: section({ kind: z.enum(WORLD_FINDS), amount: span(1), count: span(1), within: span(1), pool: name.optional() }).optional(),
  lead: section({ event: name, distance: span(1) }).optional(),
  echo: section({ range: turns }).optional(),
  reveal: section({ distance: span(1), radius: hexes }).optional(),
  cinderkin: section({ within: span(1) }).optional(),
  patrol: z.literal(true).optional(),
  mist: section({ radius: hexes, turns, fromWater: z.boolean() }).optional(),
  clearMist: section({ within: span(0), radius: hexes }).optional(),
  condition: section({ id: name, turns }).optional(),
  fraying: z.number().optional(),
  resonance: z.number().int().min(0).optional(),
  alert: z.number().optional(),
  bodyHp: z.number().int().optional(),
  muck: z.number().int().optional(),
  moisture: z.number().int().optional(),
  bones: z.number().int().optional(),
}).superRefine((does, ctx) => {
  const kinds = WORLD_EFFECTS.filter((k) => does[k] !== undefined);
  if (kinds.length > 1) ctx.addIssue({ code: 'custom', message: `at most one thing on the map per event, not ${kinds.join(' and ')}` });
  if (does.find?.kind === 'remains' && !does.find.pool) ctx.addIssue({ code: 'custom', message: 'remains need a "pool" of lines (world.json remains.lines)', path: ['find', 'pool'] });
});

const conditionsSchema = section({
  flags: z.array(name).optional(),
  notFlags: z.array(name).optional(),
  minAlert: z.number().optional(),
  maxAlert: z.number().optional(),
  minTurn: z.number().int().optional(),
  headClasses: z.array(name).optional(),
  minHeads: z.number().int().min(0).optional(),
  maxHeads: z.number().int().min(0).optional(),
});

const worldEventSchema = section({
  id: name,
  name,
  levels: z.array(z.number().int().min(0).max(7)).min(1),
  biomes: z.array(name).min(1).optional(),
  weight: z.number().positive().optional(),
  once: z.boolean().optional(),
  cooldownTurns: z.number().int().min(0).optional(),
  conditions: conditionsSchema.optional(),
  warning: section({ text: name, turns: turns.optional(), sound: name.optional() }).optional(),
  text: name,
  hitText: name.optional(),
  endText: name.optional(),
  fizzleText: name.optional(),
  heads: z.array(section({ class: name.optional(), text: name })).optional(),
  sound: name.optional(),
  picture: name.optional(),
  does: doesSchema,
});

export const worldEventsSchema = section({
  rhythm: section({ chancePerTurn: share, minTurnsBetween: hexes, quietTurnsOnArrival: hexes, cooldownTurns: hexes }),
  texts: section({
    warned: name,
    fizzled: name,
    testTitle: name,
    testNone: name,
    testPick: name,
    testNow: name,
    testWarn: name,
    testRandom: name,
    testHelp: name,
  }),
  events: z.array(worldEventSchema).min(1),
  // Places a world event leads to: events in the shape of events.json, added to its events at startup.
  scenes: eventsSchema,
});

export type WorldEventsData = z.infer<typeof worldEventsSchema>;
export type WorldEventData = z.infer<typeof worldEventSchema>;
