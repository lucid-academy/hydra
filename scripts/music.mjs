// Saves the game's music as WAV files, to listen to outside the game: each track made exactly as the game makes it.
// The tracks are written as notes in src/data/sounds.json (see src/audio/music.ts); change them there and run again.
// Usage: npm run music                    every track, into music-preview/ (not kept in the repo)
//        npm run music -- lairSwamp       only that one   ("music_lairSwamp" works too)
//        npm run music -- --loops 2       each file plays its loop twice, so the seam can be heard
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runnerImport } from 'vite';

const RATE = 44100;
const args = process.argv.slice(2);
const loopsAt = args.indexOf('--loops');
const loops = loopsAt >= 0 ? Math.max(1, Number(args[loopsAt + 1]) || 1) : 1;
const only = args.find((a, i) => !a.startsWith('--') && i !== loopsAt + 1);
const out = resolve('music-preview');
mkdirSync(out, { recursive: true });

const { module } = await runnerImport(resolve('scripts/music.ts'), { logLevel: 'warn' });
for (const track of module.musicTracks(RATE, only)) {
  const file = resolve(out, `${track.id}.wav`);
  writeFileSync(file, wav(track.samples, loops));
  const db = (v) => (20 * Math.log10(Math.max(v, 1e-6))).toFixed(1);
  console.log(`${track.id.padEnd(24)} ${track.seconds.toFixed(1).padStart(5)} s  peak ${db(track.peak)} dB  loudness ${db(track.rms)} dB  made in ${Math.round(track.madeInMs)} ms  (${track.where.join(', ')})`);
}
console.log(`\nSaved to ${out}`);

/** 16-bit mono WAV of the samples, played `loops` times over. */
function wav(samples, loops) {
  const count = samples.length * loops;
  const buffer = Buffer.alloc(44 + count * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + count * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(count * 2, 40);
  for (let i = 0; i < count; i++) buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i % samples.length])) * 32767), 44 + i * 2);
  return buffer;
}
