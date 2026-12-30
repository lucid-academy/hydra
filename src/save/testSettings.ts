// The test panel's switches (moves without a limit, quiet heads and Serpent), kept in the browser apart from the
// saved game like the settings, so they stay on from one test to the next. Testing only.

import { readSaved, writeSaved } from './storage';

export const TEST_SETTINGS_KEY = 'hydra.testSettings.v1';

export interface TestSettings {
  unlimitedMoves: boolean;
  quietHeads: boolean;
  quietSerpent: boolean;
}

const OFF: TestSettings = { unlimitedMoves: false, quietHeads: false, quietSerpent: false };

/** The switches in `text`; all off when there are none or they are broken. */
export function readTestSettings(text: string | null): TestSettings {
  if (text === null) return { ...OFF };
  try {
    const saved = JSON.parse(text) as Record<string, unknown>;
    return {
      unlimitedMoves: saved.unlimitedMoves === true,
      quietHeads: saved.quietHeads === true,
      quietSerpent: saved.quietSerpent === true,
    };
  } catch {
    return { ...OFF };
  }
}

export function loadTestSettings(): TestSettings {
  return readTestSettings(readSaved(TEST_SETTINGS_KEY));
}

export function saveTestSettings(settings: TestSettings): void {
  writeSaved(TEST_SETTINGS_KEY, JSON.stringify(settings));
}
