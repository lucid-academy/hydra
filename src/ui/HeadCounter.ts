// The head counter (Piotr 2026-12-23): a round seal at the serpent's tail showing every place for a head the hydra
// has (heads.json maxHeads). Necks radiate from the middle like the hydra's own: the heads she has in their class's
// colour, burnt stumps (scars) charred, places still empty greyed. In the middle: heads now / most heads.
// Hover (or tap) a head for its name, class, level and HP. Drawn in code until Astra's art (docs/ART_PROMPTS_UI.md).

import * as Phaser from 'phaser';
import type { GameData } from '../data';
import type { HeadRecord } from '../sim/battle';
import { FONT } from './fonts';
import { fillText } from './mutationText';
import { plate } from './metalwork';
import { paintSeal } from './seal';

export const HEAD_COUNTER = { x: 384, y: 330, radius: 28, neckFrom: 9, neck: { width: 8, height: 12 } } as const;

const STUMP_TINT = 0x6a2e1c;
const EMPTY_TINT = 0x59605c;

type Slot = { kind: 'head'; head: HeadRecord } | { kind: 'stump' } | { kind: 'empty' };

export class HeadCounter {
  private readonly necks: Phaser.GameObjects.Image[] = [];
  private readonly count: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private slots: Slot[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly data: GameData,
    private readonly say: (message: string) => void,
  ) {
    const { x, y, radius, neckFrom } = HEAD_COUNTER;
    const max = data.heads.maxHeads;
    plate(scene, 'ui_headcounter', radius * 2 + 6, radius * 2 + 6, (c) => paintSeal(c, radius, false)).setPosition(x, y);
    for (let i = 0; i < max; i++) {
      const angle = (i / max) * Math.PI * 2;
      const neck = neckImage(scene)
        .setOrigin(0.5, 1)
        .setPosition(x + Math.sin(angle) * neckFrom, y - Math.cos(angle) * neckFrom)
        .setRotation(angle);
      neck.setInteractive({ useHandCursor: true });
      neck.on('pointerover', () => this.showHint(i));
      neck.on('pointerout', () => this.hint.setVisible(false));
      neck.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (pointer.wasTouch) this.say(this.describe(i));
      });
      this.necks.push(neck);
    }
    // The middle: a dark boss with the count.
    plate(scene, 'ui_headcounter_boss', 18, 18, (c) => {
      c.fillStyle = '#05090a';
      c.beginPath();
      c.arc(0, 0, 7.6, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#b98a4c';
      c.lineWidth = 0.6;
      c.stroke();
    }).setPosition(x, y);
    this.count = scene.add.text(x, y, '', { fontFamily: FONT.text, fontSize: '9px', color: '#fff1c9' }).setOrigin(0.5, 0.5);
    this.hint = scene.add
      .text(x - radius, y - radius - 4, '', { fontFamily: FONT.text, fontSize: '9px', color: '#efe0c2', backgroundColor: '#05090add', padding: { x: 4, y: 2 } })
      .setOrigin(0, 1)
      .setVisible(false);
  }

  show(heads: readonly HeadRecord[], scars: number): void {
    const max = this.necks.length;
    this.slots = Array.from({ length: max }, (_, i): Slot => {
      const head = heads[i];
      if (head) return { kind: 'head', head };
      return i < heads.length + scars ? { kind: 'stump' } : { kind: 'empty' };
    });
    this.slots.forEach((slot, i) => {
      const neck = this.necks[i]!;
      if (slot.kind === 'head') {
        const tint = Phaser.Display.Color.HexStringToColor(this.data.heads.classes[slot.head.classId]?.color ?? '#c6e04a').color;
        // A badly hurt head shows it: a little dimmer.
        neck.setTint(tint).setAlpha(slot.head.hp < slot.head.maxHp / 2 ? 0.75 : 1);
      } else neck.setTint(slot.kind === 'stump' ? STUMP_TINT : EMPTY_TINT).setAlpha(slot.kind === 'stump' ? 0.9 : 0.5);
    });
    this.count.setText(String(heads.length));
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

/** One neck and head, pointing up from the bottom middle, pale so the tint gives its colour. */
function neckImage(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const { width, height } = HEAD_COUNTER.neck;
  return plate(scene, 'ui_headcounter_neck', width, height, (c) => {
    c.translate(0, height / 2);
    const body = c.createLinearGradient(-2, 0, 2, 0);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(1, '#9a9a9a');
    c.fillStyle = body;
    // A neck that leans a little, and a head with open jaws at its top.
    c.fill(new Path2D('M-1.3 0 C-1.6 -4 -0.6 -6 -0.9 -8 L0.9 -8 C1.2 -6 1.6 -4 1.3 0 Z'));
    c.fill(new Path2D('M-2.6 -7.6 C-2.8 -10.4 -1.2 -11.8 0 -11.8 C1.2 -11.8 2.8 -10.4 2.6 -7.6 L1.2 -8.6 L0 -7.4 L-1.2 -8.6 Z'));
    c.fillStyle = '#0a0a0a';
    c.fillRect(-1.5, -10.2, 0.8, 0.8);
    c.fillRect(0.7, -10.2, 0.8, 0.8);
    c.strokeStyle = 'rgba(0,0,0,0.6)';
    c.lineWidth = 0.35;
    c.stroke(new Path2D('M-2.6 -7.6 C-2.8 -10.4 -1.2 -11.8 0 -11.8 C1.2 -11.8 2.8 -10.4 2.6 -7.6 L1.2 -8.6 L0 -7.4 L-1.2 -8.6 Z'));
  });
}
