// The menu (M7), on the map and in battle: Resume, the sound's volume and the music on or off, on the map its view (Near or Far, §5.9), the
// world's seed, and Quit to the title.
// It covers the whole screen with a dim layer, so nothing under it can be pressed while it is open. The game is
// saved after every move, so quitting loses nothing (in a battle, the battle starts over when the game goes on).

import * as Phaser from 'phaser';
import { playCue, soundBoard } from '../audio/SoundBoard';
import type { MapView } from '../save/settings';
import { color, getContext } from '../scenes/context';
import { SCREEN } from '../scaling';
import { Button } from './Button';
import { FONT, inCapitals } from './fonts';
import { enamelPanel, grecaBand } from './frieze';
import { fullscreenAvailable, isFullscreen, toggleFullscreen } from './fullscreen';

/** The volumes the Sound button goes round (0 = off). */
const VOLUMES = [1, 0.6, 0.3, 0] as const;
const PANEL = { width: 220, height: 150 } as const;
/** The map's view button adds a row. */
const VIEW_ROW = 24;
/** The test panel's button (balance.json testTools.panel) adds this much. */
const TEST_ROW = 26;
/** The Full screen button adds a row (where the browser can do it). */
const FULL_ROW = 24;
/** The tutorial's row (the guide, and tips on or off) adds a row. */
const GUIDE_ROW = 24;
/** The band of frets under the title. */
const TITLE_BAND = 120;

export interface GameMenuOptions {
  seed: number;
  /** A battle is being fought (Quit says it will start over). */
  inBattle: boolean;
  /** On the map: the view now and the switch between Near and Far. */
  view?: { now: () => MapView | null; toggle: () => void };
  /** Testing only: a button that opens the test panel (TestPanel.ts). */
  test?: { label: string; open: () => void };
  /** On the map: the tutorial's guide, and its tips on or off (tutorial.json). */
  guide?: { label: string; open: () => void; tipsLabel: () => string; toggleTips: () => void };
  /** On the map: the Codex, beside Resume (who is who, the lands and things). */
  codex?: { label: string; open: () => void };
  onOpen?: () => void;
  onQuit: () => void;
}

export class GameMenu {
  private readonly layer: Phaser.GameObjects.Container;
  private readonly soundButton: Button;
  private readonly musicButton: Button;
  private readonly viewButton: Button | null;
  private readonly fullButton: Button | null;
  private readonly tipsButton: Button | null;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly options: GameMenuOptions,
  ) {
    const { palette, text } = getContext(scene).data;
    const words = text.menu;
    const { width, height } = SCREEN;
    const cx = width / 2;
    const fullRow = fullscreenAvailable() ? FULL_ROW : 0;
    const viewRow = options.view ? VIEW_ROW : 0;
    // Rows below the view button move down by the rows above them.
    const guideRow = options.guide ? GUIDE_ROW : 0;
    const extra = viewRow + fullRow + guideRow;
    const testRow = options.test ? TEST_ROW : 0;
    const panelHeight = PANEL.height + extra + testRow;
    const top = height / 2 - panelHeight / 2;
    // The dim layer takes every press, so the map and the board under it don't.
    const dim = scene.add.rectangle(0, 0, width, height, color(palette.underground.black), 0.7).setOrigin(0, 0).setInteractive();
    // The seal style (Piotr 2026-12-23): dark teal enamel in a gilt edge, a band of gold frets under the title.
    const panel = enamelPanel(scene, `ui_menu_panel_${panelHeight}`, PANEL.width, panelHeight).setPosition(cx, height / 2);
    const title = scene.add.text(cx, top + 7, inCapitals(words.title), { fontFamily: FONT.title, fontSize: '12px', color: '#f3d58e' }).setOrigin(0.5, 0);
    const band = grecaBand(scene, cx - TITLE_BAND / 2, top + 23, TITLE_BAND, 3);
    const style = {
      width: 160,
      height: 20,
      fill: color(palette.underground.deepTeal),
      border: color(palette.underground.bioluminescence),
      textColor: '#f6e6bd',
      fontSize: '11px',
      brass: 'primary' as const,
    };
    // Sound and Music share a row: the volume of everything, and the music on its own. So do Resume and the Codex.
    const half = { ...style, width: style.width / 2 - 2 };
    const resume = options.codex
      ? new Button(scene, cx - style.width / 4 - 1, top + 38, words.resume, half, () => this.close())
      : new Button(scene, cx, top + 38, words.resume, style, () => this.close());
    const codexButton = options.codex
      ? new Button(scene, cx + style.width / 4 + 1, top + 38, options.codex.label, half, () => {
          this.close();
          options.codex?.open();
        })
      : null;
    this.soundButton = new Button(scene, cx - style.width / 4 - 1, top + 62, '', half, () => this.nextVolume());
    this.musicButton = new Button(scene, cx + style.width / 4 + 1, top + 62, '', half, () => {
      const board = this.board();
      board.setMusicOn(!board.settings.musicOn);
      this.showVolume();
    });
    this.viewButton = options.view
      ? new Button(scene, cx, top + 86, '', style, () => {
          options.view?.toggle();
          this.showView();
        })
      : null;
    this.fullButton = fullRow ? new Button(scene, cx, top + 86 + viewRow, '', style, () => toggleFullscreen()) : null;
    const guideTop = top + 86 + viewRow + fullRow;
    const guideButton = options.guide
      ? new Button(scene, cx - style.width / 4 - 1, guideTop, options.guide.label, half, () => {
          this.close();
          options.guide?.open();
        })
      : null;
    this.tipsButton = options.guide
      ? new Button(scene, cx + style.width / 4 + 1, guideTop, options.guide.tipsLabel(), half, () => {
          options.guide?.toggleTips();
          this.tipsButton?.setLabel(options.guide?.tipsLabel() ?? '');
        })
      : null;
    const quit = new Button(scene, cx, top + 86 + extra, words.quit, { ...style, brass: 'small', textColor: '#f0b080' }, () => this.options.onQuit());
    const seed = scene.add.text(cx, top + 104 + extra, words.seed.replace('{seed}', String(options.seed)), { fontFamily: FONT.text, fontSize: '9px', color: palette.mist }).setOrigin(0.5, 0);
    const note = scene.add
      .text(cx, top + 118 + extra, options.inBattle ? words.quitBattle : '', { fontFamily: FONT.text, fontSize: '8px', color: '#9a9a8a', align: 'center', wordWrap: { width: PANEL.width - 16 } })
      .setOrigin(0.5, 0);
    const testParts: Phaser.GameObjects.GameObject[] = [];
    if (options.test) {
      const rowTop = top + 104 + extra + (options.inBattle ? 26 : 14);
      testParts.push(
        new Button(scene, cx, rowTop + 10, options.test.label, { ...style, brass: 'small', textColor: '#d8c4f4' }, () => {
          this.close();
          options.test?.open();
        }),
      );
    }
    const parts = [dim, panel, title, band, resume, ...(codexButton ? [codexButton] : []), this.soundButton, this.musicButton, ...(this.viewButton ? [this.viewButton] : []), ...(this.fullButton ? [this.fullButton] : []), ...(guideButton ? [guideButton] : []), ...(this.tipsButton ? [this.tipsButton] : []), quit, seed, note, ...testParts];
    this.layer = scene.add.container(0, 0, parts).setDepth(depth).setVisible(false);
    if (this.fullButton) {
      const onChange = (): void => this.showFull();
      document.addEventListener('fullscreenchange', onChange);
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => document.removeEventListener('fullscreenchange', onChange));
    }
    this.showVolume();
  }

  get visible(): boolean {
    return this.layer.visible;
  }

  open(): void {
    if (this.visible) return;
    this.showVolume();
    this.showView();
    this.showFull();
    if (this.options.guide) this.tipsButton?.setLabel(this.options.guide.tipsLabel());
    this.layer.setVisible(true);
    playCue(this.scene, 'ui', 'menuOpen');
    this.options.onOpen?.();
  }

  close(): void {
    if (this.visible) playCue(this.scene, 'ui', 'menuClose');
    this.layer.setVisible(false);
  }

  toggle(): void {
    if (this.visible) this.close();
    else this.open();
  }

  private board() {
    return soundBoard(this.scene, getContext(this.scene).data.sounds);
  }

  /** The Sound button goes round 100%, 60%, 30% and off. */
  private nextVolume(): void {
    const board = this.board();
    const now = board.settings.muted ? 0 : board.settings.volume;
    const at = VOLUMES.findIndex((v) => Math.abs(v - now) < 0.01);
    const next = VOLUMES[(at + 1) % VOLUMES.length] ?? VOLUMES[0];
    if (next === 0) board.setMuted(true);
    else {
      board.setVolume(next);
      board.setMuted(false);
    }
    this.showVolume();
  }

  /** The view button shows the view now, as the Sound button shows the volume now. */
  private showView(): void {
    if (!this.viewButton || !this.options.view) return;
    const { menu } = getContext(this.scene).data.text;
    this.viewButton.setLabel(this.options.view.now() === 'far' ? menu.viewFar : menu.viewNear);
  }

  /** The Full screen button says what it will do; the browser leaves full screen on Esc too, so it is read on change. */
  private showFull(): void {
    const { menu } = getContext(this.scene).data.text;
    this.fullButton?.setLabel(isFullscreen() ? menu.windowed : menu.fullScreen);
  }

  private showVolume(): void {
    const { menu } = getContext(this.scene).data.text;
    const { settings } = this.board();
    this.soundButton.setLabel(settings.muted || settings.volume === 0 ? menu.soundOff : menu.sound.replace('{n}', String(Math.round(settings.volume * 100))));
    this.musicButton.setLabel(settings.musicOn ? menu.musicOn : menu.musicOff);
  }
}
