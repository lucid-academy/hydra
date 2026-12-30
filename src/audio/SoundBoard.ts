// The game's sounds (M7): played by name from any scene (`playSound(scene, 'bite')`). A sound with a file in
// src/data/sounds.json is loaded by the boot scene; the others are made from their recipes (synth.ts) into audio
// buffers when the game starts. The volume and mute are the player's settings, remembered in the browser.
// Under everything, the quiet background of the place (sounds.json ambience) plays round and round, and fades into
// the next place's when the hydra goes somewhere else (`setAmbience(scene, 'surface')`).
// Over the background, music: a looped track per biome and on the title screen (sounds.json music), written as notes
// and made only when it is first needed (a track is long, so they aren't all made at the start), then thrown away
// again when it fades out. The player can turn the music off on its own (the menu's Music button).
// In a place of silence (GAME_DESIGN.md §10.1, `setSilence`) the music fades out, the background sinks, and a heart
// beats under it all until the hydra's first step (sounds.json silence).
// Without Web Audio (an old browser) the game is simply silent.

import * as Phaser from 'phaser';
import type { SoundsData } from '../data/schemas';
import { loadSettings, saveSettings } from '../save';
import type { Settings } from '../save';
import { getContext } from '../scenes/context';
import { exposeMusic } from '../testHooks';
import { trackRecipe } from './music';
import type { TrackMade, TrackRequest } from './musicWorker';
import { renderSound } from './synth';

const REGISTRY_KEY = 'soundBoard';
/** A place's background fades in and out over this many seconds. */
const AMBIENCE_FADE_SECONDS = 1.2;
/** Music is made at this many samples a second: half the usual, so it is made twice as fast and takes half the memory. */
const MUSIC_SAMPLE_RATE = 22050;

export type AmbiencePlace = 'underground' | 'surface' | 'battle' | 'title';

/** The cache key of a sound. */
export const soundKey = (id: string): string => `sound_${id}`;

export class SoundBoard {
  readonly settings: Settings;
  private readonly lastPlayed = new Map<string, number>();
  /** The two long-lived loops: the place's background, and the music over it (the Big World trial). */
  private readonly looped: Record<'ambience' | 'music', { id: string; sound: Phaser.Sound.BaseSound } | null> = { ambience: null, music: null };
  /** The track the place asks for, played or not (the music may be off). */
  private wantedTrack: string | null = null;
  /** Makes the music tracks away from the game (made the first time one is needed); the tracks being made. */
  private worker: Worker | null = null;
  private readonly making = new Set<string>();
  /** The hydra lies in a place of silence; the heart that beats there meanwhile. */
  private silent = false;
  private heart: Phaser.Sound.BaseSound | null = null;

  constructor(
    private readonly game: Phaser.Game,
    private readonly data: SoundsData,
  ) {
    this.settings = loadSettings(data.defaultVolume);
    this.apply();
    this.makeMissing();
    exposeMusic(() => ({
      wanted: this.wantedTrack,
      playing: this.looped.music?.id ?? null,
      silent: this.silent,
      heartbeat: this.heart !== null,
      made: Object.keys(this.data.sounds).filter((id) => this.data.sounds[id]!.notes && this.game.cache.audio.exists(soundKey(id))),
    }));
  }

  /** Plays a sound by its name in sounds.json (unknown or not ready: nothing). The same sound at most every minGapSeconds. */
  play(id: string): void {
    const key = soundKey(id);
    if (this.settings.muted || !this.game.cache.audio.exists(key)) return;
    const now = this.game.loop.time;
    if (now - (this.lastPlayed.get(id) ?? -Infinity) < this.data.minGapSeconds * 1000) return;
    this.lastPlayed.set(id, now);
    try {
      this.game.sound.play(key);
    } catch {
      // A sound that can't play (audio not unlocked yet, no device) is not worth stopping the game for.
    }
  }

  /** Plays the sound of a moment (sounds.json cues), if it has one. */
  cue<G extends keyof SoundsData['cues']>(group: G, name: string): void {
    const id = (this.data.cues[group] as Record<string, string | undefined>)[name];
    if (id) this.play(id);
  }

  /**
   * The background of a place (sounds.json ambience), looped; the one before fades out. null: none. Underground,
   * the biome the hydra is in may have its own.
   */
  ambience(place: AmbiencePlace | null, biome?: string): void {
    const ofBiome = place === 'underground' && biome !== undefined ? this.data.ambience.biomes?.[biome] : undefined;
    const id = ofBiome !== undefined ? ofBiome : place === 'title' ? null : place ? this.data.ambience[place] : null;
    // Silence lasts only while the hydra lies still underground.
    if (place !== 'underground') this.setSilence(false);
    this.loop('ambience', id, this.ambienceVolume());
    // The biome's music (or the title's) plays over its background; anywhere without a track, the music fades away.
    const music = this.data.music;
    const ofPlace = place === 'title' ? (music?.title ?? null) : place === 'underground' && biome !== undefined ? (music?.biomes?.[biome] ?? null) : null;
    this.wantedTrack = ofPlace;
    this.playWantedTrack();
  }

  /** Turns the music on or off on its own, remembered with the other settings. */
  setMusicOn(on: boolean): void {
    this.settings.musicOn = on;
    saveSettings(this.settings);
    this.playWantedTrack();
  }

  private playWantedTrack(): void {
    const track = this.settings.musicOn ? this.wantedTrack : null;
    // A track not made yet: the music before fades out meanwhile, and this one comes in once it is ready.
    if (track !== null && !this.game.cache.audio.exists(soundKey(track))) {
      this.loop('music', null, 0);
      this.makeMusic(track);
      return;
    }
    this.loop('music', track, this.musicVolume());
  }

  /** The music's volume now: none in a place of silence. */
  private musicVolume(): number {
    return this.silent ? 0 : (this.data.music?.volume ?? 0);
  }

  /** The background's volume now: sunk in a place of silence. */
  private ambienceVolume(): number {
    return this.data.ambience.volume * (this.silent ? (this.data.silence?.backgroundShare ?? 1) : 1);
  }

  /**
   * A place of silence (GAME_DESIGN.md §10.1): the music fades out, the background sinks and a heart beats, slowly;
   * all of it comes back the same way once she is out of it.
   */
  setSilence(on: boolean): void {
    const silence = this.data.silence;
    if (on === this.silent || !silence) return;
    this.silent = on;
    const seconds = silence.fadeSeconds;
    if (this.looped.music) this.fade(this.looped.music.sound, this.musicVolume(), false, undefined, seconds);
    if (this.looped.ambience) this.fade(this.looped.ambience.sound, this.ambienceVolume(), false, undefined, seconds);
    if (!on) {
      if (this.heart) this.fade(this.heart, 0, true, undefined, seconds);
      this.heart = null;
      return;
    }
    if (!this.game.cache.audio.exists(soundKey(silence.heartbeat))) return;
    try {
      const heart = this.game.sound.add(soundKey(silence.heartbeat), { loop: true, volume: 0 });
      heart.play();
      this.fade(heart, silence.heartbeatVolume, false, undefined, seconds);
      this.heart = heart;
    } catch {
      // No heart, then: the quiet is enough.
    }
  }

  /** Has a track made in the worker (or here, where there are no workers), then plays it if it is still wanted. */
  private makeMusic(id: string): void {
    const sound = this.data.sounds[id];
    const manager = this.game.sound;
    if (!sound || !(manager instanceof Phaser.Sound.WebAudioSoundManager) || this.making.has(id)) return;
    const request: TrackRequest = { id, recipe: trackRecipe(sound), sampleRate: MUSIC_SAMPLE_RATE };
    try {
      this.worker ??= this.startWorker();
      this.making.add(id);
      this.worker.postMessage(request);
    } catch {
      this.making.delete(id);
      this.musicMade({ id, samples: renderSound(request.recipe, request.sampleRate) });
    }
  }

  private startWorker(): Worker {
    const worker = new Worker(new URL('./musicWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<TrackMade>) => this.musicMade(event.data);
    return worker;
  }

  private musicMade({ id, samples }: TrackMade): void {
    this.making.delete(id);
    const manager = this.game.sound;
    if (!(manager instanceof Phaser.Sound.WebAudioSoundManager)) return;
    if (!this.game.cache.audio.exists(soundKey(id))) {
      const buffer = manager.context.createBuffer(1, samples.length, MUSIC_SAMPLE_RATE);
      buffer.copyToChannel(samples, 0);
      this.game.cache.audio.add(soundKey(id), buffer);
    }
    if (this.settings.musicOn && this.wantedTrack === id) this.playWantedTrack();
  }

  /** Keeps one of the long-lived loops on `id`: the one before fades out, the new one fades in. null: silence. */
  private loop(channel: 'ambience' | 'music', id: string | null, volume: number): void {
    if ((this.looped[channel]?.id ?? null) === id) return;
    const before = this.looped[channel];
    // A track that fades out is thrown away with its sound: it is made again if the hydra comes back.
    if (before) this.fade(before.sound, 0, true, channel === 'music' ? before.id : undefined);
    this.looped[channel] = null;
    if (id === null || !this.game.cache.audio.exists(soundKey(id))) return;
    try {
      const sound = this.game.sound.add(soundKey(id), { loop: true, volume: 0 });
      sound.play();
      this.fade(sound, volume, false);
      this.looped[channel] = { id, sound };
    } catch {
      // No background, then.
    }
  }

  /** Slides a sound's own volume to `to` over `seconds`; when `thenEnd`, it is thrown away once silent. */
  private fade(sound: Phaser.Sound.BaseSound, to: number, thenEnd: boolean, thenForget?: string, seconds = AMBIENCE_FADE_SECONDS): void {
    if (sound instanceof Phaser.Sound.WebAudioSound) {
      const gain = sound.volumeNode.gain;
      const now = (this.game.sound as Phaser.Sound.WebAudioSoundManager).context.currentTime;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(to, now + seconds);
    } else if ('setVolume' in sound && typeof sound.setVolume === 'function') {
      sound.setVolume(to);
    }
    // Real time, not the game's: the sound fades even while the game is paused or the scene is gone.
    if (thenEnd)
      setTimeout(() => {
        sound.destroy();
        if (thenForget !== undefined && this.looped.music?.id !== thenForget && this.wantedTrack !== thenForget) this.game.cache.audio.remove(soundKey(thenForget));
      }, seconds * 1000 + 100);
  }

  setVolume(volume: number): void {
    this.settings.volume = Math.min(1, Math.max(0, volume));
    this.settings.muted = this.settings.volume === 0;
    this.apply();
    saveSettings(this.settings);
  }

  setMuted(muted: boolean): void {
    this.settings.muted = muted;
    this.apply();
    saveSettings(this.settings);
  }

  private apply(): void {
    this.game.sound.volume = this.settings.volume;
    this.game.sound.mute = this.settings.muted;
  }

  /** Every sound without a file is made from its recipe, as a Web Audio buffer in Phaser's audio cache; music waits until it is needed. */
  private makeMissing(): void {
    const manager = this.game.sound;
    if (!(manager instanceof Phaser.Sound.WebAudioSoundManager)) return;
    const context = manager.context;
    for (const [id, sound] of Object.entries(this.data.sounds)) {
      if (sound.notes || this.game.cache.audio.exists(soundKey(id))) continue;
      const samples = renderSound(trackRecipe(sound), context.sampleRate);
      const buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      this.game.cache.audio.add(soundKey(id), buffer);
    }
  }
}

/** The game's sounds; made the first time a scene asks (after the boot scene has loaded the sound files). */
export function soundBoard(scene: Phaser.Scene, data: SoundsData): SoundBoard {
  let board = scene.registry.get(REGISTRY_KEY) as SoundBoard | undefined;
  if (!board) {
    board = new SoundBoard(scene.game, data);
    scene.registry.set(REGISTRY_KEY, board);
  }
  return board;
}

/** Plays a sound by its name in sounds.json, from any scene. */
export function playSound(scene: Phaser.Scene, id: string): void {
  soundBoard(scene, getContext(scene).data.sounds).play(id);
}

/** Plays the sound of a moment (sounds.json cues: ui, map or battle), from any scene. */
export function playCue(scene: Phaser.Scene, group: keyof SoundsData['cues'], name: string): void {
  soundBoard(scene, getContext(scene).data.sounds).cue(group, name);
}

/** The background sound of a place (sounds.json ambience), from any scene; null: silence. */
export function setAmbience(scene: Phaser.Scene, place: AmbiencePlace | null, biome?: string): void {
  soundBoard(scene, getContext(scene).data.sounds).ambience(place, biome);
}

/** Is the hydra lying in a place of silence (GAME_DESIGN.md §10.1)? The music fades and a heart beats while she is. */
export function setSilence(scene: Phaser.Scene, on: boolean): void {
  soundBoard(scene, getContext(scene).data.sounds).setSilence(on);
}
