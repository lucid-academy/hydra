// Loads every image listed in the manifest (or draws its placeholder), cuts hex tiles out of terrain textures,
// then starts the first scene. Each image keeps its logical size at its own pixel density, and the
// fonts come from public/fonts/; the first scene waits for the fonts, because a text keeps the font it was made with.

import * as Phaser from 'phaser';
import { optionalPicture, placeholderFor } from '../assets/placeholders';
import { soundBoard, soundKey } from '../audio/SoundBoard';
import { isTerrainTextureKey } from '../assets/terrain';
import { buildTerrainTiles } from '../assets/terrainTiles';
import { loadFonts } from '../ui/fonts';
import { getContext } from './context';
import { SceneKey, startableScenes } from './sceneKeys';
import { artDensity, HD_DENSITY } from '../assets/density';
import { useDensity } from './view';
import { makeSoftPatches } from './mapScenery';

export class BootScene extends Phaser.Scene {
  private fontsReady: Promise<void> = Promise.resolve();

  constructor() {
    super(SceneKey.Boot);
  }

  preload(): void {
    const { data } = getContext(this);
    this.fontsReady = loadFonts();
    const meter = document.querySelector<HTMLProgressElement>('#loading progress');
    if (meter) this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      meter.value = Math.max(meter.value, value);
    });
    this.queuePictures(false);
    // Sounds with a file (sounds.json); the others are made in code (SoundBoard).
    for (const [id, sound] of Object.entries(data.sounds.sounds)) if (sound.file !== null) this.load.audio(soundKey(id), sound.file);
  }

  private queuePictures(retry: boolean): number {
    let count = 0;
    for (const [key, entry] of Object.entries(getContext(this).data.manifest.images)) {
      // Notebook pages live in the catalogue until there is an in-game Book.
      if (key.startsWith('codex_')) continue;
      if (!entry.file || (retry && this.textures.exists(key))) continue;
      const density = artDensity(key);
      // Old sheets have the same filenames but a different grid. Never cut the browser's
      // cached 2× sheet into (larger) frames from a new build.
      const source = density > HD_DENSITY ? entry.file + '?art=' + density : entry.file;
      const url = retry ? source + (source.includes('?') ? '&' : '?') + 'retry=1' : source;
      if (entry.frames !== undefined) this.load.spritesheet(key, url, { frameWidth: entry.width * density, frameHeight: entry.height * density });
      else this.load.image(key, url);
      count++;
    }
    return count;
  }

  create(): void {
    // Phaser can finish preloading even if an image could not be decoded. Try a fresh URL
    // once before falling back to drawings, so a failed download never marks a hex in green.
    this.load.maxRetries = 0;
    if (this.queuePictures(true)) {
      this.load.once(Phaser.Loader.Events.COMPLETE, this.finish, this);
      this.load.start();
    } else this.finish();
  }

  private finish(): void {
    const { data, params } = getContext(this);
    for (const [key, entry] of Object.entries(data.manifest.images)) {
      if (!entry.file || !this.textures.exists(key)) continue;
      const texture = this.textures.get(key);
      const density = artDensity(key);
      useDensity(texture, density);
      if (density > HD_DENSITY) texture.setSmoothPixelArt(false);
    }
    // Keep the brushwork in the cover and painted portraits smooth (GAME_DESIGN.md §13).
    for (const key of Object.keys(data.manifest.images)) {
      if ((key.startsWith('dialogue_') || key === 'title_illustration') && this.textures.exists(key)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    for (const [key, entry] of Object.entries(data.manifest.images)) {
      if (isTerrainTextureKey(key) || this.textures.exists(key)) continue;
      // Scenery, landmarks and panoramas have their own fallbacks when the texture is absent.
      if (entry.file !== null && (!key.startsWith('map_') || optionalPicture(key))) continue;
      const draw = placeholderFor(key);
      if (!draw) throw new Error(`Manifest image "${key}" has no file and no placeholder drawer.`);
      draw(this, key, entry.width, entry.height, data.palette, data);
    }
    // Ground patches with soft edges, so the floor painted round them melts into the map's ground (mapScenery.ts).
    for (const [key, entry] of Object.entries(data.manifest.images)) {
      if (key.startsWith('map_patches_') && entry.file && this.textures.exists(key)) makeSoftPatches(this, key, data.biomes.sceneryLayout.patchSoftEdge);
    }
    buildTerrainTiles(this, data);
    soundBoard(this, data.sounds);

    let first: string = SceneKey.Title;
    if (params.scene !== null) {
      if (startableScenes.includes(params.scene)) first = params.scene;
      else console.warn(`?scene=${params.scene} is unknown. Available: ${startableScenes.join(', ')}`);
    }

    void this.fontsReady.then(() => {
      document.getElementById('loading')?.remove();
      this.scene.start(first);
      if (params.debug) this.scene.launch(SceneKey.DebugOverlay);
    });
  }
}
