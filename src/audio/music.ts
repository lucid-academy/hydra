// Music written as notes: a track in src/data/sounds.json may carry `notes`, events like
// { "note": "D3", "at": 4, "beats": 3 }, next to its layers. Before the synth renders the track, each note becomes
// ordinary layers: a tone at the note's pitch, starting `at` beats in and lasting `beats`, with a soft attack.
// Times are in beats (the track's beatSeconds says how long a beat is), so a melody reads like a score.
// A note may also say how it sounds and comes back, so a score stays short:
//   hold     it keeps its volume and lets go softly at the end (a sung or bowed note), instead of dying away;
//   repeat   it is played again `times` more times, every `every` beats (a pulse, an ostinato);
//   echo     it answers itself `times` times, every `every` beats, each time `fall` as loud (a big hollow space);
//   chorus   a second voice a few cents off joins it, so it shimmers (a choir, an organ);
//   overtones   quiet sines above it at these multiples of its pitch (a bell, a glass, a metal hum);
//   wave "noise"   a hiss whose brightness is the note's pitch (a drum, a click, a breath).
// Plain number work, no browser, so it can be tested.

import type { SoundLayer, SoundRecipe, Wave } from './synth';

export interface NoteEvent {
  /** "A4", "Bb2", "F#3": a letter, b or # if any, then the octave. A4 is 440 Hz. */
  note: string;
  /** When it starts, in beats from the track's start. */
  at: number;
  beats: number;
  /** The note slides to this pitch over its length (a fall, a bend). */
  slideTo?: string;
  wave?: Wave;
  volume?: number;
  /** Seconds to full volume: music swells softly, so the default is slow for long notes. */
  attack?: number;
  wobble?: { hz: number; depth: number };
  hold?: boolean;
  repeat?: { times: number; every: number };
  echo?: { times: number; every: number; fall: number };
  /** How far off the second voice is, in cents (100 cents = a semitone). */
  chorus?: number;
  overtones?: readonly { ratio: number; volume: number }[];
}

/** How a note turns into a layer when it doesn't say otherwise. */
const NOTE_DEFAULTS = { wave: 'triangle', volume: 0.15, attackShare: 0.25, attackMost: 0.6, releaseShare: 0.3, releaseMost: 2 } as const;

const STEPS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The pitch of a note name, in Hz: noteHz("A4") is 440. */
export function noteHz(name: string): number {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!match) throw new Error(`not a note: "${name}" (write it like "D3", "Bb2" or "F#4")`);
  const step = STEPS[match[1]!]! + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0);
  const midi = (Number(match[3]) + 1) * 12 + step;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** The notes of a track as synth layers, their times turned from beats into seconds. */
export function noteLayers(notes: readonly NoteEvent[], beatSeconds: number): SoundLayer[] {
  return notes.flatMap((event) => {
    const seconds = event.beats * beatSeconds;
    const hz = noteHz(event.note);
    const to = event.slideTo !== undefined ? noteHz(event.slideTo) : hz;
    const base: SoundLayer = {
      wave: event.wave ?? NOTE_DEFAULTS.wave,
      from: hz,
      to,
      delay: event.at * beatSeconds,
      seconds,
      volume: event.volume ?? NOTE_DEFAULTS.volume,
      attack: event.attack ?? Math.min(NOTE_DEFAULTS.attackMost, seconds * NOTE_DEFAULTS.attackShare),
      wobble: event.wobble,
      ...(event.hold ? { sustain: true, release: Math.min(NOTE_DEFAULTS.releaseMost, seconds * NOTE_DEFAULTS.releaseShare) } : {}),
    };
    // One sounding of the note: the note itself, its second voice and its overtones.
    const voices: SoundLayer[] = [base];
    if (event.chorus) {
      const off = Math.pow(2, event.chorus / 1200);
      voices.push({ ...base, from: hz * off, to: to * off, volume: base.volume * 0.7 });
    }
    for (const overtone of event.overtones ?? []) {
      voices.push({ ...base, wave: 'sine', from: hz * overtone.ratio, to: to * overtone.ratio, volume: base.volume * overtone.volume });
    }
    // Played again (repeat), then each playing answered by its echoes.
    const times: { delay: number; gain: number }[] = [];
    for (let r = 0; r <= (event.repeat?.times ?? 0); r++) {
      const start = (event.at + r * (event.repeat?.every ?? 0)) * beatSeconds;
      for (let e = 0; e <= (event.echo?.times ?? 0); e++) {
        times.push({ delay: start + e * (event.echo?.every ?? 0) * beatSeconds, gain: Math.pow(event.echo?.fall ?? 1, e) });
      }
    }
    return times.flatMap(({ delay, gain }) => voices.map((voice) => ({ ...voice, delay, volume: voice.volume * gain })));
  });
}

/** What a track in sounds.json says about itself, as far as making its sound goes. */
export interface TrackData {
  volume: number;
  loop?: boolean;
  layers: readonly SoundLayer[];
  notes?: readonly NoteEvent[];
  beatSeconds?: number;
  beats?: number;
}

/** A beat lasts this long when a track doesn't say. */
const DEFAULT_BEAT_SECONDS = 0.5;

/** The recipe the synth renders for a sound of sounds.json: its layers, its notes as more layers, and its length. */
export function trackRecipe(sound: TrackData): SoundRecipe {
  const beatSeconds = sound.beatSeconds ?? DEFAULT_BEAT_SECONDS;
  const layers = sound.notes ? [...sound.layers, ...noteLayers(sound.notes, beatSeconds)] : sound.layers;
  return {
    layers,
    volume: sound.volume,
    loop: sound.loop ?? false,
    ...(sound.beats !== undefined ? { seconds: sound.beats * beatSeconds } : {}),
  };
}
