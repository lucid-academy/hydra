// Shape of codex.json: who is who in the world and what the things on the map are (the Codex, working name).
// index.ts validates the file with this and cross-checks its names against the other data files.

import { z } from 'zod';

function section<T extends z.ZodRawShape>(shape: T) {
  return z.object({ ...shape, '//': z.string().optional() }).strict();
}

const name = z.string().min(1);

/** One thing the hydra can learn about an entry, and how she learns it: by looking closer, by an event or by a flag. */
export const codexLineSchema = section({
  text: name,
  rename: name.optional(),
  inspected: z.literal(true).optional(),
  fromLevel: z.number().int().min(1).optional(),
  event: name.optional(),
  flag: name.optional(),
}).superRefine((line, ctx) => {
  const ways = [line.inspected, line.event, line.flag].filter((w) => w !== undefined).length;
  if (ways !== 1) ctx.addIssue({ code: 'custom', message: 'a line is learned in exactly one way: "inspected": true, "event" or "flag"' });
  if (line.fromLevel !== undefined && !line.inspected) ctx.addIssue({ code: 'custom', message: '"fromLevel" goes only with "inspected": true' });
});

export const codexEntrySchema = section({
  tab: z.enum(['who', 'lands', 'things']),
  name,
  picture: name.optional(),
  // A faction's seal (codex_seal_<faction>), shown beside its name in the book.
  seal: name.optional(),
  on: z.array(name),
  lines: z.array(codexLineSchema).min(1),
  chorus: z.array(name).default([]),
});

export const codexSchema = section({
  texts: section({
    button: name,
    title: name,
    tabs: section({ who: name, lands: name, things: name, scenes: name, pages: name }),
    unknown: name,
    newEntry: name,
    moreKnown: name,
    moreToLearn: name,
    nothingMore: name,
    close: name,
    hint: name,
    hintTouch: name,
    learnedToast: name,
    back: name,
  }),
  entries: z.record(z.string(), codexEntrySchema),
});

export type CodexData = z.infer<typeof codexSchema>;
export type CodexEntryData = z.infer<typeof codexEntrySchema>;
export type CodexLineData = z.infer<typeof codexLineSchema>;
