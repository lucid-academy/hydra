// The head counter (Piotr 2026-12-23): a row of small round portraits, close together, one for every place for a head
// the hydra has (heads.json maxHeads). The heads she has are her heads' own painted portraits (dialogue_<class>), lit
// and clickable; burnt stumps (scars) are charred; places still empty are grey. A press (or hover) on a head tells its
// name, class, level and HP. The gold cameo frame is drawn in code until Astra's ui_head_frame comes.

import * as Phaser from 'phaser';
import type { GameData } from '../data';
import type { HeadRecord } from '../sim/battle';
import { FONT } from './fonts';
import { fillText } from './mutationText';
import { gilt, plate } from './metalwork';
import { SEAL_COLORS } from './seal';

export const HEAD_COUNTER = {
  /** The first cameo's centre, and the step to the next (a little less than a cameo across: they touch). */
  x: 312,
  y: 344,
  step: 18.5,
  radius: 9,
} as const;

type Slot = { kind: 'head'; head: HeadRecord } | { kind: 'stump' } | { kind: 'empty' };

class Cameo {
  readonly glow: Phaser.GameObjects.Image;
  readonly face: Phaser.GameObjects.Image;
  readonly frame: Phaser.GameObjects.Image;
  private faceKey = '';

  constructor(
    private readonly scene: Phaser.Scene,
    readonly x: number,
    readonly y: number,
  ) {
    const size = HEAD_COUNTER.radius * 2;
    this.glow = plate(scene, 'ui_head_glow', size + 10, size + 10, (c) => {
      const g = c.createRadialGradient(0, 0, HEAD_COUNTER.radius - 2, 0, 0, HEAD_COUNTER.radius + 5);
      g.addColorStop(0, 'rgba(198,224,74,0)');
      g.addColorStop(0.35, 'rgba(198,224,74,0.8)');
      g.addColorStop(1, 'rgba(198,224,74,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, HEAD_COUNTER.radius + 5, 0, Math.PI * 2);
      c.fill();
    }).setPosition(x, y);
    this.face = emptyFace(scene).setPosition(x, y);
    this.frame = frame(scene).setPosition(x, y);
  }

  show(slot: Slot): void {
    const key = slot.kind === 'head' ? portraitKey(this.scene, slot.head.classId) : slot.kind === 'stump' ? stumpFace(this.scene) : 'ui_head_empty';
    if (key !== this.faceKey) {
      this.faceKey = key;
      this.face.setTexture(key);
    }
    const lit = slot.kind === 'head';
    this.glow.setVisible(lit);
    // A badly hurt head shows it: redder.
    if (slot.kind === 'head' && slot.head.hp < slot.head.maxHp / 2) this.face.setTint(0xffb0a0);
    else this.face.clearTint();
    this.face.setAlpha(slot.kind === 'empty' ? 0.55 : 1);
    this.frame.setAlpha(lit ? 1 : 0.55);
  }
}

export class HeadCounter {
  private readonly cameos: Cameo[] = [];
  private readonly hint: Phaser.GameObjects.Text;
  private slots: Slot[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly data: GameData,
    private readonly say: (message: string) => void,
  ) {
    const { x, y, step, radius } = HEAD_COUNTER;
    for (let i = 0; i < data.heads.maxHeads; i++) {
      const cameo = new Cameo(scene, x + i * step, y);
      cameo.frame.setInteractive({
        useHandCursor: true,
        hitArea: new Phaser.Geom.Circle(cameo.frame.width / 2, cameo.frame.height / 2, cameo.frame.width / 2),
        hitAreaCallback: Phaser.Geom.Circle.Contains,
      });
      cameo.frame.on('pointerdown', () => cameo.face.setScale(cameo.face.scaleX * 0.92));
      cameo.frame.on('pointerover', () => this.showHint(i));
      cameo.frame.on('pointerout', () => {
        this.restore(cameo);
        this.hint.setVisible(false);
      });
      cameo.frame.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        this.restore(cameo);
        if (pointer.wasTouch) this.say(this.describe(i));
      });
      this.cameos.push(cameo);
    }
    this.hint = scene.add
      .text(x - radius, y - radius - 3, '', { fontFamily: FONT.text, fontSize: '9px', color: '#efe0c2', backgroundColor: '#05090add', padding: { x: 4, y: 2 } })
      .setOrigin(0, 1)
      .setVisible(false);
  }

  show(heads: readonly HeadRecord[], scars: number): void {
    this.slots = this.cameos.map((_, i): Slot => {
      const head = heads[i];
      if (head) return { kind: 'head', head };
      return i < heads.length + scars ? { kind: 'stump' } : { kind: 'empty' };
    });
    this.slots.forEach((slot, i) => this.cameos[i]!.show(slot));
  }

  private restore(cameo: Cameo): void {
    cameo.face.setDisplaySize(HEAD_COUNTER.radius * 2, HEAD_COUNTER.radius * 2);
  }

  private describe(i: number): string {
    const words = this.data.text.actions.heads;
    const slot = this.slots[i];
    if (!slot || slot.kind === 'empty') return words.empty;
    if (slot.kind === 'stump') return words.stump;
    const { head } = slot;
    return fillText(words.head, {
      name: head.name,
      class: this.data.heads.classes[head.classId]?.displayName ?? head.classId,
      level: head.level,
      hp: Math.ceil(head.hp),
      maxHp: head.maxHp,
    });
  }

  private showHint(i: number): void {
    if (this.scene.input.activePointer.wasTouch) return;
    this.hint.setText(this.describe(i)).setVisible(true);
  }
}

// ------------------------------------------------------------ drawing

const SIZE = HEAD_COUNTER.radius * 2;

/** A head's painted portrait cut to a circle (its upper part, where the face is). Falls back to a plain disc. */
function portraitKey(scene: Phaser.Scene, classId: string): string {
  const key = `ui_head_${classId}`;
  const source = `dialogue_${classId}`;
  plate(scene, key, SIZE, SIZE, (c) => {
    const r = HEAD_COUNTER.radius;
    c.save();
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#123937';
    c.fillRect(-r, -r, SIZE, SIZE);
    if (scene.textures.exists(source)) {
      const image = scene.textures.get(source).getSourceImage() as HTMLImageElement;
      // The face is in the upper middle of a portrait: a square of 70% of its width from the top.
      const side = image.width * 0.7;
      c.drawImage(image, (image.width - side) / 2, image.height * 0.02, side, side, -r, -r, SIZE, SIZE);
    }
    c.restore();
  }).destroy();
  return key;
}

function stumpFace(scene: Phaser.Scene): string {
  plate(scene, 'ui_head_stump', SIZE, SIZE, (c) => {
    const r = HEAD_COUNTER.radius;
    const g = c.createRadialGradient(0, 1, 1, 0, 0, r);
    g.addColorStop(0, '#ff8a3a');
    g.addColorStop(0.25, '#6a2e1c');
    g.addColorStop(1, '#1a0c08');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#2a120a';
    c.lineWidth = 0.6;
    c.stroke(new Path2D('M-4 -3 L-1 0 L-3 3 M3 -4 L1 -1 L4 2'));
  }).destroy();
  return 'ui_head_stump';
}

/** An empty place: dark enamel with the faint outline of a head. */
function emptyFace(scene: Phaser.Scene): Phaser.GameObjects.Image {
  return plate(scene, 'ui_head_empty', SIZE, SIZE, (c) => {
    const r = HEAD_COUNTER.radius;
    c.fillStyle = '#0b1617';
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#5a625e';
    c.lineWidth = 0.7;
    c.stroke(new Path2D('M-4 5 C-4 0 -5 -2 -3.5 -4.5 C-2 -6.5 2 -6.5 3.5 -4.5 C5 -2 4 0 4 5'));
    c.fillStyle = '#5a625e';
    c.fillRect(-2.2, -3, 1, 1);
    c.fillRect(1.2, -3, 1, 1);
  });
}

function frame(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const r = HEAD_COUNTER.radius;
  return plate(scene, 'ui_head_frame', SIZE + 4, SIZE + 4, (c) => {
    c.strokeStyle = '#05090a';
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(0, 0.4, r + 0.3, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = gilt(c, -r, r);
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = SEAL_COLORS.icon;
    c.fill(new Path2D(`M-1 ${-r - 0.6} L0 ${-r + 1.2} L1 ${-r - 0.6} Z`));
  });
}
