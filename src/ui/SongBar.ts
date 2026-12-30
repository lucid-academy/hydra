// The song in the heads on the map's screen (GAME_DESIGN.md §10.1, §10.2): the Fraying bar with a notch for each
// threshold, the Serpent's prophecy for this life, and the relics she carries. Below the top bar, at the left.
// Hover (or tap) the bar for what it means. Under them, the quest chain she follows and what to do next
// (quests.json); a tap opens the journal.

import * as Phaser from 'phaser';
import type { GameData } from '../data';
import { carriedTotal, frayingNow, questLine, setsComplete, songTurnsLeft } from '../sim/turn';
import type { RunRules, RunState } from '../sim/turn';
import { FONT, inCapitals } from './fonts';
import { alertTrack } from './metalwork';
import { fillText } from './mutationText';

const BAR = { width: 80, height: 6 } as const;
const FILL = 0x9b7ee8;
const FULL = 0xd06cff;
const NOTCH = 0xe8d9ff;
const WORDS = '#c9b8ff';
const DONE = '#f3d58e';

export class SongBar {
  private readonly fill: Phaser.GameObjects.Rectangle;
  private readonly value: Phaser.GameObjects.Text;
  private readonly prophecy: Phaser.GameObjects.Text;
  private readonly relics: Phaser.GameObjects.Text;
  /** The quest chain followed: its name and what to do next. */
  private readonly quest: Phaser.GameObjects.Text;
  /** The bar is full: what happens at the end of the turn. */
  private readonly full: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private hintText = '';

  constructor(
    scene: Phaser.Scene,
    private readonly data: GameData,
    private readonly rules: RunRules,
    /** Upper left corner of the group, on the 640×360 screen. */
    private readonly left: number,
    private readonly top: number,
    /** A tap on the quest line (opens the journal). */
    onQuest: () => void = () => {},
  ) {
    const mono = { fontFamily: FONT.text, fontSize: '9px' };
    const label = scene.add.text(left, top, inCapitals(data.madness.texts['bar']!), { fontFamily: FONT.title, fontSize: '9px', color: WORDS });
    const barX = left + label.width + 4;
    alertTrack(scene, BAR.width, BAR.height).setPosition(barX + BAR.width / 2, top + 6);
    this.fill = scene.add.rectangle(barX + 1, top + 4, 0, BAR.height - 2, FILL).setOrigin(0, 0);
    const { max, thresholds } = rules.madness;
    for (const t of thresholds) scene.add.rectangle(barX + Math.round((BAR.width - 1) * (t / max)), top + 2, 0.8, BAR.height + 2, NOTCH, 0.7).setOrigin(0.5, 0);
    this.value = scene.add.text(barX + BAR.width + 4, top, '', { ...mono, color: WORDS });
    const zone = scene.add.zone(left, top - 1, barX + BAR.width + 24 - left, 13).setOrigin(0, 0).setInteractive();
    this.hint = scene.add
      .text(left, top + 14, '', { ...mono, color: '#efe0c2', backgroundColor: '#05090add', padding: { x: 4, y: 2 }, wordWrap: { width: 220 } })
      .setDepth(50)
      .setVisible(false);
    zone.on('pointerover', () => this.hint.setText(this.hintText).setVisible(true));
    zone.on('pointerout', () => this.hint.setVisible(false));
    zone.on('pointerup', () => this.hint.setText(this.hintText).setVisible(!this.hint.visible));
    // Narrow enough to stay clear of the messages in the middle of the top (the Serpent's prophecy at the start of a life).
    const band = { ...mono, backgroundColor: '#05090acc', padding: { x: 3, y: 1 }, wordWrap: { width: 150 } };
    this.prophecy = scene.add.text(left, top + 13, '', { ...band, color: WORDS });
    this.relics = scene.add.text(left, top + 26, '', { ...band, color: '#e0c890' });
    // At most two lines, over the heads' portrait if it must (the journal has the rest).
    this.quest = scene.add
      .text(left, top + 39, '', { ...band, color: '#f3e6c4', wordWrap: { width: 220 }, maxLines: 2 })
      .setDepth(1)
      .setInteractive({ useHandCursor: true });
    this.quest.on('pointerup', () => onQuest());
    this.full = scene.add.text(left, top + 13, '', { ...band, color: '#ff9ad8', fontStyle: 'bold' }).setVisible(false);
  }

  show(state: RunState): void {
    const { madness, relics, prophecies } = this.data;
    const { max, thresholds } = this.rules.madness;
    const n = frayingNow(state);
    const share = Math.min(1, n / max);
    this.fill.setSize(Math.round((BAR.width - 2) * share), BAR.height - 2).setFillStyle(n >= max ? FULL : FILL);
    this.value.setText(String(Math.floor(n)));
    const next = thresholds.find((t) => t > n);
    this.hintText = fillText(next !== undefined ? madness.texts['barHint']! : madness.texts['barHintNoNext']!, { n: Math.floor(n), max, next: next ?? max });

    // Full: say plainly what the end of the turn brings, above everything else here.
    const left = songTurnsLeft(state, this.rules);
    const lostWords = { name: madness.lost.name, does: madness.lost.does, turns: left ?? '∞' };
    this.full.setText(fillText(left === 1 ? madness.texts['fullHintLast']! : madness.texts['fullHint']!, lostWords)).setVisible(n >= max);
    const shift = n >= max ? this.full.height + 1 : 0;
    const p = state.prophecy;
    const words = p ? prophecies.prophecies[p.id]?.words : undefined;
    this.prophecy
      .setText(words ? `${prophecies.texts['label']}: “${words}”${p!.fulfilled ? ` (${prophecies.texts['done']})` : ''}` : '')
      .setColor(p?.fulfilled ? DONE : WORDS)
      .setY(this.top + 13 + shift)
      .setVisible(words !== undefined);

    const carried = state.hydra.relics ?? [];
    const names = [
      ...carried.map((id) => relics.relics[id]?.name ?? id),
      ...setsComplete(state.hydra, this.rules).map((id) => `[${relics.sets[id]?.name ?? id}]`),
    ];
    this.relics
      .setText(names.length > 0 ? `${relics.texts['label']} ${carried.length}/${relics.carryAtOnce}: ${names.join(' · ')}` : '')
      .setY(this.prophecy.visible ? this.prophecy.y + this.prophecy.height + 1 : this.top + 13 + shift)
      .setVisible(names.length > 0);

    const quest = questLine(state, this.rules);
    const above = this.relics.visible ? this.relics : this.prophecy.visible ? this.prophecy : null;
    this.quest
      .setText(quest ? `◆ ${quest}` : '')
      .setY(above ? above.y + above.height + 1 : this.top + 13 + shift)
      .setVisible(quest !== null);
  }

  /** Does she see an event's chances (a relic shows them)? */
  showsChances(state: RunState): boolean {
    return carriedTotal(state.hydra, this.rules, 'showChances') > 0;
  }
}
