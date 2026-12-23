// The title screen: Continue the living lineage (or Begin the first one), start a New Lineage (after asking), and
// open the Book of Lineages (GAME_DESIGN.md §12).

import * as Phaser from 'phaser';
import { color, getContext } from './context';
import { lineages } from './LineageKeeper';
import { SceneKey } from './sceneKeys';
import { fitScreenCamera } from './view';
import { SCREEN } from '../scaling';
import { exposeButtons, markReady } from '../testHooks';
import { Button } from '../ui/Button';
import { titleArt, titleButton } from './titleArt';
import { FONT } from '../ui/fonts';
import { enamelPanel } from '../ui/frieze';
import { fullscreenAvailable, toggleFullscreen } from '../ui/fullscreen';
import { onKeyDown } from '../ui/keys';
import { SEAL_ICONS, SealButton } from '../ui/seal';
import { fillText } from '../ui/mutationText';
import { setAmbience } from '../audio/SoundBoard';

/** The full screen seal at the top right of the title. */
const FULL_SEAL = { radius: 11, margin: 16 } as const;

export class TitleScene extends Phaser.Scene {
  private confirm: Phaser.GameObjects.Container | null = null;
  private buttons: Record<string, { x: number; y: number }> = {};

  constructor() {
    super(SceneKey.Title);
  }

  create(): void {
    const { data } = getContext(this);
    const { palette, text } = data;
    const words = text.lineages;
    setAmbience(this, 'title');
    const { width } = SCREEN;
    const keeper = lineages(this);
    fitScreenCamera(this);
    this.confirm = null;
    this.buttons = {};

    titleArt(this, text.title.gameTitle, text.title.subtitle);

    const lineage = keeper.lineage();
    if (lineage) {
      const line = keeper.heiressWaits()
        ? fillText(words.awaiting, { lineage: lineage.name })
        : fillText(words.living, { name: lineage.hydraName, lineage: lineage.name, generation: lineage.generation });
      this.add
        .text(width / 2, 288, line, {
          fontFamily: FONT.story, fontSize: '12px', color: '#fff2d6', stroke: '#081113', strokeThickness: 2,
          shadow: { color: '#020908', blur: 6, fill: true, stroke: true },
        })
        .setOrigin(0.5);
    }

    const middle = width / 2;
    const book = keeper.profile.lineages.length > 0;
    const primary = lineage ? () => this.continueGame() : () => this.begin();
    if (lineage) {
      this.buttons.continue = titleButton(this, middle, words.continueButton, true, primary);
      this.buttons.newLineage = titleButton(this, middle - 172, words.newLineageButton, false, () => this.askNewLineage());
    } else {
      this.buttons.begin = titleButton(this, book ? middle - 86 : middle, words.beginButton, true, primary);
    }
    if (book) this.buttons.book = titleButton(this, middle + (lineage ? 172 : 86), words.bookButton, false, () => this.scene.start(SceneKey.Book));

    onKeyDown(this, (event) => {
      if (this.confirm) {
        if (event.key === 'Escape') this.closeConfirm();
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') primary();
      if (event.key === 'f' || event.key === 'F') toggleFullscreen();
    });

    // Full screen (also key F): the browser's bars keep the game from filling a laptop's screen.
    if (fullscreenAvailable()) {
      new SealButton(this, width - FULL_SEAL.margin, FULL_SEAL.margin, FULL_SEAL.radius, { key: 'ui_seal_fullscreen', draw: SEAL_ICONS.fullscreen }, () => toggleFullscreen());
    }

    this.cameras.main.setBackgroundColor(color(palette.underground.black));
    exposeButtons(() => ({ ...this.buttons }));
    markReady(SceneKey.Title);
  }

  private begin(): void {
    lineages(this).newLineage();
    this.scene.start(SceneKey.Map);
  }

  private continueGame(): void {
    const where = lineages(this).continueGame();
    this.scene.start(where === 'generation' ? SceneKey.Generation : SceneKey.Map);
  }

  /** New Lineage ends the living one: asked first, because her mutations are lost. */
  private askNewLineage(): void {
    const keeper = lineages(this);
    const lineage = keeper.lineage();
    if (!lineage) return this.begin();
    const { palette, text } = getContext(this).data;
    const words = text.lineages;
    const { width, height } = SCREEN;
    const panel = this.add.container(width / 2, height / 2).setDepth(100);
    // Full-screen dimmer: also stops taps from reaching the buttons below.
    const dim = this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setInteractive();
    const box = enamelPanel(this, 'title_confirm_tablet', 380, 140);
    const title = this.add.text(0, -48, fillText(words.confirmTitle, { lineage: lineage.name }), { fontFamily: FONT.title, fontSize: '14px', color: palette.order.fire }).setOrigin(0.5);
    const name = keeper.heiressWaits() ? lineage.chronicle[lineage.chronicle.length - 1]?.name ?? lineage.hydraName : lineage.hydraName;
    const body = this.add
      .text(0, -10, fillText(words.confirmBody, { name }), { fontFamily: FONT.story, fontSize: '11px', color: '#e8e0d0', align: 'center', wordWrap: { width: 340 } })
      .setOrigin(0.5);
    const look = { width: 130, height: 24, textColor: '#f6e6bd', fontSize: '11px' };
    const yes = new Button(this, -74, 44, words.confirmYes, { ...look, fill: 0x3a1010, border: color(palette.order.bannerRed), brass: 'small', textColor: '#f0b080' }, () => {
      keeper.newLineage();
      this.scene.start(SceneKey.Map);
    });
    const no = new Button(this, 74, 44, words.confirmNo, { ...look, fill: color(palette.underground.deepTeal), border: color(palette.underground.bioluminescence), brass: 'primary' }, () => this.closeConfirm());
    panel.add([dim, box, title, body, yes, no]);
    this.confirm = panel;
    this.buttons.confirmYes = { x: width / 2 - 74, y: height / 2 + 44 };
    this.buttons.confirmNo = { x: width / 2 + 74, y: height / 2 + 44 };
  }

  private closeConfirm(): void {
    this.confirm?.destroy();
    this.confirm = null;
    delete this.buttons.confirmYes;
    delete this.buttons.confirmNo;
  }
}
