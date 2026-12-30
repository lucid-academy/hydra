// Shape of theCount.json: how the count in the song is heard and seen (GAME_DESIGN.md §1 „Pieśń liczy”).
// index.ts validates the file with this and checks that the bell's sound exists.

import { z } from 'zod';

function section<T extends z.ZodRawShape>(shape: T) {
  return z.object({ ...shape, '//': z.string().optional() }).strict();
}

const frames = z.number().int().min(1);

export const theCountSchema = section({
  groups: z.array(z.number().int().min(2)).min(1),
  bell: section({
    sound: z.string().min(1),
    secondsBetween: z.number().positive(),
    largestByLevel: z.record(z.string().regex(/^\d+$/, 'a level number like "3"'), z.number().int().min(2)),
  }),
  horns: section({ framesPerBeat: frames, framesBetweenGroups: z.number().int().min(0), ringFrames: frames }),
});
export type TheCountData = z.infer<typeof theCountSchema>;
