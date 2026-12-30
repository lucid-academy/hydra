// Shape of tutorial.json: the guide card at the start of the first run and the tips during play. index.ts validates
// the file with this.

import { z } from 'zod';
import { TIP_MOMENTS } from '../sim/turn/tutorial';

/** What a callout or a tip can point at on the map's screen (the HUD knows where each is). */
export const TUTORIAL_ANCHORS = ['moves', 'body', 'muck', 'moisture', 'bones', 'alert', 'fraying', 'heads', 'map', 'land', 'minimap', 'actions', 'endTurn', 'seals'] as const;
export type TutorialAnchor = (typeof TUTORIAL_ANCHORS)[number];

const line = z.string().min(1);
const anchor = z.enum(TUTORIAL_ANCHORS);

export const tutorialSchema = z
  .object({
    '//': z.string().optional(),
    guide: z
      .object({
        steps: z
          .array(
            z.discriminatedUnion('kind', [
              z
                .object({
                  kind: z.literal('showcase'),
                  title: line,
                  toad: line.optional(),
                  items: z.array(z.object({ anchor, label: line, text: line }).strict()).min(1).max(4),
                })
                .strict(),
              z.object({ kind: z.literal('spot'), anchor, label: line, text: line, toad: line.optional() }).strict(),
            ]),
          )
          .min(1),
      })
      .strict(),
    tips: z
      .array(
        z
          .object({
            id: line,
            when: z.enum(TIP_MOMENTS),
            anchor: z.union([anchor, z.literal('none')]),
            toad: line.optional(),
            text: line,
          })
          .strict(),
      )
      .superRefine((tips, ctx) => {
        const seen = new Set<string>();
        tips.forEach((tip, i) => {
          if (seen.has(tip.id)) ctx.addIssue({ code: 'custom', path: [i, 'id'], message: `"${tip.id}" is used by two tips` });
          seen.add(tip.id);
        });
      }),
    texts: z.object({
      next: line,
      back: line,
      done: line,
      skip: line,
      page: line,
      gotIt: line,
      noMore: line,
      menuGuide: line,
      tipsOn: line,
      tipsOff: line,
      tipsOffToast: line,
      resetTips: line,
      tipsReset: line,
      toad: line,
    }).strict(),
  })
  .strict();

export type TutorialData = z.infer<typeof tutorialSchema>;
