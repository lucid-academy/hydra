// Makes a music track away from the game (a Web Worker): a track is long, and making it takes a second or two that
// would otherwise freeze the map. Gets { id, recipe, sampleRate }, answers { id, samples }.

import { renderSound } from './synth';
import type { SoundRecipe } from './synth';

export interface TrackRequest {
  id: string;
  recipe: SoundRecipe;
  sampleRate: number;
}

export interface TrackMade {
  id: string;
  samples: Float32Array<ArrayBuffer>;
}

self.onmessage = (event: MessageEvent<TrackRequest>) => {
  const { id, recipe, sampleRate } = event.data;
  const samples = renderSound(recipe, sampleRate);
  const made: TrackMade = { id, samples };
  self.postMessage(made, { transfer: [samples.buffer] });
};
