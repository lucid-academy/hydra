// Shape of quests.json: small chains of quests (Piotr 2026-12-30, variant "Zleceniodawcy": someone waits on the map,
// like a Seer's Hut in Heroes, asks for something found elsewhere, and something changes when the hydra comes back).
// index.ts validates the file with this, cross-checks the names in it (questsChecks.ts) and adds its scenes to the
// events of events.json and its dialogues to those of dialogues.json.

import { z } from 'zod';
import { dialoguesSchema, eventsSchema } from './schemas';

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
const flags = z.array(name);
const share = z.number().min(0).max(1);

/**
 * Where a step's event waits: on a level (0 = the surface, 1 = The Upper Dark with the lair, 2 = one below...), in
 * some of its rings or biomes, next to a site of another event, or in the place of one.
 */
const siteSchema = section({
  event: name,
  level: z.number().int().min(0).max(7),
  rings: z.array(z.number().int().min(1)).min(1).optional(),
  biomes: z.array(name).min(1).optional(),
  // Next to a site of one of these events (any state), or, on the surface, of one of these settlements (surface.json).
  near: z.array(name).min(1).optional(),
  // On the hex of a site of one of these events (the first found, in this order), which it replaces.
  instead: z.array(name).min(1).optional(),
  // Shown on the map from the start (she was told where), with a seal; otherwise the journal gives a hint.
  known: z.boolean().optional(),
  // For where a chain can begin (start): the share of maps that get it. Default 1.
  chance: share.optional(),
  // Only while these flags are set (flags) and these are not (notFlags).
  when: section({ flags: flags.optional(), notFlags: flags.optional() }).optional(),
  // Said above the event's words when an heiress comes to it first, the step begun by a hydra before her.
  mother: name.optional(),
  // Set as soon as she comes to the event (before any choice): meeting the giver begins the chain, as at a Seer's Hut.
  begins: name.optional(),
});

const stepSchema = section({
  id: name,
  // Open once this step (an id of the same chain) is done; without it, as soon as the chain has begun.
  after: name.optional(),
  // Done when any of these flags is set.
  done: flags.min(1),
  // The journal: what to do while it is open, and one sentence once it is done (didIf: another sentence for a way).
  todo: name,
  did: name,
  didIf: z.array(section({ flag: name, text: name })).optional(),
  // Where to look, when no site says it (a threshold, the lair).
  where: name.optional(),
  sites: z.array(siteSchema).optional(),
});

const endingSchema = section({
  flag: name,
  text: name,
  // What stays on the map after this ending, once in every life: a refuge, a cold lamp ("instead" of the old site).
  leaves: siteSchema.optional(),
});

const chainSchema = section({
  id: name,
  title: name,
  giver: name,
  // A picture for the journal's leaf (a manifest key, e.g. the giver's map figure).
  picture: name.optional(),
  // Where the chain can begin, if quests.json places it (otherwise an event of events.json begins it).
  start: z.array(siteSchema).optional(),
  steps: z.array(stepSchema).min(1),
  endings: z.array(endingSchema).min(1),
});

export const questsSchema = section({
  texts: section({
    tab: name,
    giver: name,
    ended: name,
    known: name,
    somewhereOn: name,
    somewhereIn: name,
    surface: name,
    shelf: name,
    shelfEmpty: name,
    needsItem: name,
    follow: name,
    following: name,
    hudLine: name,
    begun: name,
    advanced: name,
    finished: name,
    turnedBack: name,
    keyHint: name,
    none: name,
  }),
  // Things kept on Old Mother Toad's shelf (by flag): shown in the journal while the flag is set and none of `until`
  // is. A choice that needs one (needsFlag) names it.
  items: entries(section({ name, until: flags.optional() })),
  // An exemption: once in each life with `flag` set, an expedition of the Order turns back (usedFlag: of the life).
  expeditionTurnsBack: section({ flag: name, usedFlag: name }).optional(),
  chains: z.array(chainSchema).min(1),
  // The events of the chains' steps, in the shape of events.json, added to its events at startup.
  scenes: eventsSchema,
  // The dialogues of the chains (Old Mother Toad asks and thanks), in the shape of dialogues.json.
  dialogues: dialoguesSchema.shape.dialogues,
});

export type QuestsData = z.infer<typeof questsSchema>;
export type QuestSiteData = z.infer<typeof siteSchema>;
