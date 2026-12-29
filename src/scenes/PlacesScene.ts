// The Book of Places, opened from the Book of Lineages: the event pictures and the codex pages the player's hydras
// have found, kept across lineages (src/ui/placesStore.ts). What is not found yet is a dark leaf. A leaf found opens
// large; a tap or Esc puts it back. Data: src/data/eventScenes.json (codex), events.json (titles and words).

import * as Phaser from 'phaser';
import { color, getContext } from './context';
import { SceneKey } from './sceneKeys';
import { fitScreenCamera } from './view';
import { hasPicture } from './mapScenery';
import { SCREEN } from '../scaling';
import { exposeButtons, markReady } from '../testHooks';
import { Button } from '../ui/Button';
import { FONT } from '../ui/fonts';
import { onKeyDown } from '../ui/keys';
import { metEvents } from '../ui/placesStore';

type Tab = 'places' | 'codex';
interface Leaf { key: string; title: string; caption: string; found: boolean }

/** How the leaves sit on a page, per tab. */
const GRID = {
  places: { columns: 3, rows: 3, width: 180, height: 60, gapX: 14, gapY: 12, top: 52 },
  codex: { columns: 5, rows: 2, width: 90, height: 120, gapX: 18, gapY: 20, top: 56 },
} as const;
const BUTTONS_Y = 334;

export class PlacesScene extends Phaser.Scene {
  private tab: Tab = 'places';
  private page = 0;
  private leaves: Leaf[] = [];
  private drawn: Phaser.GameObjects.GameObject[] = [];
  private open: Phaser.GameObjects.Container | null = null;
  private pageNumber!: Phaser.GameObjects.Text;
  private previous!: Button;
  private next!: Button;
  private tabs!: Record<Tab, Button>;

  constructor() {
    super(SceneKey.Places);
  }

  /** Codex pages are large and wait in the catalogue until the book opens (BootScene skips them). */
  preload(): void {
    const { manifest, eventScenes } = getContext(this).data;
    for (const key of Object.keys(eventScenes.codex)) {
      const file = manifest.images[key]?.file;
      if (file && !this.textures.exists(key)) this.load.image(key, file);
    }
  }

  create(): void {
    const { palette, eventScenes } = getContext(this).data;
    const words = eventScenes.texts;
    const { width } = SCREEN;
    fitScreenCamera(this);
    this.cameras.main.setBackgroundColor(color(palette.underground.black));
    this.add.image(0, 0, 'title_background').setOrigin(0, 0).setAlpha(0.12);
    this.add.text(width / 2, 12, words.title, { fontFamily: FONT.title, fontSize: '16px', color: palette.order.gold }).setOrigin(0.5, 0);
    this.pageNumber = this.add.text(width - 16, 18, '', { fontFamily: FONT.text, fontSize: '9px', color: palette.mist }).setOrigin(1, 0);
    this.page = 0;
    this.open = null;
    this.drawn = [];

    const look = { width: 44, height: 24, fill: 0x101618, border: 0x5a6a6a, textColor: '#e8e0d0', fontSize: '14px' };
    const tabLook = { ...look, width: 84, height: 18, fontSize: '10px' };
    this.tabs = {
      places: new Button(this, 60, 22, words.places, tabLook, () => this.show('places')),
      codex: new Button(this, 150, 22, words.codex, tabLook, () => this.show('codex')),
    };
    this.previous = new Button(this, 40, BUTTONS_Y, '‹', look, () => this.turn(-1));
    this.next = new Button(this, width - 40, BUTTONS_Y, '›', look, () => this.turn(1));
    const back = (): void => {
      if (this.open) return this.close();
      this.scene.start(SceneKey.Book);
    };
    new Button(this, width / 2, BUTTONS_Y, words.back, { ...look, width: 120, fill: color(palette.underground.deepTeal), border: color(palette.underground.bioluminescence), fontSize: '11px' }, back);
    onKeyDown(this, (event) => {
      if (event.key === 'ArrowLeft') this.turn(-1);
      if (event.key === 'ArrowRight') this.turn(1);
      if (event.key === 'Escape' || event.key === 'Backspace') back();
    });
    exposeButtons(() => ({ places: { x: 60, y: 22 }, codex: { x: 150, y: 22 }, previous: { x: 40, y: BUTTONS_Y }, next: { x: width - 40, y: BUTTONS_Y }, back: { x: width / 2, y: BUTTONS_Y } }));
    const asked = new URLSearchParams(window.location.search).get('book');
    this.show(asked === 'codex' ? 'codex' : 'places');
    markReady(SceneKey.Places);
  }

  /** Every leaf of a tab, found or not, in the order of the data files. */
  private leavesOf(tab: Tab): Leaf[] {
    const data = getContext(this).data;
    const met = metEvents();
    const everything = new URLSearchParams(window.location.search).get('book') !== null && new URLSearchParams(window.location.search).get('all') === '1';
    if (tab === 'codex') {
      return Object.entries(data.eventScenes.codex)
        .filter(([key]) => hasPicture(this, data, key))
        .map(([key, page]) => ({ key, title: page.title, caption: page.caption, found: everything || met.has(page.event) }));
    }
    return data.events.events
      .filter((event) => hasPicture(this, data, 'event_' + event.id))
      .map((event) => ({ key: 'event_' + event.id, title: event.title, caption: event.text, found: everything || met.has(event.id) }));
  }

  private show(tab: Tab): void {
    this.tab = tab;
    this.page = 0;
    this.leaves = this.leavesOf(tab);
    this.tabs.places.setAlpha(tab === 'places' ? 1 : 0.55);
    this.tabs.codex.setAlpha(tab === 'codex' ? 1 : 0.55);
    this.draw();
  }

  private turn(by: number): void {
    if (this.open) return;
    const pages = this.pages();
    const page = Math.max(0, Math.min(pages - 1, this.page + by));
    if (page === this.page) return;
    this.page = page;
    this.draw();
  }

  private pages(): number {
    const grid = GRID[this.tab];
    return Math.max(1, Math.ceil(this.leaves.length / (grid.columns * grid.rows)));
  }

  private draw(): void {
    for (const thing of this.drawn) thing.destroy();
    this.drawn = [];
    const { palette, eventScenes } = getContext(this).data;
    const grid = GRID[this.tab];
    const perPage = grid.columns * grid.rows;
    const rowWidth = grid.columns * grid.width + (grid.columns - 1) * grid.gapX;
    const left = (SCREEN.width - rowWidth) / 2;
    const found = this.leaves.filter((leaf) => leaf.found).length;
    this.pageNumber.setText(`${found} / ${this.leaves.length}` + (this.pages() > 1 ? `   ${this.page + 1} / ${this.pages()}` : ''));
    this.leaves.slice(this.page * perPage, (this.page + 1) * perPage).forEach((leaf, i) => {
      const x = left + (i % grid.columns) * (grid.width + grid.gapX);
      const y = grid.top + Math.floor(i / grid.columns) * (grid.height + grid.gapY + (this.tab === 'places' ? 10 : 12));
      const frame = this.add.rectangle(x, y, grid.width, grid.height, 0x0a1012).setOrigin(0).setStrokeStyle(1, leaf.found ? 0x917040 : 0x2c3434);
      this.drawn.push(frame);
      if (leaf.found) {
        const picture = this.add.image(x + grid.width / 2, y + grid.height / 2, leaf.key);
        const scale = Math.min(grid.width / picture.width, grid.height / picture.height);
        picture.setScale(scale);
        frame.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.reveal(leaf));
        this.drawn.push(picture);
      } else {
        this.drawn.push(this.add.text(x + grid.width / 2, y + grid.height / 2, '?', { fontFamily: FONT.title, fontSize: '18px', color: '#3c4848' }).setOrigin(0.5));
      }
      const label = this.add.text(x + grid.width / 2, y + grid.height + 2, leaf.found ? leaf.title : eventScenes.texts.unknown, {
        fontFamily: FONT.text, fontSize: '8px', color: leaf.found ? palette.mist : '#4c5856', align: 'center', wordWrap: { width: grid.width },
      }).setOrigin(0.5, 0);
      this.drawn.push(label);
    });
    this.previous.setEnabled(this.page > 0).setVisible(this.pages() > 1);
    this.next.setEnabled(this.page < this.pages() - 1).setVisible(this.pages() > 1);
  }

  /** A found leaf, large, with its words. */
  private reveal(leaf: Leaf): void {
    if (this.open) return;
    const { palette } = getContext(this).data;
    const { width, height } = SCREEN;
    const layer = this.add.container(0, 0).setDepth(50);
    const shade = this.add.rectangle(0, 0, width, height, 0x02080a, 0.94).setOrigin(0).setInteractive();
    shade.on('pointerdown', () => this.close());
    layer.add(shade);
    const picture = this.add.image(0, 0, leaf.key);
    const wordStyle = { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '11px', color: '#e8e0d0' };
    if (this.tab === 'places') {
      picture.setScale(600 / picture.width).setPosition(width / 2, 24 + (picture.height * picture.scale) / 2);
      const below = 30 + picture.height * picture.scale;
      layer.add([
        picture,
        this.add.text(width / 2, below + 6, leaf.title, { fontFamily: FONT.title, fontSize: '16px', color: palette.order.gold }).setOrigin(0.5, 0),
        this.add.text(width / 2, below + 30, leaf.caption, { ...wordStyle, align: 'center', wordWrap: { width: 520 } }).setOrigin(0.5, 0),
      ]);
    } else {
      picture.setScale(300 / picture.height).setPosition(40 + (picture.width * picture.scale) / 2, 18 + 150);
      const textX = 70 + picture.width * picture.scale;
      layer.add([
        picture,
        this.add.text(textX, 70, leaf.title, { fontFamily: FONT.title, fontSize: '16px', color: palette.order.gold, wordWrap: { width: width - textX - 30 } }),
        this.add.text(textX, 110, leaf.caption, { ...wordStyle, wordWrap: { width: width - textX - 30 } }),
      ]);
    }
    this.open = layer;
  }

  private close(): void {
    this.open?.destroy();
    this.open = null;
  }
}
