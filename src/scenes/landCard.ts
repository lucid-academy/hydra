// The first discovery has a full vista. Later generations see an illustrated strip over the map.
import * as Phaser from 'phaser';
import { SCREEN } from '../scaling';
import { FONT } from '../ui/fonts';
import { returnBanner } from '../ui/locationArt';
import { color, getContext } from './context';
import { LIGHT_TEXTURE } from './mapLight';
import { hasPicture } from './mapScenery';
import { discoverySeal } from './titleArt';
import { animateVista } from './landMotion';

const CENTRE = SCREEN.width / 2;
const shadow = { color: '#020908', blur: 5, offsetY: 1, fill: true, stroke: true };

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

export function landCard(scene: Phaser.Scene, biomeId: string, firstEver: boolean, motion: boolean) {
  const data = getContext(scene).data;
  const biome = data.biomes.biomes[biomeId]!;
  const vista = `discovery_${biomeId}`;
  const full = firstEver && hasPicture(scene, data, vista);
  const layer = scene.add.container(0, 0).setDepth(100).setScrollFactor(0).setAlpha(0);
  const label = (line: string, y: number, style: Phaser.Types.GameObjects.Text.TextStyle) => {
    const text = scene.add.text(CENTRE, y, line, { align: 'center', ...style }).setOrigin(0.5);
    layer.add(text);
    return text;
  };

  if (full) {
    layer.add(scene.add.image(CENTRE, SCREEN.height / 2, vista));
    if (motion) animateVista(layer, biomeId);
    layer.add(shade(scene));
    layer.add(discoverySeal(scene).setPosition(CENTRE, 243));
  } else if (firstEver) {
    layer.add(scene.add.rectangle(CENTRE, 264, SCREEN.width, 148, 0x05090a, 0.88));
    layer.add(scene.add.image(CENTRE, 220, LIGHT_TEXTURE).setTint(color(biome.colors.glow)).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(360, 70));
  }

  const rule = biome.mapRule?.text;
  if (firstEver) {
    const title = label(biome.displayName, 220, {
      fontFamily: FONT.title, fontSize: '30px', color: '#ffe3a2', stroke: '#21150a', strokeThickness: 2, shadow,
    });
    if (biome.discoveryLine) label(biome.discoveryLine, 263, {
      fontFamily: FONT.story, fontStyle: 'italic', fontSize: '13px', color: '#fff3da', shadow, wordWrap: { width: 540 },
    });
    if (rule) {
      const caption = label(rule, 291, { fontFamily: FONT.text, fontSize: '11px', color: '#dbebdf', shadow });
      // Balance long rules over two lines, keeping short ones intact.
      if (caption.width > 440) caption.setWordWrapWidth(Math.ceil(caption.width * 0.58));
    }
    label(data.text.lineages.landDiscovered, 327, {
      fontFamily: FONT.text, fontSize: '9px', color: '#e3b763', shadow,
    });
    return { full, layer, title };
  }

  layer.add(returnBanner(scene, biomeId).setPosition(CENTRE, 302));
  const title = label(biome.displayName, rule ? 288 : 302, { fontFamily: FONT.title, fontSize: '17px', color: '#ffe3a2' }).setX(CENTRE + 53);
  if (rule) label(rule, 315, { fontFamily: FONT.text, fontSize: '10px', color: '#d8e0d0', wordWrap: { width: 264 } }).setX(CENTRE + 53);
  return { full, layer, title };
}
