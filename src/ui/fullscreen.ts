// Full screen (Piotr 2026-12-23: on his laptop the game did not fill the screen). The game keeps its 16:9 picture
// and fits it to the window (src/scaling.ts); a browser window has bars and tabs, so it rarely is 16:9. Full screen
// gives the game the whole screen. It must start from a press or a key (browsers allow it only then).

export function fullscreenAvailable(): boolean {
  return typeof document !== 'undefined' && typeof document.documentElement.requestFullscreen === 'function';
}

export function isFullscreen(): boolean {
  return typeof document !== 'undefined' && document.fullscreenElement !== null;
}

export function toggleFullscreen(): void {
  if (!fullscreenAvailable()) return;
  if (isFullscreen()) void document.exitFullscreen().catch(() => undefined);
  else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
}
