// The game's music as sound files, to listen to outside the game (scripts/music.mjs): every track named in
// sounds.json music, made exactly as the game makes it (src/audio/music.ts, src/audio/synth.ts).

import { trackRecipe } from '../src/audio/music';
import { renderSound } from '../src/audio/synth';
import { loadGameData } from '../src/data';

export interface Track {
  id: string;
  /** Where it plays: "title" or the biome's name. */
  where: string[];
  samples: Float32Array;
  seconds: number;
  /** The loudest sample (1 = full scale) and the average loudness (RMS). */
  peak: number;
  rms: number;
  /** How long making it took, in milliseconds (the game makes a track when the hydra first enters its biome). */
  madeInMs: number;
}

/** Every music track (or only `only`) at `sampleRate` samples a second. */
export function musicTracks(sampleRate: number, only?: string): Track[] {
  const { sounds } = loadGameData();
  const where = new Map<string, string[]>();
  const add = (id: string | null | undefined, place: string) => {
    if (!id) return;
    where.set(id, [...(where.get(id) ?? []), place]);
  };
  add(sounds.music?.title, 'title');
  for (const [biome, id] of Object.entries(sounds.music?.biomes ?? {})) add(id, biome);
  return [...where]
    .filter(([id]) => only === undefined || id === only || id === `music_${only}`)
    .map(([id, places]) => {
      const sound = sounds.sounds[id];
      if (!sound) throw new Error(`sounds.json music names "${id}", which is not in sounds`);
      const started = performance.now();
      const samples = renderSound(trackRecipe(sound), sampleRate);
      const madeInMs = performance.now() - started;
      let peak = 0;
      let sum = 0;
      for (const s of samples) {
        peak = Math.max(peak, Math.abs(s));
        sum += s * s;
      }
      return { id, where: places, samples, seconds: samples.length / sampleRate, peak, rms: Math.sqrt(sum / samples.length), madeInMs };
    });
}
