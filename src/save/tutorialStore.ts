// What the player has already seen of the tutorial (tutorial.json): the guide card, which tips, and whether tips are
// on. Kept for the player, across runs and lineages, like the Codex. No storage (a private window): everything shows
// again next time.
// On a test URL nothing is read or written (the screenshots must not depend on what the browser saw before), and the
// tutorial is off unless the URL asks for it with ?tutorial=1.

import { readSaved, writeSaved } from './storage';

const KEY = 'hydra.tutorial.v1';
const VERSION = 1;

export interface TutorialSeen {
  guide: boolean;
  tips: Set<string>;
  tipsOn: boolean;
}

interface TutorialFile {
  version: number;
  guide: boolean;
  tips: string[];
  tipsOn: boolean;
}

let cache: TutorialSeen | null = null;
/** false: kept in memory only (a test URL). */
let persist = true;

/** On a test URL: nothing from storage; `on` (?tutorial=1) shows the guide and the tips as to a new player. */
export function tutorialForTest(on: boolean): void {
  persist = false;
  cache = { guide: !on, tips: new Set(), tipsOn: on };
}

export function tutorialSeen(): TutorialSeen {
  if (cache) return cache;
  cache = { guide: false, tips: new Set(), tipsOn: true };
  try {
    const raw = readSaved(KEY);
    if (raw) {
      const file = JSON.parse(raw) as Partial<TutorialFile>;
      if (file.version === VERSION) {
        cache.guide = file.guide === true;
        cache.tipsOn = file.tipsOn !== false;
        for (const id of Array.isArray(file.tips) ? file.tips : []) if (typeof id === 'string') cache.tips.add(id);
      }
    }
  } catch {
    // Unreadable: the tutorial starts over.
  }
  return cache;
}

function save(): void {
  if (!persist || !cache) return;
  const file: TutorialFile = { version: VERSION, guide: cache.guide, tips: [...cache.tips], tipsOn: cache.tipsOn };
  writeSaved(KEY, JSON.stringify(file));
}

export function markGuideSeen(): void {
  tutorialSeen().guide = true;
  save();
}

export function markTipShown(id: string): void {
  tutorialSeen().tips.add(id);
  save();
}

export function setTipsOn(on: boolean): void {
  tutorialSeen().tipsOn = on;
  save();
}

/** Everything shows again: the guide at the next start of the map, and every tip. */
export function resetTutorial(): void {
  const seen = tutorialSeen();
  seen.guide = false;
  seen.tips.clear();
  seen.tipsOn = true;
  save();
}
