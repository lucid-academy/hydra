// Every first step of this hydra into a land is a full-screen moment: the land's vista (or, until it is drawn,
// a painting of its light), its name drawing itself together, its line and rule. A land no hydra has found yet
// adds the Book's promise; a land the Book already knows says so instead. Coming back into a land shows it again, briefly.
import * as Phaser from 'phaser';
import { HUSHED_CITY, landBiome } from '../assets/cityArt';
import { SCREEN } from '../scaling';
import { FONT } from '../ui/fonts';
import { color, getContext } from './context';
import { LIGHT_TEXTURE } from './mapLight';
import { hasPicture } from './mapScenery';
import { discoverySeal } from './titleArt';
import { animateVista } from './landMotion';

const CENTRE = SCREEN.width / 2;
const shadow = { color: '#020908', blur: 5, offsetY: 1, fill: true, stroke: true };
/** Dark the type stands on, at the bottom of the screen. */
const NIGHT = 0x02080a;

/** Let the vista show through behind the type, with enough contrast even over salt and water. */
function shade(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const name = 'discovery_shade';
  if (!scene.textures.exists(name)) {
    const strip = scene.textures.createCanvas(name, 2, SCREEN.height)!;
    const c = strip.context;
    const gradient = c.createLinearGradient(0, 144, 0, SCREEN.height);
    gradient.addColorStop(0, 'rgba(2,8,10,0)');
    gradient.addColorStop(0.35, 'rgba(2,8,10,0.66)');
    gradient.addColorStop(0.69, 'rgba(2,8,10,0.86)');
    gradient.addColorStop(1, 'rgba(2,8,10,0.94)');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 2, SCREEN.height);
    strip.refresh();
    strip.setSmoothPixelArt(false);
  }
  return scene.add.image(0, 0, name).setOrigin(0).setDisplaySize(SCREEN.width, SCREEN.height);
}

/** A vertical fade from clear to the night colour, `height` units tall, for the lower edge of a short vista. */
function fadeDown(scene: Phaser.Scene, y: number, height: number): Phaser.GameObjects.Image {
  const name = 'discovery_fade_down';
  if (!scene.textures.exists(name)) {
    const strip = scene.textures.createCanvas(name, 2, 64)!;
    const c = strip.context;
    const gradient = c.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, 'rgba(2,8,10,0)');
    gradient.addColorStop(1, 'rgba(2,8,10,1)');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 2, 64);
    strip.refresh();
  }
  return scene.add.image(0, y, name).setOrigin(0).setDisplaySize(SCREEN.width, height);
}

/**
 * The land's painting across the whole width. A wide one sits at the top and fades into
 * the night the type stands on; a 16:9 one fills the screen.
 */
function vistaPicture(scene: Phaser.Scene, layer: Phaser.GameObjects.Container, key: string, biomeId: string, motion: boolean): void {
  const picture = scene.add.image(0, 0, key).setOrigin(0.5, 0);
  const height = (SCREEN.width * picture.height) / picture.width;
  picture.setDisplaySize(SCREEN.width, height);
  const short = height < SCREEN.height - 1;
  if (short) layer.add(scene.add.rectangle(0, 0, SCREEN.width, SCREEN.height, NIGHT).setOrigin(0));
  // The effects and their painting must lean in together, before the screen-space fade.
  const art = scene.add.container(CENTRE, short ? 0 : (SCREEN.height - height) / 2, [picture]);
  layer.add(art);
  if (motion) {
    animateVista(art, biomeId, height);
    scene.tweens.add({ targets: art, scale: 1.04, duration: 9000, ease: 'Sine.easeOut' });
  }
  if (short) layer.add(fadeDown(scene, height - 70, 72));
}

/** A land without its painting yet: its own dark, a deep glow of its light and motes rising through it. */
function lightPicture(scene: Phaser.Scene, layer: Phaser.GameObjects.Container, colors: { rock: string; ground: string; glow: string }, motion: boolean): void {
  const name = `discovery_light_${colors.rock}_${colors.ground}`;
  if (!scene.textures.exists(name)) {
    const canvas = scene.textures.createCanvas(name, 4, 90)!;
    const c = canvas.context;
    const gradient = c.createLinearGradient(0, 0, 0, 90);
    gradient.addColorStop(0, '#020406');
    gradient.addColorStop(0.45, colors.rock);
    gradient.addColorStop(0.7, colors.ground);
    gradient.addColorStop(1, '#02080a');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 4, 90);
    canvas.refresh();
  }
  layer.add(scene.add.image(0, 0, name).setOrigin(0).setDisplaySize(SCREEN.width, SCREEN.height));
  const glow = color(colors.glow);
  const halo = scene.add.image(CENTRE, 150, LIGHT_TEXTURE).setTint(glow).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(760, 320).setAlpha(0.32);
  const core = scene.add.image(CENTRE, 158, LIGHT_TEXTURE).setTint(glow).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(220, 70).setAlpha(0.42);
  layer.add([halo, core]);
  if (motion) scene.tweens.add({ targets: [halo, core], alpha: '+=0.18', duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  for (let i = 0; i < 26; i++) {
    const x = ((i * 97) % 600) + 20;
    const y = 60 + ((i * 53) % 200);
    const mote = scene.add.image(x, y, LIGHT_TEXTURE).setTint(glow).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(6 + (i % 4) * 3, 6 + (i % 4) * 3).setAlpha(0);
    layer.add(mote);
    if (motion) {
      scene.tweens.add({ targets: mote, y: y - 50 - (i % 5) * 12, alpha: { from: 0.9, to: 0 }, duration: 2600 + (i % 7) * 400, delay: (i * 211) % 1600, repeat: -1, ease: 'Sine.easeOut' });
    } else {
      mote.setAlpha(0.5);
    }
  }
}

/** new: no hydra has found the land yet; known: an earlier hydra did; return: this hydra comes back into it. */
export type LandEntry = 'new' | 'known' | 'return';

export function landCard(scene: Phaser.Scene, biomeId: string, entry: LandEntry, motion: boolean) {
  const data = getContext(scene).data;
  const biome = landBiome(data, biomeId)!;
  const vista = `discovery_${biomeId}`;
  const layer = scene.add.container(0, 0).setDepth(100).setScrollFactor(0).setAlpha(0);
  const label = (line: string, y: number, style: Phaser.Types.GameObjects.Text.TextStyle) => {
    const text = scene.add.text(CENTRE, y, line, { align: 'center', ...style }).setOrigin(0.5);
    layer.add(text);
    return text;
  };

  if (hasPicture(scene, data, vista)) vistaPicture(scene, layer, vista, biomeId, motion);
  else lightPicture(scene, layer, biome.colors, motion);
  layer.add(shade(scene));
  layer.add(discoverySeal(scene).setPosition(CENTRE, 243));

  const rule = biome.mapRule?.text;
  const title = label(biome.displayName, 220, {
    fontFamily: FONT.title, fontSize: '30px', color: '#ffe3a2', stroke: '#21150a', strokeThickness: 2, shadow,
  });
  if (biome.discoveryLine) {
    const line = label(biome.discoveryLine, 263, {
      fontFamily: FONT.story, fontStyle: 'italic', fontSize: '13px', color: '#fff3da', shadow,
    });
    // Keep a long discovery (Song Channels) from leaving one word on the second line.
    if (line.width > 540) line.setWordWrapWidth(Math.min(540, Math.ceil(line.width * 0.54)));
  }
  if (rule) {
    const caption = label(rule, 291, { fontFamily: FONT.text, fontSize: '11px', color: '#dbebdf', shadow });
    // Balance long rules over two lines, keeping short ones intact.
    if (caption.width > 440) caption.setWordWrapWidth(Math.ceil(caption.width * 0.58));
  }
  if (entry !== 'return' && biomeId !== HUSHED_CITY) label(entry === 'new' ? data.text.lineages.landDiscovered : data.text.lineages.landKnown, 327, {
    fontFamily: FONT.text, fontSize: '9px', color: entry === 'new' ? '#e3b763' : '#b9c4b4', shadow,
  });
  return { full: true, layer, title };
}
