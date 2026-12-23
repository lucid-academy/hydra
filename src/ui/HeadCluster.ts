// The head counter (Piotr 2026-12-23): all nine kinds of head in one group, as in his picture
// (art/concept/heads/hydra-heads-cluster-gemini.jpeg), made of the heads' own painted portraits (dialogue_<class>).
// Kinds the hydra has now are in full colour, with how many she has; the others are faded. Press a head for its page
// (HeadPage). Where each head sits is in headPages.json cluster.

import * as Phaser from 'phaser';
import type { GameData } from '../data';
import type { HeadRecord } from '../sim/battle';
import { FONT } from './fonts';
import { fillText } from './mutationText';

/** The middle of the group on the 640×360 screen: between the hydra's name and the seals round End Turn. */
export const HEAD_CLUSTER = { x: 446, y: 318 } as const;

/** Faded: a greyer, darker copy of a portrait, made once. */
const FADE_FILTER = 'grayscale(0.7) brightness(0.62)';

interface ClusterHead {
  classId: string;
  image: Phaser.GameObjects.Image;
  count: Phaser.GameObjects.Text;
  size: number;
  /** Keys of the portrait in colour and faded. */
  keys: { lit: string; faded: string };
}

export class HeadCluster {
  private readonly heads: ClusterHead[] = [];
  private readonly hint: Phaser.GameObjects.Text;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly data: GameData,
    onOpen: (classId: string) => void,
  ) {
    const { cluster } = data.headPages;
    const left = HEAD_CLUSTER.x - cluster.width / 2;
    const top = HEAD_CLUSTER.y - cluster.height / 2;
    for (const place of cluster.heads) {
      const lit = `dialogue_${place.class}`;
      if (!scene.textures.exists(lit)) continue;
      const faded = fadedCopy(scene, lit);
      const size = place.size * cluster.width;
      const x = left + place.x * cluster.width;
      const y = top + place.y * cluster.height;
      const image = scene.add.image(x, y, lit).setFlipX(place.flip);
      fit(image, size);
      image.setInteractive({ pixelPerfect: true, alphaTolerance: 40, useHandCursor: true });
      const name = data.heads.classes[place.class]?.displayName ?? place.class;
      image.on('pointerover', () => {
        if (scene.input.activePointer.wasTouch) return;
        fit(image, size * 1.08);
        this.hint.setText(name).setPosition(left, top - 2).setVisible(true);
      });
      image.on('pointerout', () => {
        fit(image, size);
        this.hint.setVisible(false);
      });
      image.on('pointerup', () => {
        fit(image, size);
        this.hint.setVisible(false);
        onOpen(place.class);
      });
      const count = scene.add
        .text(x + (place.flip ? -size * 0.3 : size * 0.3), y + size * 0.28, '', { fontFamily: FONT.title, fontSize: '8px', color: '#fff1c9', stroke: '#05090a', strokeThickness: 2 })
        .setOrigin(0.5, 0.5);
      this.heads.push({ classId: place.class, image, count, size, keys: { lit, faded } });
    }
    this.hint = scene.add
      .text(left, top, '', { fontFamily: FONT.text, fontSize: '9px', color: '#efe0c2', backgroundColor: '#05090add', padding: { x: 4, y: 2 } })
      .setOrigin(0, 1)
      .setVisible(false);
  }

  show(heads: readonly HeadRecord[]): void {
    const { labels } = this.data.headPages;
    for (const head of this.heads) {
      const n = heads.filter((h) => h.classId === head.classId).length;
      const key = n > 0 ? head.keys.lit : head.keys.faded;
      if (head.image.texture.key !== key) {
        head.image.setTexture(key);
        fit(head.image, head.size);
      }
      head.image.setAlpha(n > 0 ? 1 : 0.8);
      head.count.setText(n > 1 ? fillText(labels.count, { n }) : '').setVisible(n > 1);
    }
  }
}

/** Scales a portrait so its larger side is `size` screen units. */
function fit(image: Phaser.GameObjects.Image, size: number): void {
  const k = size / Math.max(image.width, image.height);
  image.setScale(k);
}

function fadedCopy(scene: Phaser.Scene, key: string): string {
  const faded = `${key}_faded`;
  if (scene.textures.exists(faded)) return faded;
  const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(faded, source.width, source.height)!;
  const c = texture.context;
  c.filter = FADE_FILTER;
  c.drawImage(source, 0, 0);
  c.filter = 'none';
  texture.refresh();
  return faded;
}
