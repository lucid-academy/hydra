// The test panel (Piotr 2026-12-30, thread "Zbuduj panel testowy w grze"): quick tools to try the game out on the map.
// Opens from the menu's "Test panel" button or key F2; balance.json testTools.panel turns it off for a real release.
// Three pages: Run (moves without a limit, quiet heads and Serpent, levels, resources, the Fraying, heal, reveal,
// calm), Heads (cut one off, grow one of a class) and Notes (mark a part of the screen with a note for Claude, and
// send every note as one file). It only draws and passes commands to the run (RunController, sim/turn/testTools.ts).

import * as Phaser from 'phaser';
import { color, getContext } from '../scenes/context';
import type { RunController } from '../scenes/RunController';
import type { MapScene } from '../scenes/MapScene';
import { SCREEN } from '../scaling';
import { biomeShares, depthNow, frayingNow, lowestLevel, mapOf } from '../sim/turn';
import type { TestResource } from '../sim/turn';
import { clearTestNotes, loadTestNotes, saveTestNotes, testNotesFile, testNotesFileName } from '../save';
import type { TestNote } from '../save';
import { Button } from './Button';
import type { ButtonStyle } from './Button';
import { FONT, inCapitals } from './fonts';
import { enamelPanel } from './frieze';
import { biomeTestColor } from './testColors';

type Page = 'run' | 'heads' | 'map' | 'notes';

const PANEL = { width: 214, top: 26, right: 6 } as const;
const ROW = 22;
const GAP = 3;
const RESOURCE_STEP = 10;
/** The Fraying buttons move the bar by this share of it. */
const FRAYING_SHARE = 0.2;
/** A tap (or a drag smaller than this, in screen units) marks a square this big around it. */
const TAP_BOX = 48;
const MIN_DRAG = 8;
/** Pictures kept with a note: the marked part at most this many pixels on its long side, the whole screen this wide. */
const PICTURE_MAX = 720;
const SCREEN_WIDTH = 960;

export interface TestPanelHost {
  run: RunController;
  map: () => MapScene | null;
  toast: (message: string) => void;
  seed: () => number;
  generation: () => number;
  /** The tutorial: the guide and every tip show again (tutorial.json texts.resetTips). */
  resetTutorial?: { label: string; press: () => void };
}

export class TestPanel {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly body: Phaser.GameObjects.Container;
  private back: Phaser.GameObjects.Image | null = null;
  private page: Page = 'run';
  /** The world event picked on the Map page (worldEvents.json), by its place in the list. */
  private worldEvent = 0;
  private marking: { layer: Phaser.GameObjects.Container; frame: Phaser.GameObjects.Graphics; start: { x: number; y: number } | null } | null = null;
  private busy = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    private readonly host: TestPanelHost,
  ) {
    this.body = scene.add.container(0, 0);
    this.layer = scene.add.container(0, 0, [this.body]).setDepth(depth).setVisible(false);
  }

  get visible(): boolean {
    return this.layer.visible;
  }

  /** Marking a spot for a note: the screen takes the presses. */
  get isMarking(): boolean {
    return this.marking !== null;
  }

  open(): void {
    this.layer.setVisible(true);
    this.draw();
  }

  close(): void {
    this.layer.setVisible(false);
  }

  toggle(): void {
    if (this.visible) this.close();
    else this.open();
  }

  /** The run changed: the page shows it. */
  refresh(): void {
    if (this.visible) this.draw();
  }

  /** Esc: stops marking, or closes the panel. Returns whether it did anything. */
  escape(): boolean {
    if (this.marking) {
      this.stopMarking();
      return true;
    }
    if (this.visible) {
      this.close();
      return true;
    }
    return false;
  }

  private get words() {
    return getContext(this.scene).data.text.testPanel;
  }

  // ---------------------------------------------------------------- drawing

  private draw(): void {
    this.body.removeAll(true);
    const { width } = SCREEN;
    const left = width - PANEL.right - PANEL.width + 8;
    const inner = PANEL.width - 16;
    const top = PANEL.top + 6;
    const words = this.words;
    this.body.add(this.scene.add.text(left + 10, top + 1, inCapitals(words.title), { fontFamily: FONT.title, fontSize: '11px', color: '#f3d58e' }));
    this.body.add(this.button(left + inner - 24, top + 7, 48, 16, words.close, () => this.close(), { textColor: '#f0b080' }));
    const tabs: Array<[Page, string]> = [
      ['run', words.tabRun],
      ['heads', words.tabHeads],
      ['map', words.tabMap],
      ['notes', words.tabNotes],
    ];
    const tabWidth = (inner - GAP * (tabs.length - 1)) / tabs.length;
    tabs.forEach(([page, label], i) => {
      const tab = this.button(left + tabWidth / 2 + i * (tabWidth + GAP), top + 28, tabWidth, 18, label, () => {
        this.page = page;
        this.draw();
      }, { textColor: page === this.page ? '#f6e6bd' : '#9a9a8a' });
      this.body.add(tab);
    });
    const y = top + 44;
    const pages: Record<Page, () => number> = {
      run: () => this.drawRun(left, y, inner),
      heads: () => this.drawHeads(left, y, inner),
      map: () => this.drawMap(left, y, inner),
      notes: () => this.drawNotes(left, y, inner),
    };
    const bottom = pages[this.page]();
    this.fitBack(bottom + 10);
  }

  /** The enamel behind, as tall as the page; it takes the presses on it, so the map under it doesn't move. */
  private fitBack(bottom: number): void {
    const height = Math.ceil((bottom - PANEL.top) / 10) * 10;
    if (this.back?.getData('height') === height) return;
    this.back?.destroy();
    this.back = enamelPanel(this.scene, `ui_test_panel_${height}`, PANEL.width, height)
      .setPosition(SCREEN.width - PANEL.right - PANEL.width / 2, PANEL.top + height / 2)
      .setInteractive()
      .setData('height', height);
    this.layer.addAt(this.back, 0);
  }

  private drawRun(left: number, top: number, inner: number): number {
    const { run } = this.host;
    const words = this.words;
    const settings = run.testSettings;
    const half = (inner - GAP) / 2;
    let y = top + ROW / 2;
    this.body.add(this.button(left + inner / 2, y, inner, ROW - 2, settings.unlimitedMoves ? words.movesUnlimited : words.movesNormal, () => run.setTestSwitch('unlimitedMoves', !settings.unlimitedMoves), { on: settings.unlimitedMoves }));
    y += ROW;
    this.body.add(this.button(left + half / 2, y, half, ROW - 2, settings.quietHeads ? words.headsQuiet : words.headsTalk, () => run.setTestSwitch('quietHeads', !settings.quietHeads), { on: settings.quietHeads }));
    this.body.add(this.button(left + half + GAP + half / 2, y, half, ROW - 2, settings.quietSerpent ? words.serpentQuiet : words.serpentSpeaks, () => run.setTestSwitch('quietSerpent', !settings.quietSerpent), { on: settings.quietSerpent }));
    y += ROW - 4;
    this.body.add(this.label(left, y, words.levels));
    y += 10 + ROW / 2;
    const count = lowestLevel(run.rules);
    const now = run.state.hydra.layer === 'surface' ? 0 : depthNow(run.state);
    const levelWidth = Math.min(24, (inner - GAP * count) / (count + 1));
    for (let level = 0; level <= count; level++) {
      const button = this.button(left + levelWidth / 2 + level * (levelWidth + GAP), y, levelWidth, ROW - 2, level === 0 ? '0' : `-${level}`, () => run.jumpToLevel(level));
      if (level === now) button.setEnabled(false);
      this.body.add(button);
    }
    y += ROW / 2 + 2;
    this.body.add(this.label(left, y, words.add.replace('{n}', String(RESOURCE_STEP))));
    y += 10 + ROW / 2;
    const resources: Array<[TestResource, string]> = [
      ['muck', words.muck],
      ['moisture', words.moisture],
      ['bones', words.bones],
      ['resonance', words.resonance],
    ];
    const quarter = (inner - GAP * 3) / 4;
    resources.forEach(([kind, label], i) => {
      this.body.add(this.button(left + quarter / 2 + i * (quarter + GAP), y, quarter, ROW - 2, label, () => run.addResourceForTest(kind, RESOURCE_STEP), { fontSize: '8px' }));
    });
    y += ROW / 2 + 2;
    const max = run.rules.madness.max;
    this.body.add(this.label(left, y, words.fraying.replace('{n}', String(Math.floor(frayingNow(run.state)))).replace('{max}', String(max))));
    y += 10 + ROW / 2;
    const third = (inner - GAP * 2) / 3;
    const step = Math.max(1, Math.round(max * FRAYING_SHARE));
    const fray: Array<[string, number | null]> = [
      [words.frayDown, -step],
      [words.frayEmpty, null],
      [words.frayUp, step],
    ];
    fray.forEach(([label, amount], i) => this.body.add(this.button(left + third / 2 + i * (third + GAP), y, third, ROW - 2, label, () => run.frayForTest(amount))));
    y += ROW + 4;
    const extras: Array<[string, () => void]> = [
      [words.heal, () => run.healForTest()],
      [run.testSettings.noFog ? words.revealed : words.reveal, () => run.setTestSwitch('noFog', !run.testSettings.noFog)],
      [words.calm, () => run.calmAlertForTest()],
    ];
    extras.forEach(([label, press], i) => this.body.add(this.button(left + third / 2 + i * (third + GAP), y, third, ROW - 2, label, press, { fontSize: '8px', on: i === 1 && run.testSettings.noFog })));
    const reset = this.host.resetTutorial;
    if (reset) {
      y += ROW + 4;
      this.body.add(this.button(left + inner / 2, y, inner, ROW - 2, reset.label, reset.press, { fontSize: '8px' }));
    }
    return y + ROW / 2;
  }

  private drawHeads(left: number, top: number, inner: number): number {
    const { run } = this.host;
    const { heads } = getContext(this.scene).data;
    const words = this.words;
    const third = (inner - GAP * 2) / 3;
    let y = top;
    this.body.add(this.label(left, y, words.heads));
    y += 10;
    const own = run.state.hydra.heads;
    const half = (inner - GAP) / 2;
    own.forEach((head, i) => {
      const column = i % 2;
      const rowY = y + Math.floor(i / 2) * ROW + ROW / 2;
      const kind = heads.classes[head.classId]?.displayName ?? head.classId;
      const button = this.button(left + half / 2 + column * (half + GAP), rowY, half, ROW - 2, `${head.name}, ${kind}`, () => run.removeHeadForTest(head.id), { fontSize: '8px' });
      if (own.length <= 1) button.setEnabled(false);
      this.body.add(button);
    });
    y += Math.ceil(own.length / 2) * ROW + 4;
    const room = own.length < run.rules.maxHeads;
    this.body.add(this.label(left, y, room ? words.grow : words.noRoom));
    y += 10;
    Object.entries(heads.classes).forEach(([classId, kind], i) => {
      const column = i % 3;
      const rowY = y + Math.floor(i / 3) * ROW + ROW / 2;
      const button = this.button(left + third / 2 + column * (third + GAP), rowY, third, ROW - 2, kind.displayName, () => run.addHeadForTest(classId), { fontSize: '8px' });
      if (!room) button.setEnabled(false);
      this.body.add(button);
    });
    return y + Math.ceil(Object.keys(heads.classes).length / 3) * ROW;
  }

  /** The map coloured by biome, and how much of this level's map each biome takes (Piotr 2026-12-30). */
  private drawMap(left: number, top: number, inner: number): number {
    const { run } = this.host;
    const words = this.words;
    const { biomes } = getContext(this.scene).data.biomes;
    const on = run.testSettings.showBiomes;
    const half = (inner - GAP) / 2;
    let y = top + ROW / 2;
    this.body.add(this.button(left + half / 2, y, half, ROW - 2, on ? words.hideBiomes : words.showBiomes, () => run.setTestSwitch('showBiomes', !on), { on }));
    const noFog = run.testSettings.noFog;
    this.body.add(this.button(left + half + GAP + half / 2, y, half, ROW - 2, noFog ? words.revealed : words.reveal, () => run.setTestSwitch('noFog', !noFog), { on: noFog }));
    y += ROW / 2 + 4;
    const help = this.scene.add.text(left, y, words.biomesHelp, { fontFamily: FONT.text, fontSize: '8px', color: '#bdb4a0', wordWrap: { width: inner } });
    this.body.add(help);
    y += help.height + 4;
    const percent = (share: number) => (share * 100).toFixed(share < 0.1 ? 1 : 0);
    for (const share of biomeShares(mapOf(run.state))) {
      const biome = biomes[share.biome];
      this.body.add(this.scene.add.rectangle(left + 4, y + 6, 7, 7, color(biomeTestColor(getContext(this.scene).data, share.biome))).setStrokeStyle(1, 0x050403));
      const line = words.biomeLine.replace('{name}', biome?.displayName ?? share.biome).replace('{share}', percent(share.share)).replace('{open}', percent(share.openShare));
      this.body.add(this.scene.add.text(left + 12, y, line, { fontFamily: FONT.text, fontSize: '9px', color: '#efe6d0' }));
      y += 13;
    }
    return this.drawWorldEvents(left, y + 4, inner);
  }

  /**
   * World events (worldEvents.json, Piotr 2026-12-30): pick one with the arrows and make it happen here at once, or
   * draw one as at the start of a turn. Below the biomes on the Map page.
   */
  private drawWorldEvents(left: number, top: number, inner: number): number {
    const { run } = this.host;
    const words = getContext(this.scene).data.worldEvents.texts;
    const events = run.rules.worldEvents.events;
    if (events.length === 0) return top;
    this.worldEvent = (this.worldEvent + events.length) % events.length;
    const picked = events[this.worldEvent]!;
    let y = top;
    this.body.add(this.label(left, y, words.testTitle));
    y += 12 + ROW / 2;
    const arrow = 18;
    const middle = inner - 2 * (arrow + GAP);
    const step = (by: number) => () => {
      this.worldEvent += by;
      this.draw();
    };
    const levels = picked.levels.map((l) => (l === 0 ? '0' : `-${l}`)).join(', ');
    this.body.add(this.button(left + arrow / 2, y, arrow, ROW - 2, '<', step(-1)));
    this.body.add(this.button(left + arrow + GAP + middle / 2, y, middle, ROW - 2, words.testPick.replace('{name}', picked.name).replace('{levels}', levels), step(1), { fontSize: '8px' }));
    this.body.add(this.button(left + inner - arrow / 2, y, arrow, ROW - 2, '>', step(1)));
    y += ROW;
    const third = (inner - 2 * GAP) / 3;
    const fire = (id: string | null, announce = false) => () => {
      // Happen now shows the event's picture again (when it has one), even if it played earlier in this run.
      if (id && !announce) run.worldEventPicturesShown.delete(id);
      if (!run.worldEventForTest(id, announce)) this.host.toast(words.testNone);
    };
    this.body.add(this.button(left + third / 2, y, third, ROW - 2, words.testNow, fire(picked.id), { on: true, fontSize: '8px' }));
    const warn = this.button(left + third * 1.5 + GAP, y, third, ROW - 2, words.testWarn, fire(picked.id, true), { fontSize: '8px' });
    if (!picked.warning) warn.setEnabled(false);
    this.body.add(warn);
    this.body.add(this.button(left + third * 2.5 + GAP * 2, y, third, ROW - 2, words.testRandom, fire(null), { fontSize: '8px' }));
    y += ROW / 2 + 3;
    const help = this.scene.add.text(left, y, words.testHelp, { fontFamily: FONT.text, fontSize: '8px', color: '#bdb4a0', wordWrap: { width: inner } });
    this.body.add(help);
    return y + help.height;
  }

  private drawNotes(left: number, top: number, inner: number): number {
    const words = this.words;
    const notes = loadTestNotes();
    let y = top;
    const help = this.scene.add.text(left, y, words.notesHelp, { fontFamily: FONT.text, fontSize: '9px', color: '#d8d0bc', wordWrap: { width: inner } });
    this.body.add(help);
    y += help.height + 6 + ROW / 2;
    this.body.add(this.button(left + inner / 2, y, inner, ROW, words.mark, () => this.startMarking(), { on: true }));
    y += ROW / 2 + 6;
    this.body.add(this.label(left, y, words.count.replace('{n}', String(notes.length))));
    y += 12;
    for (const note of notes.slice(-4)) {
      const line = this.scene.add.text(left, y, `• ${note.text}`, { fontFamily: FONT.text, fontSize: '8px', color: '#bdb4a0', wordWrap: { width: inner } });
      line.setText(line.getWrappedText()[0] ?? '');
      this.body.add(line);
      y += 11;
    }
    y += 4 + ROW / 2;
    const half = (inner - GAP) / 2;
    const send = this.button(left + half / 2, y, half, ROW, words.send, () => void this.send());
    const clear = this.button(left + half + GAP + half / 2, y, half, ROW, words.clear, () => {
      clearTestNotes();
      this.host.toast(words.cleared);
      this.draw();
    }, { textColor: '#f0b080' });
    if (notes.length === 0) {
      send.setEnabled(false);
      clear.setEnabled(false);
    }
    this.body.add([send, clear]);
    return y + ROW / 2;
  }

  private label(x: number, y: number, text: string): Phaser.GameObjects.Text {
    return this.scene.add.text(x, y, text, { fontFamily: FONT.text, fontSize: '9px', color: '#c8b0f0' });
  }

  private button(x: number, y: number, width: number, height: number, text: string, press: () => void, extra: { on?: boolean; textColor?: string; fontSize?: string } = {}): Button {
    const { palette } = getContext(this.scene).data;
    const style: ButtonStyle = {
      width,
      height,
      fill: extra.on ? 0x2a4f3a : color(palette.underground.deepTeal),
      border: color(palette.underground.bioluminescence),
      textColor: extra.textColor ?? '#f6e6bd',
      fontSize: extra.fontSize ?? '9px',
    };
    return new Button(this.scene, x, y, text, style, press);
  }

  // ---------------------------------------------------------------- notes

  /** The panel steps aside and the screen takes a drag (or a tap) over what the note is about. */
  private startMarking(): void {
    if (this.marking) return;
    this.close();
    const { width, height } = SCREEN;
    const words = this.words;
    const catcher = this.scene.add.rectangle(0, 0, width, height, 0x000000, 0.001).setOrigin(0, 0).setInteractive();
    const hint = this.scene.add
      .text(width / 2, 4, words.markHint, { fontFamily: FONT.text, fontSize: '10px', color: '#f6e6bd', backgroundColor: '#2a1a40ee', padding: { x: 6, y: 3 } })
      .setOrigin(0.5, 0);
    const done = this.button(width / 2, 30, 80, 18, words.done, () => this.stopMarking(), { textColor: '#f0b080' });
    const frame = this.scene.add.graphics();
    const layer = this.scene.add.container(0, 0, [catcher, frame, hint, done]).setDepth(this.depth + 1);
    this.marking = { layer, frame, start: null };
    const cam = this.scene.cameras.main;
    const at = (pointer: Phaser.Input.Pointer) => cam.getWorldPoint(pointer.x, pointer.y);
    catcher.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.marking || this.busy) return;
      if (pointer.rightButtonDown()) {
        this.stopMarking();
        return;
      }
      const p = at(pointer);
      this.marking.start = { x: p.x, y: p.y };
    });
    catcher.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const start = this.marking?.start;
      if (!start || !pointer.isDown) return;
      const p = at(pointer);
      this.drawFrame(boxOf(start, p));
    });
    catcher.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const start = this.marking?.start;
      if (!this.marking || !start) return;
      this.marking.start = null;
      const p = at(pointer);
      let box = boxOf(start, p);
      if (box.width < MIN_DRAG && box.height < MIN_DRAG) box = { x: p.x - TAP_BOX / 2, y: p.y - TAP_BOX / 2, width: TAP_BOX, height: TAP_BOX };
      box = clampBox(box);
      this.drawFrame(box);
      void this.writeNote(box);
    });
  }

  private stopMarking(): void {
    this.marking?.layer.destroy(true);
    this.marking = null;
    this.open();
    this.page = 'notes';
    this.draw();
  }

  private drawFrame(box: Box): void {
    const frame = this.marking?.frame;
    if (!frame) return;
    frame.clear();
    frame.lineStyle(1.5, 0xff60c0, 1).strokeRect(box.x, box.y, box.width, box.height);
  }

  /** Pictures first (with the marking hidden), then his words; nothing is kept if he gives none. */
  private async writeNote(box: Box): Promise<void> {
    if (!this.marking) return;
    this.busy = true;
    this.marking.layer.setVisible(false);
    const shot = await snapshot(this.scene.game);
    this.marking?.layer.setVisible(true);
    const words = this.words;
    const text = window.prompt(words.prompt, '');
    this.busy = false;
    this.marking?.frame.clear();
    if (text === null || text.trim() === '') return;
    const scale = this.scene.game.canvas.width / SCREEN.width;
    const px = { x: box.x * scale, y: box.y * scale, width: box.width * scale, height: box.height * scale };
    const { run } = this.host;
    const { state } = run;
    const note: TestNote = {
      at: new Date().toISOString(),
      text: text.trim(),
      build: import.meta.env?.VITE_SAVE_PREFIX ? String(import.meta.env.VITE_SAVE_PREFIX).replace(/\.$/, '') : 'main',
      seed: this.host.seed(),
      generation: this.host.generation(),
      turn: state.turn,
      level: state.hydra.layer === 'surface' ? 0 : -depthNow(state),
      hydraAt: { q: state.hydra.position.q, r: state.hydra.position.r },
      marked: { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) },
      spot: this.host.map()?.describeForTest(px.x, px.y, px.width, px.height) ?? null,
      picture: shot ? crop(shot, px, PICTURE_MAX) : null,
      screen: shot ? framedScreen(shot, px, SCREEN_WIDTH) : null,
    };
    const notes = [...loadTestNotes(), note];
    if (saveTestNotes(notes)) this.host.toast(words.saved.replace('{n}', String(notes.length)));
    else if (saveTestNotes([...notes.slice(0, -1), { ...note, screen: null }])) this.host.toast(words.saved.replace('{n}', String(notes.length)));
    else this.host.toast(words.full);
  }

  /** One file with every note: shared straight to an app on a phone that can, downloaded otherwise. */
  private async send(): Promise<void> {
    const words = this.words;
    const notes = loadTestNotes();
    if (notes.length === 0) {
      this.host.toast(words.nothing);
      return;
    }
    const made = new Date();
    const json = JSON.stringify(testNotesFile(notes, made), null, 1);
    const name = testNotesFileName(made);
    const file = new File([json], name, { type: 'application/json' });
    const share = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean };
    if (share.canShare?.({ files: [file] }) && navigator.share) {
      try {
        await navigator.share({ files: [file], title: name });
        this.host.toast(words.sent);
        return;
      } catch {
        // Cancelled, or the phone can't: download it instead.
      }
    }
    const url = URL.createObjectURL(file);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    this.host.toast(words.sent);
  }
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function boxOf(a: { x: number; y: number }, b: { x: number; y: number }): Box {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}

function clampBox(box: Box): Box {
  const x = Math.max(0, Math.min(SCREEN.width - 1, box.x));
  const y = Math.max(0, Math.min(SCREEN.height - 1, box.y));
  return { x, y, width: Math.max(1, Math.min(SCREEN.width - x, box.width)), height: Math.max(1, Math.min(SCREEN.height - y, box.height)) };
}

/** The next frame as it is drawn, or null where the renderer can't give it. */
function snapshot(game: Phaser.Game): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      game.renderer.snapshot((image) => resolve(image instanceof HTMLImageElement ? image : null));
    } catch {
      resolve(null);
    }
  });
}

function crop(image: HTMLImageElement, px: Box, max: number): string {
  const fit = Math.min(1, max / Math.max(px.width, px.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(px.width * fit));
  canvas.height = Math.max(1, Math.round(px.height * fit));
  const c = canvas.getContext('2d');
  if (!c) return '';
  c.imageSmoothingEnabled = fit < 1;
  c.drawImage(image, px.x, px.y, px.width, px.height, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

function framedScreen(image: HTMLImageElement, px: Box, width: number): string {
  const fit = Math.min(1, width / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * fit);
  canvas.height = Math.round(image.height * fit);
  const c = canvas.getContext('2d');
  if (!c) return '';
  c.drawImage(image, 0, 0, canvas.width, canvas.height);
  c.strokeStyle = '#ff40c0';
  c.lineWidth = 3;
  c.strokeRect(px.x * fit, px.y * fit, px.width * fit, px.height * fit);
  return canvas.toDataURL('image/jpeg', 0.7);
}
