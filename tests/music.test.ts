// Music written as notes (src/audio/music.ts) and the tracks of the biomes (sounds.json music).

import { describe, expect, it } from 'vitest';
import { noteHz, noteLayers, trackRecipe } from '../src/audio/music';
import { renderSound } from '../src/audio/synth';
import { loadGameData } from '../src/data';

const data = loadGameData();

describe('notes', () => {
  it('a note name is its concert pitch', () => {
    expect(noteHz('A4')).toBeCloseTo(440);
    expect(noteHz('D3')).toBeCloseTo(146.83, 1);
    expect(noteHz('Bb3')).toBeCloseTo(233.08, 1);
    expect(noteHz('F#4')).toBeCloseTo(369.99, 1);
    expect(noteHz('C4')).toBeCloseTo(261.63, 1);
    expect(() => noteHz('H2')).toThrow('not a note');
    expect(() => noteHz('A')).toThrow('not a note');
  });

  it('a note becomes a layer at its beat, with a soft attack no longer than a share of the note', () => {
    const [layer] = noteLayers([{ note: 'A4', at: 4, beats: 2 }], 0.5);
    expect(layer).toMatchObject({ from: 440, to: 440, delay: 2, seconds: 1, wave: 'triangle' });
    expect(layer!.attack).toBeCloseTo(0.25);
    // A long note's attack stops growing, and a slide ends on the other pitch.
    const [slide] = noteLayers([{ note: 'D2', at: 0, beats: 8, slideTo: 'D3' }], 1);
    expect(slide!.attack).toBeCloseTo(0.6);
    expect(slide!.to).toBeCloseTo(noteHz('D3'));
    // What the note spells out wins over the defaults.
    const [own] = noteLayers([{ note: 'C4', at: 1, beats: 1, wave: 'sine', volume: 0.3, attack: 0.02 }], 1);
    expect(own).toMatchObject({ wave: 'sine', volume: 0.3, attack: 0.02 });
  });
});

describe('how a note sounds and comes back', () => {
  it('repeat plays it again every so many beats, and echo answers each playing more quietly', () => {
    const layers = noteLayers([{ note: 'A4', at: 1, beats: 1, volume: 0.2, repeat: { times: 2, every: 4 }, echo: { times: 1, every: 0.5, fall: 0.5 } }], 1);
    expect(layers.map((l) => l.delay)).toEqual([1, 1.5, 5, 5.5, 9, 9.5]);
    expect(layers.map((l) => l.volume)).toEqual([0.2, 0.1, 0.2, 0.1, 0.2, 0.1]);
  });

  it('chorus adds a voice a few cents off, overtones add sines above, hold keeps it up and lets go softly', () => {
    const layers = noteLayers([{ note: 'A4', at: 0, beats: 4, chorus: 10, overtones: [{ ratio: 2, volume: 0.5 }], hold: true }], 1);
    expect(layers).toHaveLength(3);
    expect(layers[1]!.from).toBeCloseTo(440 * Math.pow(2, 10 / 1200));
    expect(layers[2]).toMatchObject({ wave: 'sine', from: 880 });
    expect(layers.every((l) => l.sustain && (l.release ?? 0) > 0)).toBe(true);
  });

  it('in a loop of a set length, a note ringing past the end comes round into the start', () => {
    const recipe = trackRecipe({
      volume: 1,
      loop: true,
      beats: 4,
      beatSeconds: 0.25,
      layers: [{ wave: 'sine', from: 50, to: 50, delay: 0, seconds: 1, volume: 0.001, attack: 0.01, sustain: true }],
      notes: [{ note: 'A4', at: 3.5, beats: 2, wave: 'sine', attack: 0.001 }],
    });
    const samples = renderSound(recipe, 8000);
    expect(samples.length).toBe(8000);
    const loudest = (from: number, to: number) => samples.subarray(from, to).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    expect(loudest(0, 800)).toBeGreaterThan(0.02);
  });
});

describe('the music of the biomes', () => {
  it('each biome with music is a real biome and names a looped track that exists', () => {
    for (const [biome, id] of Object.entries(data.sounds.music?.biomes ?? {})) {
      if (biome === '//' || id === null) continue;
      expect(data.biomes.biomes, biome).toHaveProperty(biome);
      expect(data.sounds.sounds, biome).toHaveProperty(id);
      expect(data.sounds.sounds[id]!.loop, biome).toBe(true);
    }
  });

  it('the title has a track, and every track is a loop of a set length whose notes start inside it and never clip', () => {
    const music = data.sounds.music!;
    expect(music.title).toBeTruthy();
    const ids = new Set([music.title, ...Object.values(music.biomes ?? {})].filter((id): id is string => typeof id === 'string'));
    expect(ids.size).toBeGreaterThan(10);
    for (const id of ids) {
      const track = data.sounds.sounds[id]!;
      expect(track.loop, id).toBe(true);
      if (track.beats === undefined) continue; // the first trial track (Fungal Deeps) is as long as its layers
      for (const note of track.notes ?? []) expect(note.at, `${id} ${note.note}`).toBeLessThan(track.beats);
      const samples = renderSound(trackRecipe(track), 4000);
      const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      expect(peak, id).toBeLessThan(0.9);
      expect(peak, id).toBeGreaterThan(0.02);
    }
  });
});
