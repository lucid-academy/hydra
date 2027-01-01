// A vignette of the actual site, at the edge of a page from the Book.
// Both the shrine and the place panel use it. Neither changes the map or the run.
import type * as Phaser from 'phaser';
import { isQuestFigure } from '../assets/density';
import { SCREEN } from '../scaling';

export interface LocationArt {
  biome: string;
  /** Full-width scene for an illustrated event, when available. */
  panorama?: string;
  /** A figure in the foreground. The panoramas already include their own landmarks. */
  figure?: string;
}

// Horizontal point of interest in each panorama, measured from its left edge.
const FOCUS: Readonly<Record<string, number>> = {
  floodedCaves: 0.63, rootTangle: 0.44, oldCrypts: 0.59, saltMines: 0.62, fungalDeeps: 0.25,
  lairSwamp: 0.27, surface: 0.88,
};

const EVENT_ART: Readonly<Record<string, string>> = {
  noviceChecklist: 'map_messenger', lostPilgrim: 'map_messenger', brotherEadmer: 'map_messenger',
  titheBox: 'map_hoard', certifiedRelic: 'map_hoard', pedlarsHoard: 'map_hoard', minersCache: 'map_hoard',
  groaningRock: 'map_threshold_rubbleChoke', warmCrack: 'map_threshold_smoulderingSeam', cinderSwarm: 'map_threshold_smoulderingSeam',
  pillarOfSalt: 'map_place_saltSaint', strangeSalt: 'map_clump_saltMines_crystals', brineSpring: 'map_place_brineLake',
  paleRing: 'map_clump_fungalDeeps_puffballs', capThatTrades: 'map_clump_fungalDeeps_giantcaps',
  mycelialGarden: 'map_clump_fungalDeeps_myceliummound', slowKnight: 'map_encounter_1',
  lastNote: 'map_place_silentBell', hushedCarving: 'map_threshold_sealedDoor', sealedSarcophagus: 'map_clump_oldCrypts_sarcophagi',
  villageWell: 'map_settlement_village', sunkenStores: 'map_hoard', oldSkull: 'map_remains',
  lostPatrolAsh: 'map_order_lostPatrol', lostPatrolChannels: 'map_order_ropedPatrol',
  lostPatrolCity: 'map_order_measuringKnight', oasisQuietChapel: 'map_order_refugeChapel',
  // Raids (deeds.json raids): the place itself, before.
  raidVillage: 'map_settlement_village', raidEmptyVillage: 'map_settlement_village', raidDoubtingVillage: 'map_settlement_village',
  raidVillageBlows: 'map_settlement_village', raidVillageWatch: 'map_settlement_village',
  raidMill: 'map_settlement_mill', raidWatchtower: 'map_settlement_watchtower', raidWatchtowerManned: 'map_settlement_watchtower',
};

export function eventArt(id: string, biome: string, mapFigure?: string | null): LocationArt {
  // Keep the giver in sight when the meeting has no painted panorama of its own.
  const giver = mapFigure && isQuestFigure(mapFigure) ? mapFigure : undefined;
  return { biome, figure: EVENT_ART[id] ?? giver, panorama: 'event_' + id };
}

const PAGE_WIDTH = 592;
export const EVENT_WIDTH = 336;
export const EVENT_HEIGHT = 112;
export const TEXT_X = 100;
type Ink = CanvasRenderingContext2D;

function paintEvent(scene: Phaser.Scene, c: Ink, key: string, w: number, h: number, band: number): void {
  c.fillStyle = '#081012';
  c.fillRect(0, 0, w, h);
  const image = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const x = (w - EVENT_WIDTH) / 2;
  // Keep the horizon and the lights deep in the shaft in view on longer pages.
  const crop = (EVENT_HEIGHT - band) * (key === 'event_channelEdge' ? 0.8 : 0.5);
  c.drawImage(image, 0, crop * 2, image.width, band * 2, x, 11, EVENT_WIDTH, band);
  c.strokeStyle = '#917040';
  c.lineWidth = 0.5;
  c.strokeRect(x, 11, EVENT_WIDTH, band);
}

function paint(scene: Phaser.Scene, c: Ink, art: LocationArt, w: number, h: number, pictureWidth: number): void {
  const centre = pictureWidth * 0.45;
  const source = (key: string) => scene.textures.get(key).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const vista = 'discovery_' + art.biome;
  const backdrop = source(scene.textures.exists(vista) ? vista : 'title_sky');
  const scale = Math.max(pictureWidth / backdrop.width, h / backdrop.height);
  const x = Math.min(0, Math.max(pictureWidth - backdrop.width * scale, centre - backdrop.width * scale * (FOCUS[art.biome] ?? 0.5)));
  c.fillStyle = '#081012';
  c.fillRect(0, 0, w, h);
  c.save();
  c.beginPath();
  c.rect(0, 0, pictureWidth, h);
  c.clip();
  c.save();
  // Keep the castle on the open side of the illustration, away from the words.
  if (art.biome === 'surface') {
    c.translate(pictureWidth, 0);
    c.scale(-1, 1);
  }
  c.globalAlpha = art.figure ? 0.47 : 1;
  c.drawImage(backdrop, x, 0, backdrop.width * scale, backdrop.height * scale);
  c.restore();

  if (art.figure && scene.textures.exists(art.figure)) {
    const figure = source(art.figure);
    const toad = art.figure === 'dialogue_oldMotherToad';
    const stairs = art.figure === 'map_passage';
    const lake = art.figure === 'map_place_brineLake';
    const giver = isQuestFigure(art.figure);
    // Let the steps and the near bank run off the bottom of the picture.
    const top = stairs ? figure.height * 0.73 : 0;
    // Keep journal sprites sharp at a whole pixel multiple on the 2× page canvas.
    const size = giver ? Math.min(5, Math.floor(h * 1.4 / figure.height)) / 2
      : stairs || lake ? pictureWidth * 1.15 / figure.width
      : Math.min(pictureWidth * (toad ? 1 : 0.77) / figure.width, h * 0.8 / figure.height);
    const width = figure.width * size;
    const height = (figure.height - top) * size;
    const bottom = stairs || lake ? h + height * 0.19 : toad ? h : h * 0.89;
    if (stairs) {
      const shaft = c.createLinearGradient(0, 0, 0, h * 0.76);
      shaft.addColorStop(0, 'rgba(255,244,197,0.68)');
      shaft.addColorStop(1, 'rgba(255,227,144,0)');
      c.fillStyle = shaft;
      c.fill(new Path2D(`M110 0 H141 L213 ${h} H54 Z`));
    }
    c.shadowColor = '#020405';
    c.shadowBlur = 24;
    c.shadowOffsetY = 10;
    if (giver) c.imageSmoothingEnabled = false;
    c.drawImage(figure, 0, top, figure.width, figure.height - top, centre - width / 2 - (toad ? 26 : 0), bottom - height, width, height);
  }
  c.restore();

  const fade = c.createLinearGradient(0, 0, pictureWidth, 0);
  fade.addColorStop(0.52, 'rgba(8,16,18,0)');
  fade.addColorStop(0.87, 'rgba(8,16,18,0.93)');
  fade.addColorStop(1, '#081012');
  c.fillStyle = fade;
  c.fillRect(0, 0, pictureWidth, h);
  const tone = c.createLinearGradient(0, 0, 0, h);
  tone.addColorStop(0, 'rgba(0,5,7,0.52)');
  tone.addColorStop(0.3, 'rgba(0,5,7,0)');
  tone.addColorStop(0.78, 'rgba(0,5,7,0)');
  tone.addColorStop(1, 'rgba(0,5,7,0.83)');
  c.fillStyle = tone;
  c.fillRect(0, 0, w, h);
}

function border(c: Ink, w: number, h: number): void {
  c.strokeStyle = '#bc965b';
  c.lineWidth = 1;
  c.strokeRect(0.5, 0.5, w - 1, h - 1);
  c.strokeStyle = '#6f5839';
  c.lineWidth = 0.5;
  c.strokeRect(3, 3, w - 6, h - 6);
  for (const x of [0, w]) for (const y of [0, h]) {
    c.save();
    c.translate(x, y);
    c.scale(x === 0 ? 1 : -1, y === 0 ? 1 : -1);
    c.fillStyle = '#edc582';
    c.fill(new Path2D('M3 3 H29 L13 5 L5 13 L3 29 Z M8 8 L15 6 L9 14 Z'));
    c.restore();
  }
}

/** Repaint only when a page opens or its content changes. One texture for all places, one for the small banner. */
function illustration(scene: Phaser.Scene, key: string, art: LocationArt, w: number, h: number, pictureWidth: number, band = 0) {
  const texture = scene.textures.exists(key)
    ? scene.textures.get(key) as Phaser.Textures.CanvasTexture
    : scene.textures.createCanvas(key, w * 2, h * 2)!;
  texture.setSize(w * 2, h * 2);
  const c = texture.context;
  c.save();
  c.scale(2, 2);
  if (band && art.panorama) paintEvent(scene, c, art.panorama, w, h, band);
  else paint(scene, c, art, w, h, pictureWidth);
  border(c, w, h);
  c.restore();
  texture.refresh();
  texture.setSmoothPixelArt(false);
  return scene.add.image(0, 0, texture).setScale(0.5);
}

export function locationPage(scene: Phaser.Scene, art: LocationArt, height: number, band = 0) {
  // The full-screen dimmer intercepts taps while the location is open.
  const dim = scene.add.rectangle(0, 0, SCREEN.width, SCREEN.height, 0x020608, 0.89).setInteractive();
  const page = illustration(scene, 'location_page', art, band ? EVENT_WIDTH + 24 : PAGE_WIDTH, height, 270, band);
  return [dim, page];
}

export function returnBanner(scene: Phaser.Scene, biome: string) {
  return illustration(scene, 'known_land', { biome }, 400, 68, 124);
}
