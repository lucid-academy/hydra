// Placeholder sounds made in code (M7, answer E1): each sound is a few layers, a tone sliding from one pitch to
// another or a hiss of noise, each with its own volume, start and length, mixed into one short clip. The recipes are
// data (src/data/sounds.json); a sound file with the same key in the manifest replaces the recipe.
// A looped sound (the quiet background of a place) is made so that its end runs on into its start without a click.
// Plain number work on a Float32Array (no browser, no Phaser), so it can be tested. Deterministic: the noise comes
// from a fixed seed, so a sound is the same every time.

export type Wave = 'sine' | 'square' | 'triangle' | 'sawtooth' | 'noise';

export interface SoundLayer {
  wave: Wave;
  /** Pitch at the start and at the end, in Hz (it slides between them). For noise: how bright it is (a filter, in Hz). */
  from: number;
  to: number;
  /** When it starts after the sound starts, and how long it lasts, in seconds. */
  delay: number;
  seconds: number;
  /** 0..1. */
  volume: number;
  /** Seconds to rise to full volume; then it fades out to the end. */
  attack: number;
  /** Holds its volume to the end instead of fading out (a drone, the wind). */
  sustain?: boolean;
  /** With sustain: seconds of fading out at the very end (a held note that lets go), instead of stopping at once. */
  release?: number;
  /** The volume swells and sinks `hz` times a second, by `depth` (0..1) of it. */
  wobble?: { hz: number; depth: number };
}

export interface SoundRecipe {
  layers: readonly SoundLayer[];
  /** 0..1, for the whole sound. */
  volume: number;
  /** Played round and round: the end is blended into the start, so the seam can't be heard. */
  loop?: boolean;
  /**
   * How long the sound is, in seconds, when it isn't simply until its last layer ends (music: a track of 32 bars).
   * In a loop, whatever sounds on past the end (an echo, a long last note) comes round into the start.
   */
  seconds?: number;
}

/** A looped sound's last this many seconds are blended into its start. */
export const LOOP_BLEND_SECONDS = 0.5;

/** How long the sound is, in seconds: until its last layer ends. */
export function soundSeconds(recipe: SoundRecipe): number {
  return recipe.seconds ?? Math.max(0, ...recipe.layers.map((l) => l.delay + l.seconds));
}

/** The sound as samples (-1..1), mono, at `sampleRate` samples a second. */
export function renderSound(recipe: SoundRecipe, sampleRate: number): Float32Array<ArrayBuffer> {
  const length = Math.max(1, Math.ceil(soundSeconds(recipe) * sampleRate));
  // A loop is made a little longer, its held layers running on past the end; that extra bit is then blended into the start.
  const blend = recipe.loop ? Math.min(length, Math.ceil(LOOP_BLEND_SECONDS * sampleRate)) : 0;
  const made = new Float32Array(length + blend);
  // In a loop of a set length, the notes that ring on past the end come round into the start, as the next time round.
  // Only the drones held through the whole loop are blended at the seam instead.
  const wrapped = recipe.loop && recipe.seconds !== undefined ? new Float32Array(length) : null;
  recipe.layers.forEach((layer, i) => {
    const seed = 0x5eed + i * 7919;
    const drone = layer.sustain === true && (wrapped === null || (layer.delay === 0 && layer.seconds * sampleRate >= length));
    if (wrapped && !drone) addLayer(wrapped, layer, recipe.volume, sampleRate, seed, 0, true);
    else addLayer(made, layer, recipe.volume, sampleRate, seed, drone ? blend : 0, false);
  });
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const share = i < blend ? i / blend : 1;
    const sample = made[i]! * share + (i < blend ? made[length + i]! * (1 - share) : 0) + (wrapped ? wrapped[i]! : 0);
    out[i] = Math.max(-1, Math.min(1, sample));
  }
  return out;
}

function addLayer(out: Float32Array, layer: SoundLayer, volume: number, sampleRate: number, seed: number, extra: number, wrap: boolean): void {
  const start = Math.floor(layer.delay * sampleRate);
  const count = Math.floor(layer.seconds * sampleRate) + extra;
  const attack = Math.max(1, Math.floor(layer.attack * sampleRate));
  const release = layer.sustain && layer.release ? Math.max(1, Math.floor(layer.release * sampleRate)) : 0;
  let phase = 0;
  let noise = seed >>> 0;
  let filtered = 0;
  // The pitch slides evenly in octaves (exponentially in Hz), as the ear hears it: the same step up or down each sample.
  const sliding = layer.to !== layer.from;
  const step = sliding && count > 1 ? Math.pow(layer.to / layer.from, 1 / (count - 1)) : 1;
  let hz = layer.from;
  // A one-pole low-pass filter for noise: the higher `hz`, the brighter the hiss.
  const brightness = (at: number) => 1 - Math.exp((-2 * Math.PI * at) / sampleRate);
  let k = brightness(hz);
  const gain = layer.volume * volume;
  for (let i = 0; i < count && (wrap || start + i < out.length); i++, hz *= step) {
    const t = count > 1 ? i / (count - 1) : 0;
    // Rises over `attack`, then fades to nothing at the end (or holds, when sustained), swelling with the wobble.
    const fade = layer.sustain ? (release > 0 ? Math.min(1, (count - i) / release) : 1) : (1 - t) * (1 - t);
    const wobble = layer.wobble ? 1 - layer.wobble.depth * (0.5 - 0.5 * Math.cos((2 * Math.PI * layer.wobble.hz * i) / sampleRate)) : 1;
    const envelope = Math.min(1, i / attack) * fade * wobble;
    let sample: number;
    if (layer.wave === 'noise') {
      noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
      const white = noise / 0x80000000 - 1;
      if (sliding) k = brightness(hz);
      filtered += k * (white - filtered);
      sample = filtered * 1.6;
    } else {
      phase = (phase + hz / sampleRate) % 1;
      sample = waveAt(layer.wave, phase);
    }
    out[wrap ? (start + i) % out.length : start + i]! += sample * envelope * gain;
  }
}

function waveAt(wave: Exclude<Wave, 'noise'>, phase: number): number {
  switch (wave) {
    case 'sine':
      return Math.sin(phase * 2 * Math.PI);
    case 'square':
      return phase < 0.5 ? 0.6 : -0.6;
    case 'triangle':
      return 1 - 4 * Math.abs(phase - 0.5);
    case 'sawtooth':
      return (2 * phase - 1) * 0.7;
  }
}
