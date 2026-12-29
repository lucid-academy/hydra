// Shapes of madness.json, relics.json and prophecies.json: what gives a run its stakes when battles are few
// (GAME_DESIGN.md §10.1, §10.2). index.ts validates the files with these and cross-checks the names in them.

import { z } from 'zod';

function section<T extends z.ZodRawShape>(shape: T) {
  return z.object({ ...shape, '//': z.string().optional() }).strict();
}

const name = z.string().min(1);
const texts = z.record(z.string(), z.string().min(1));

/** What a relic, a set of relics or an obsession changes while it lasts. */
export const carriedEffectsSchema = section({
  movement: z.number().int().optional(),
  sight: z.number().int().optional(),
  echoRange: z.number().int().optional(),
  findsPercent: z.number().optional(),
  bonesPercent: z.number().optional(),
  alertPercent: z.number().optional(),
  alertPerTurn: z.number().optional(),
  meditateCooldown: z.number().int().optional(),
  exposedDamagePercent: z.number().optional(),
  rootsCost: z.number().int().optional(),
  saltCost: z.number().int().optional(),
  frayingPercent: z.number().optional(),
  chasmRimSight: z.number().int().optional(),
  showChances: z.number().int().min(0).max(1).optional(),
});

export const madnessSchema = section({
  fraying: section({
    max: z.number().positive(),
    thresholds: z.array(z.number().positive()).min(1),
    calmPerLairRest: z.number().min(0),
  }),
  lost: section({ name, does: name, effects: carriedEffectsSchema, turnsBeforeDeath: z.number().int().min(1).nullable() }),
  sources: section({
    serpentLine: z.number().min(0),
    perTurnInBiome: z.record(z.string(), z.number().min(0)),
    perTurnOnLevel: z.array(z.number().min(0)),
  }),
  obsessions: z.record(z.string(), section({ name, does: name, text: name, effects: carriedEffectsSchema })),
  texts,
});
export type MadnessData = z.infer<typeof madnessSchema>;

export const relicsSchema = section({
  carryAtOnce: z.number().int().min(1),
  relics: z.record(
    z.string(),
    section({
      name,
      origin: z.enum(['hushed', 'discordant', 'order', 'swamp']),
      fromLevel: z.number().int().min(1),
      text: name,
      effects: carriedEffectsSchema,
    }),
  ),
  sets: z.record(z.string(), section({ name, relics: z.array(name).min(2), text: name, effects: carriedEffectsSchema })),
  texts,
});
export type RelicsData = z.infer<typeof relicsSchema>;

const goalSchema = z.union([
  section({ enterBiome: name }),
  section({ reachLevel: z.number().int().min(1) }),
  section({ eventSeen: name }),
]);

export const propheciesSchema = section({
  prophecies: z.record(z.string(), section({ words: name, goal: goalSchema, mutation: name })),
  texts,
});
export type PropheciesData = z.infer<typeof propheciesSchema>;
