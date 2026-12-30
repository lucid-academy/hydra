// The Codex (working name; it grew out of the Book of Places): who is who in the world, the lands and things on the
// map, the event pictures and the codex pages the player's hydras have found, all kept across lineages
// (src/ui/loreStore.ts, placesStore.ts). What is not known yet is a dark leaf. A leaf found opens large; a tap or Esc
// puts it back. Opened from the Book of Lineages, or during a run from the menu or with K, over the paused map.
// Its last tab is the journal of quests, "Unfinished Business" (quests.json; key J in a run): the chains begun, what
// is still to do and where, and what sits on Old Mother Toad's shelf.
// Data: src/data/codex.json (entries), eventScenes.json (pages), events.json (pictures, titles and words).

import * as Phaser from 'phaser';
import { color, getContext } from './context';
import { lineages } from './LineageKeeper';
import { SceneKey } from './sceneKeys';
import { fitScreenCamera } from './view';
import { hasPicture } from './mapScenery';
import { SCREEN } from '../scaling';
import { exposeButtons, markReady } from '../testHooks';
import { Button } from '../ui/Button';
import { codexBook, pictureRef } from '../ui/codexEntries';
import { FONT } from '../ui/fonts';
import { onKeyDown } from '../ui/keys';
import { loreFacts } from '../ui/loreStore';
import { metEvents } from '../ui/placesStore';
import { knownLines, knownName, type CodexEntry, type LoreFacts } from '../sim/codex';
import { followQuest, questJournal, shelfItems } from '../sim/turn';
import type { QuestEntry, RunState } from '../sim/turn';

export type CodexTabId = 'who' | 'lands' | 'things' | 'scenes' | 'pages' | 'quests';
const TABS: readonly CodexTabId[] = ['who', 'lands', 'things', 'scenes', 'pages', 'quests'];
/** The journal's list: rows per page, where the first starts, how tall each is. */
const JOURNAL = { rows: 6, top: 54, height: 40, left: 56, width: 528 } as const;
interface Leaf { key: string | null; title: string; caption: string; found: boolean; entry?: CodexEntry; seal?: string | null }

/** How the leaves sit on a page, per kind of tab. */
const GRID = {
  entries: { columns: 6, rows: 2, width: 78, height: 78, gapX: 14, gapY: 30, top: 54 },
  scenes: { columns: 3, rows: 3, width: 180, height: 60, gapX: 14, gapY: 12, top: 52 },
  pages: { columns: 5, rows: 2, width: 90, height: 120, gapX: 18, gapY: 20, top: 56 },
} as const;
const BUTTONS_Y = 334;
const TAB_Y = 40;

/** What the scene is started with: where it was opened from, and which tab (and entry) to show first. */
export interface CodexStart {
  from?: 'book' | 'run';
  tab?: CodexTabId;
  entry?: string;
  /** During a run: the living hydra's, for the journal (her flags, her maps, the chain she follows). */
  run?: RunState;
}

export class PlacesScene extends Phaser.Scene {
  private tab: CodexTabId = 'who';
  private page = 0;
  private leaves: Leaf[] = [];
  private drawn: Phaser.GameObjects.GameObject[] = [];
  private open: Phaser.GameObjects.Container | null = null;
  private pageNumber!: Phaser.GameObjects.Text;
  private previous!: Button;
  private next!: Button;
  private tabs!: Record<CodexTabId, Button>;
  private start: CodexStart = {};
  private facts!: LoreFacts;
  private journal: QuestEntry[] = [];

  constructor() {
    super(SceneKey.Places);
  }

  init(start: CodexStart | undefined): void {
    this.start = start ?? {};
  }

  /** Codex pages are large and wait in the catalogue until the book opens (BootScene skips them). */
  preload(): void {
    const { manifest, eventScenes } = getContext(this).data;
    for (const key of Object.keys(eventScenes.codex)) {
      const file = manifest.images[key]?.file;
      if (file && !this.textures.exists(key)) this.load.image(key, file);
    }
    // The factions' seals (codex.json "seal") are codex_ pictures too, so BootScene skips them.
    for (const entry of Object.values(getContext(this).data.codex.entries)) {
      const file = entry.seal ? manifest.images[entry.seal]?.file : null;
      if (entry.seal && file && !this.textures.exists(entry.seal)) this.load.image(entry.seal, file);
    }
  }

  create(): void {
    const { palette, codex } = getContext(this).data;
    const words = codex.texts;
    const { width } = SCREEN;
    fitScreenCamera(this);
    // Over the map during a run: the book is drawn on top of it and takes every press.
    this.scene.bringToTop();
    this.cameras.main.setBackgroundColor(color(palette.underground.black));
    this.add.image(0, 0, 'title_background').setOrigin(0, 0).setAlpha(0.12);
    this.add.text(width / 2, 8, words.title, { fontFamily: FONT.title, fontSize: '16px', color: palette.order.gold }).setOrigin(0.5, 0);
    this.pageNumber = this.add.text(width - 16, 12, '', { fontFamily: FONT.text, fontSize: '9px', color: palette.mist }).setOrigin(1, 0);
    this.page = 0;
    this.open = null;
    this.drawn = [];
    const lookAll = new URLSearchParams(window.location.search);
    this.facts = lookAll.get('book') !== null && lookAll.get('all') === '1' ? this.allKnown() : this.knownFacts();

    const look = { width: 44, height: 24, fill: 0x101618, border: 0x5a6a6a, textColor: '#e8e0d0', fontSize: '14px' };
    const tabLook = { ...look, width: 96, height: 18, fontSize: '9px' };
    const tabX = (i: number): number => width / 2 + (i - (TABS.length - 1) / 2) * 101;
    const tabName = (tab: CodexTabId): string => (tab === 'quests' ? getContext(this).data.quests.texts.tab : words.tabs[tab]);
    this.tabs = Object.fromEntries(TABS.map((tab, i) => [tab, new Button(this, tabX(i), TAB_Y, tabName(tab), tabLook, () => this.show(tab))])) as Record<CodexTabId, Button>;
    this.previous = new Button(this, 40, BUTTONS_Y, '‹', look, () => this.turn(-1));
    this.next = new Button(this, width - 40, BUTTONS_Y, '›', look, () => this.turn(1));
    new Button(this, width / 2, BUTTONS_Y, words.back, { ...look, width: 120, fill: color(palette.underground.deepTeal), border: color(palette.underground.bioluminescence), fontSize: '11px' }, () => this.back());
    onKeyDown(this, (event) => {
      if (event.key === 'ArrowLeft') this.turn(-1);
      if (event.key === 'ArrowRight') this.turn(1);
      if (event.key === 'Escape' || event.key === 'Backspace' || (['k', 'j'].includes(event.key.toLowerCase()) && this.start.from === 'run')) this.back();
    });
    exposeButtons(() => ({
      ...Object.fromEntries(TABS.map((tab, i) => [tab, { x: tabX(i), y: TAB_Y }])),
      previous: { x: 40, y: BUTTONS_Y },
      next: { x: width - 40, y: BUTTONS_Y },
      back: { x: width / 2, y: BUTTONS_Y },
    }));
    const params = new URLSearchParams(window.location.search);
    const asked = (params.get('book') === 'codex' ? 'pages' : params.get('book')) as CodexTabId | null;
    this.show(this.start.tab ?? (asked && TABS.includes(asked) ? asked : 'who'));
    if (this.start.entry) {
      const leaf = this.leaves.find((l) => l.entry?.id === this.start.entry);
      if (leaf?.found) this.reveal(leaf);
      const quest = this.tab === 'quests' ? this.journal.find((e) => e.id === this.start.entry) : undefined;
      if (quest) this.revealQuest(quest);
    }
    markReady(SceneKey.Places);
  }

  /** What the account knows; in a run, with the flags of the running life. */
  private knownFacts(): LoreFacts {
    const profile = lineages(this).profile;
    return loreFacts(profile.knowledge.flags);
  }

  private back(): void {
    if (this.open) return this.close();
    if (this.start.from === 'run') {
      this.scene.stop();
      this.scene.resume(SceneKey.Map);
      this.scene.resume(SceneKey.Hud);
      return;
    }
    this.scene.start(SceneKey.Book);
  }

  /** Every leaf of a tab, found or not, in the order of the data files. */
  private leavesOf(tab: CodexTabId): Leaf[] {
    const data = getContext(this).data;
    const met = metEvents();
    const params = new URLSearchParams(window.location.search);
    const everything = params.get('book') !== null && params.get('all') === '1';
    if (tab === 'pages') {
      return Object.entries(data.eventScenes.codex)
        .filter(([key]) => hasPicture(this, data, key))
        .map(([key, page]) => ({ key, title: page.title, caption: page.caption, found: everything || met.has(page.event) }));
    }
    if (tab === 'scenes') {
      return data.events.events
        .filter((event) => hasPicture(this, data, 'event_' + event.id))
        .map((event) => ({ key: 'event_' + event.id, title: event.title, caption: event.text, found: everything || met.has(event.id) }));
    }
    const facts = this.facts;
    return codexBook(data)
      .entries.filter((entry) => entry.tab === tab)
      .map((entry) => {
        const lines = knownLines(entry, facts);
        const seal = entry.seal && this.textures.exists(entry.seal) ? entry.seal : null;
        const key = entry.picture && this.textures.exists(pictureRef(entry.picture)[0]) ? entry.picture : seal;
        return { key, seal: key === seal ? null : seal, title: knownName(entry, facts), caption: lines.map((l) => l.text).join('\n\n'), found: lines.length > 0, entry };
      });
  }

  /** ?book=who&all=1: everything known, to look the book through. */
  private allKnown(): LoreFacts {
    const book = codexBook(getContext(this).data);
    return { inspected: new Map(book.entries.map((e) => [e.id, 99])), events: book.events, flags: book.flags };
  }

  private grid(): (typeof GRID)[keyof typeof GRID] {
    return this.tab === 'scenes' ? GRID.scenes : this.tab === 'pages' ? GRID.pages : GRID.entries;
  }

  private show(tab: CodexTabId): void {
    this.tab = tab;
    this.page = 0;
    this.leaves = tab === 'quests' ? [] : this.leavesOf(tab);
    if (tab === 'quests') this.journal = this.journalNow();
    for (const t of TABS) this.tabs[t].setAlpha(t === tab ? 1 : 0.55);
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
    if (this.tab === 'quests') return Math.max(1, Math.ceil(this.journal.length / JOURNAL.rows));
    const grid = this.grid();
    return Math.max(1, Math.ceil(this.leaves.length / (grid.columns * grid.rows)));
  }

  private draw(): void {
    for (const thing of this.drawn) thing.destroy();
    this.drawn = [];
    if (this.tab === 'quests') return this.drawJournal();
    const { palette, codex } = getContext(this).data;
    const grid = this.grid();
    const perPage = grid.columns * grid.rows;
    const rowWidth = grid.columns * grid.width + (grid.columns - 1) * grid.gapX;
    const left = (SCREEN.width - rowWidth) / 2;
    const found = this.leaves.filter((leaf) => leaf.found).length;
    this.pageNumber.setText(`${found} / ${this.leaves.length}` + (this.pages() > 1 ? `   ${this.page + 1} / ${this.pages()}` : ''));
    this.leaves.slice(this.page * perPage, (this.page + 1) * perPage).forEach((leaf, i) => {
      const x = left + (i % grid.columns) * (grid.width + grid.gapX);
      const y = grid.top + Math.floor(i / grid.columns) * (grid.height + grid.gapY + (this.tab === 'scenes' ? 10 : 12));
      const frame = this.add.rectangle(x, y, grid.width, grid.height, 0x0a1012).setOrigin(0).setStrokeStyle(1, leaf.found ? 0x917040 : 0x2c3434);
      this.drawn.push(frame);
      if (leaf.found) {
        if (leaf.key) this.drawn.push(this.fitPicture(leaf.key, x + grid.width / 2, y + grid.height / 2, grid.width - 4, grid.height - 4));
        if (leaf.key && leaf.seal) this.drawn.push(this.fitPicture(leaf.seal, x + 11, y + 11, 20, 20));
        if (!leaf.key) this.drawn.push(this.add.text(x + grid.width / 2, y + grid.height / 2, '§', { fontFamily: FONT.title, fontSize: '24px', color: '#917040' }).setOrigin(0.5));
        frame.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.reveal(leaf));
      } else {
        this.drawn.push(this.add.text(x + grid.width / 2, y + grid.height / 2, '?', { fontFamily: FONT.title, fontSize: '18px', color: '#3c4848' }).setOrigin(0.5));
      }
      const label = this.add.text(x + grid.width / 2, y + grid.height + 2, leaf.found ? leaf.title : codex.texts.unknown, {
        fontFamily: FONT.text, fontSize: '8px', color: leaf.found ? palette.mist : '#4c5856', align: 'center', wordWrap: { width: grid.width + grid.gapX - 2 },
      }).setOrigin(0.5, 0);
      this.drawn.push(label);
    });
    this.previous.setEnabled(this.page > 0).setVisible(this.pages() > 1);
    this.next.setEnabled(this.page < this.pages() - 1).setVisible(this.pages() > 1);
  }

  /** The chains begun, as the living hydra knows them (in a run), or as her lineage and the world do (from the Book). */
  private journalNow(): QuestEntry[] {
    const keeper = lineages(this);
    const run = this.start.run ?? null;
    return questJournal(keeper.runRules, this.journalFlags(), run);
  }

  private journalFlags(): readonly string[] {
    const keeper = lineages(this);
    if (this.start.run) return this.start.run.story.flags;
    const lineage = keeper.lineage();
    return [...keeper.profile.knowledge.flags, ...(lineage?.flags ?? [])];
  }

  /** The journal: one row a chain (under way first), what to do next, and Old Mother Toad's shelf below. */
  private drawJournal(): void {
    const { palette, quests } = getContext(this).data;
    const words = quests.texts;
    const total = quests.chains.length;
    this.pageNumber.setText(`${this.journal.length} / ${total}` + (this.pages() > 1 ? `   ${this.page + 1} / ${this.pages()}` : ''));
    if (this.journal.length === 0) {
      this.drawn.push(this.add.text(SCREEN.width / 2, 150, words.none, { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '12px', color: palette.mist }).setOrigin(0.5));
    }
    this.journal.slice(this.page * JOURNAL.rows, (this.page + 1) * JOURNAL.rows).forEach((entry, i) => {
      const y = JOURNAL.top + i * (JOURNAL.height + 4);
      const active = entry.state === 'active';
      const frame = this.add
        .rectangle(JOURNAL.left, y, JOURNAL.width, JOURNAL.height, 0x0a1012)
        .setOrigin(0)
        .setStrokeStyle(1, entry.followed ? 0xe0c890 : active ? 0x917040 : 0x2c3434)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.revealQuest(entry));
      this.drawn.push(frame);
      const picture = entry.picture && this.textures.exists(pictureRef(entry.picture)[0]) ? entry.picture : null;
      if (picture) this.drawn.push(this.fitPicture(picture, JOURNAL.left + 20, y + JOURNAL.height / 2, 30, JOURNAL.height - 6).setAlpha(active ? 1 : 0.55));
      else this.drawn.push(this.add.text(JOURNAL.left + 20, y + JOURNAL.height / 2, '§', { fontFamily: FONT.title, fontSize: '20px', color: '#917040' }).setOrigin(0.5));
      const textX = JOURNAL.left + 42;
      this.drawn.push(
        this.add.text(textX, y + 4, entry.title, { fontFamily: FONT.title, fontSize: '12px', color: active ? palette.order.gold : '#8a8070' }),
        this.add.text(JOURNAL.left + JOURNAL.width - 6, y + 5, active ? (entry.followed ? words.following : '') : words.ended, { fontFamily: FONT.text, fontSize: '8px', color: active ? '#e0c890' : '#5c6866' }).setOrigin(1, 0),
      );
      const todo = entry.lines.find((l) => l.kind === 'todo');
      const ending = entry.lines.find((l) => l.kind === 'ending');
      const line = todo ? todo.text + (todo.where ? `  ${todo.where}` : '') : (ending?.text ?? '');
      this.drawn.push(
        this.add.text(textX, y + 20, line, { fontFamily: FONT.text, fontSize: '8px', color: todo ? '#e8e0d0' : '#7c8886', wordWrap: { width: JOURNAL.width - 50 }, maxLines: 2 }),
      );
    });
    // Things found for a quest wait on Old Mother Toad's shelf: nothing to carry home, nothing lost with a life.
    const shelf = shelfItems(this.journalFlags(), lineages(this).runRules.quests);
    this.drawn.push(
      this.add
        .text(SCREEN.width / 2, BUTTONS_Y - 26, `${words.shelf}: ${shelf.length > 0 ? shelf.join(' · ') : words.shelfEmpty}`, {
          fontFamily: FONT.text,
          fontSize: '8px',
          color: '#e0c890',
          align: 'center',
          wordWrap: { width: 520 },
        })
        .setOrigin(0.5, 0.5),
    );
    this.previous.setEnabled(this.page > 0).setVisible(this.pages() > 1);
    this.next.setEnabled(this.page < this.pages() - 1).setVisible(this.pages() > 1);
  }

  /** A chain's page: who asked, what was done, what is still to do and where, how it ended; follow it on the map. */
  private revealQuest(entry: QuestEntry): void {
    if (this.open) return;
    const { palette, quests } = getContext(this).data;
    const words = quests.texts;
    const { width, height } = SCREEN;
    const layer = this.add.container(0, 0).setDepth(50);
    const shade = this.add.rectangle(0, 0, width, height, 0x02080a, 0.94).setOrigin(0).setInteractive();
    shade.on('pointerdown', () => this.close());
    layer.add(shade);
    const picture = entry.picture && this.textures.exists(pictureRef(entry.picture)[0]) ? entry.picture : null;
    if (picture) layer.add(this.fitPicture(picture, 110, 150, 120, 160));
    const textX = picture ? 200 : 80;
    const textWidth = width - textX - 40;
    const title = this.add.text(textX, 30, entry.title, { fontFamily: FONT.title, fontSize: '16px', color: palette.order.gold, wordWrap: { width: textWidth } });
    const giver = this.add.text(textX, title.y + title.height + 2, words.giver.replace('{giver}', entry.giver), { fontFamily: FONT.text, fontSize: '9px', color: '#917040' });
    layer.add([title, giver]);
    let y = giver.y + giver.height + 10;
    for (const line of entry.lines) {
      const look =
        line.kind === 'todo'
          ? { fontFamily: FONT.text, fontSize: '10px', color: '#f3e6c4' }
          : line.kind === 'ending'
            ? { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '11px', color: '#e8e0d0' }
            : { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '10px', color: '#9aa6a2' };
      const text = this.add.text(textX, y, (line.kind === 'todo' ? '◆ ' : '') + line.text, { ...look, wordWrap: { width: textWidth }, lineSpacing: 1 });
      layer.add(text);
      y += text.height + 2;
      if (line.where) {
        const where = this.add.text(textX + 10, y, line.where, { fontFamily: FONT.text, fontSize: '8px', color: '#7fc8b8', wordWrap: { width: textWidth - 10 } });
        layer.add(where);
        y += where.height + 2;
      }
      y += 4;
    }
    // In a run: the chain the line on the map follows (the one that moved last, until she picks another).
    const run = this.start.run;
    if (run && entry.state === 'active') {
      const look = { width: 150, height: 20, fill: 0x101618, border: 0x917040, textColor: '#e8e0d0', fontSize: '10px' };
      const follow = new Button(this, textX + 75, Math.min(y + 16, BUTTONS_Y - 30), entry.followed ? words.following : words.follow, look, () => {
        followQuest(run, entry.id);
        this.close();
        this.journal = this.journalNow();
        this.draw();
      }).setEnabled(!entry.followed);
      layer.add(follow);
    }
    this.open = layer;
  }

  /** A picture (or one frame of a sheet) scaled to fit a box, centred on x, y. */
  private fitPicture(ref: string, x: number, y: number, boxWidth: number, boxHeight: number): Phaser.GameObjects.Image {
    const [key, frame] = pictureRef(ref);
    const picture = this.add.image(x, y, key, frame);
    picture.setScale(Math.min(boxWidth / picture.width, boxHeight / picture.height));
    return picture;
  }

  /** A found leaf, large, with its words. */
  private reveal(leaf: Leaf): void {
    if (this.open || !leaf.key && !leaf.entry) return;
    const { palette, codex } = getContext(this).data;
    const { width, height } = SCREEN;
    const layer = this.add.container(0, 0).setDepth(50);
    const shade = this.add.rectangle(0, 0, width, height, 0x02080a, 0.94).setOrigin(0).setInteractive();
    shade.on('pointerdown', () => this.close());
    layer.add(shade);
    const wordStyle = { fontFamily: FONT.story, fontStyle: 'italic', fontSize: '11px', color: '#e8e0d0' };
    if (this.tab === 'scenes' && leaf.key) {
      const picture = this.add.image(0, 0, leaf.key);
      picture.setScale(600 / picture.width).setPosition(width / 2, 24 + (picture.height * picture.scale) / 2);
      const below = 30 + picture.height * picture.scale;
      layer.add([
        picture,
        this.add.text(width / 2, below + 6, leaf.title, { fontFamily: FONT.title, fontSize: '16px', color: palette.order.gold }).setOrigin(0.5, 0),
        this.add.text(width / 2, below + 30, leaf.caption, { ...wordStyle, align: 'center', wordWrap: { width: 520 } }).setOrigin(0.5, 0),
      ]);
    } else if (this.tab === 'pages' && leaf.key) {
      const picture = this.add.image(0, 0, leaf.key);
      picture.setScale(300 / picture.height).setPosition(40 + (picture.width * picture.scale) / 2, 18 + 150);
      const textX = 70 + picture.width * picture.scale;
      layer.add([
        picture,
        this.add.text(textX, 70, leaf.title, { fontFamily: FONT.title, fontSize: '16px', color: palette.order.gold, wordWrap: { width: width - textX - 30 } }),
        this.add.text(textX, 110, leaf.caption, { ...wordStyle, wordWrap: { width: width - textX - 30 } }),
      ]);
    } else {
      // An entry: its picture on the left, what is known on the right, and how much is still to learn.
      const textX = leaf.key ? 260 : 80;
      if (leaf.key) layer.add(this.fitPicture(leaf.key, 140, 170, 200, 250));
      // The faction's seal under its picture, like a stamp on the page.
      if (leaf.key && leaf.seal) layer.add(this.fitPicture(leaf.seal, 140, 318, 40, 40));
      const known = leaf.entry ? knownLines(leaf.entry, this.facts).length : 0;
      const more = leaf.entry ? leaf.entry.lines.length - known : 0;
      const textWidth = width - textX - 40;
      const title = this.add.text(textX, 40, leaf.title, { fontFamily: FONT.title, fontSize: '16px', color: palette.order.gold, wordWrap: { width: textWidth } });
      const body = this.add.text(textX, title.y + title.height + 12, leaf.caption, { ...wordStyle, wordWrap: { width: textWidth }, lineSpacing: 2 });
      const tail = this.add.text(textX, body.y + body.height + 14, more > 0 ? codex.texts.moreToLearn.replace('{n}', String(more)) : codex.texts.nothingMore, {
        fontFamily: FONT.text, fontSize: '9px', color: more > 0 ? '#917040' : '#5c6866',
      });
      layer.add([title, body, tail]);
    }
    this.open = layer;
  }

  private close(): void {
    this.open?.destroy();
    this.open = null;
  }
}
