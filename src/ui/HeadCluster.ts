// The head counter (Piotr 2026-12-23): all nine kinds of head in one group, as in his picture
// (art/concept/heads/hydra-heads-cluster-gemini.jpeg), made of the heads' own painted portraits (dialogue_<class>).
// Kinds the hydra has now are in full colour, with how many she has; the others are faded. Press a head for its page
// (HeadPage). Where each head sits is in headPages.json cluster.

import * as Phaser from 'phaser';
import type { GameData } from '../data';
import type { HeadRecord } from '../sim/battle';
import { FONT } from './fonts';
import { filteredCopy } from './greyTexture';
import { fillText } from './mutationText';

/** Faded: a greyer, darker copy of a portrait, made once. */
const FADE_FILTER = 'grayscale(0.7) brightness(0.62)';

interface ClusterHead {
  classId: string;
  image: Phaser.GameObjects.Image;
  count: Phaser.GameObjects.Text;
  /** A small violet eye: the song has settled on a head of this kind (GAME_DESIGN.md §10.1). */
  obsessed: Phaser.GameObjects.Arc;
  size: number;
  /** Its size now: bigger when the hydra has such a head, smaller when not. */
  shown: number;
  /** Keys of the portrait in colour and faded. */
  keys: { lit: string; faded: string };
}

export class HeadCluster {
  private readonly heads: ClusterHead[] = [];
  private readonly hint: Phaser.GameObjects.Text;
  private obsessed: ReadonlyArray<{ classId: string; obsession: string }> = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly data: GameData,
    /** The middle of the group on the 640×360 screen (the HUD puts it above the minimap, as Songs of Conquest has its heroes). */
    centre: { x: number; y: number },
    onOpen: (classId: string) => void,
  ) {
    const { cluster } = data.headPages;
    const left = centre.x - cluster.width / 2;
    const top = centre.y - cluster.height / 2;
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
        fit(image, this.shownSize(place.class) * 1.08);
        const o = this.obsessed.find((x) => x.classId === place.class);
        const words = o ? data.madness.obsessions[o.obsession] : undefined;
        this.hint.setText(words ? fillText(data.madness.texts['dotHint']!, { name, obsession: words.name }) : name).setPosition(left + 4, top + cluster.height + 2).setVisible(true);
      });
      image.on('pointerout', () => {
        fit(image, this.shownSize(place.class));
        this.hint.setVisible(false);
      });
      image.on('pointerup', () => {
        fit(image, this.shownSize(place.class));
        this.hint.setVisible(false);
        onOpen(place.class);
      });
      const count = scene.add
        .text(x + (place.flip ? -size * 0.3 : size * 0.3), y + size * 0.28, '', { fontFamily: FONT.title, fontSize: '8px', color: '#fff1c9', stroke: '#05090a', strokeThickness: 2 })
        .setOrigin(0.5, 0.5);
      const obsessed = scene.add
        .circle(x + (place.flip ? size * 0.3 : -size * 0.3), y - size * 0.3, 2.5, 0xd06cff)
        .setStrokeStyle(1, 0x05090a)
        .setVisible(false);
      this.heads.push({ classId: place.class, image, count, obsessed, size, shown: size, keys: { lit, faded } });
    }
    this.hint = scene.add
      .text(left, top, '', { fontFamily: FONT.text, fontSize: '9px', color: '#efe0c2', backgroundColor: '#05090add', padding: { x: 4, y: 2 } })
      .setOrigin(0, 0)
      .setVisible(false);
  }

  private shownSize(classId: string): number {
    return this.heads.find((h) => h.classId === classId)?.shown ?? 0;
  }

  /** `obsessed`: heads the song has settled on, by class, with their obsession. */
  show(heads: readonly HeadRecord[], obsessed: ReadonlyArray<{ classId: string; obsession: string }> = []): void {
    this.obsessed = obsessed;
    const { labels } = this.data.headPages;
    for (const head of this.heads) {
      const n = heads.filter((h) => h.classId === head.classId).length;
      const key = n > 0 ? head.keys.lit : head.keys.faded;
      if (head.image.texture.key !== key) head.image.setTexture(key);
      head.shown = head.size * (n > 0 ? this.data.headPages.cluster.ownedScale : this.data.headPages.cluster.missingScale);
      fit(head.image, head.shown);
      head.image.setAlpha(n > 0 ? 1 : 0.8);
      head.count.setText(n > 1 ? fillText(labels.count, { n }) : '').setVisible(n > 1);
      head.obsessed.setVisible(n > 0 && obsessed.some((o) => o.classId === head.classId));
    }
  }
}

/** Scales a portrait so its larger side is `size` screen units. */
function fit(image: Phaser.GameObjects.Image, size: number): void {
  const k = size / Math.max(image.width, image.height);
  image.setScale(k);
}

function fadedCopy(scene: Phaser.Scene, key: string): string {
  return filteredCopy(scene, key, FADE_FILTER, '_faded');
}
