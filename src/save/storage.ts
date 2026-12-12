// Where the game is saved: the browser's localStorage. Reading or writing can fail (a private window, storage full or
// turned off); then the game goes on without saving.

export const SAVE_KEYS = { profile: 'hydra.profile.v1', run: 'hydra.run.v1' } as const;

// The v2 preview (lucid-academy.github.io/hydra/v2/) lives on the same site as the main game, so it shares the same
// localStorage. Its build sets VITE_SAVE_PREFIX (e.g. "v2.") so the two versions never read or overwrite each other's
// saves. The main build leaves it empty and keeps its old keys.
const PREFIX = import.meta.env?.VITE_SAVE_PREFIX ?? '';

export function readSaved(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

/** Returns whether it was saved. */
export function writeSaved(key: string, text: string): boolean {
  try {
    window.localStorage.setItem(PREFIX + key, text);
    return true;
  } catch {
    return false;
  }
}

export function removeSaved(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // Nothing to do: there is no storage to remove it from.
  }
}
