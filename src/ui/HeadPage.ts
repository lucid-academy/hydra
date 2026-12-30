// A head's page (Piotr 2026-12-23): opened by pressing a head in the head counter. The head large on the left, and
// beside it what it is good and bad at, its skills, the combos it takes part in (found ones by name), the heads of
// this kind the hydra has now, and a habit. Each page is in its head's own colour (headPages.json accent). Texts in
// headPages.json; skills from heads.json, combos from combos.json, found combos from the codex (codexStore).

import * as Phaser from 'phaser';
import type { GameData } from '../data';
import type { HeadRecord } from '../sim/battle';
import { SCREEN } from '../scaling';
import { discoveredCombos } from './codexStore';
import { FONT, inCapitals } from './fonts';
import { gilt, plate } from './metalwork';
import { fillText } from './mutationText';
import { SealButton } from './seal';

const PANEL = { width: 572, height: 306, top: 24 } as const;
const PORTRAIT = { x: 52 + 92, size: 196 } as const;
const COLUMNS = { left: 252, gap: 12, width: 150 } as const;
const MAX_COMBOS = 6;

export class HeadPage {
  private readonly layer: Phaser.GameObjects.Container;
  private parts: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly data: GameData,
    depth: number,
  ) {
    this.layer = scene.add.container(0, 0).setDepth(depth).setVisible(false);
  }

  get visible(): boolean {
    return this.layer.visible;
  }

  close(): void {
    this.layer.setVisible(false);
    for (const part of this.parts) part.destroy();
    this.parts = [];
  }

  /** `obsessions`: heads the song has settled on (GAME_DESIGN.md §10.1), shown under their condition. */
  open(classId: string, heads: readonly HeadRecord[], scars: number, obsessions: ReadonlyArray<{ headId: string; id: string }> = []): void {
    this.close();
    const { scene, data } = this;
    const page = data.headPages.pages[classId];
    const kind = data.heads.classes[classId];
    if (!page || !kind) return;
    const { labels } = data.headPages;
    const accent = page.accent;
    const accentColor = Phaser.Display.Color.HexStringToColor(accent).color;
    const left = (SCREEN.width - PANEL.width) / 2;
    const top = PANEL.top;
    const add = <T extends Phaser.GameObjects.GameObject>(part: T): T => {
      this.parts.push(part);
      this.layer.add(part);
      return part;
    };

    // A dim layer that takes every press (a press on it closes the page), and the page in the head's colour.
    add(scene.add.rectangle(0, 0, SCREEN.width, SCREEN.height, 0x020405, 0.72).setOrigin(0).setInteractive()).on('pointerup', () => this.close());
    const background = add(pageBackground(scene, classId, accent).setPosition(left + PANEL.width / 2, top + PANEL.height / 2));
    background.setInteractive();

    // The head itself, large, in front of a glow of its colour.
    const glow = add(scene.add.ellipse(left + PORTRAIT.x, top + PANEL.height / 2 + 6, PORTRAIT.size * 0.95, PORTRAIT.size * 0.95, accentColor, 0.16));
    scene.tweens.add({ targets: glow, alpha: 0.5, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const key = `dialogue_${classId}`;
    if (scene.textures.exists(key)) {
      const portrait = add(scene.add.image(left + PORTRAIT.x, top + PANEL.height / 2 + 8, key));
      portrait.setScale(PORTRAIT.size / Math.max(portrait.width, portrait.height));
    }

    // Name, epithet and its own words.
    const x0 = left + COLUMNS.left;
    const x1 = x0 + COLUMNS.width + COLUMNS.gap;
    add(scene.add.text(x0, top + 12, inCapitals(kind.displayName), { fontFamily: FONT.title, fontSize: '20px', color: accent }));
    add(scene.add.text(x0, top + 37, page.epithet, { fontFamily: FONT.story, fontSize: '10px', fontStyle: 'italic', color: '#d8cfb4' }));
    const quote = add(
      scene.add.text(x0, top + 52, `\u201c${page.quote}\u201d`, { fontFamily: FONT.story, fontSize: '10px', color: '#efe0c2', wordWrap: { width: COLUMNS.width * 2 + COLUMNS.gap } }),
    );
    add(scene.add.rectangle(x0, quote.y + quote.height + 5, COLUMNS.width * 2 + COLUMNS.gap, 0.6, accentColor, 0.7).setOrigin(0, 0.5));

    // Two columns: what it is like, and what it does.
    const start = quote.y + quote.height + 11;
    let y = start;
    y = this.section(add, x0, y, labels.strengths, page.strengths, accent);
    y = this.section(add, x0, y, labels.weaknesses, page.weaknesses, accent);
    this.section(add, x0, y, labels.habit, [page.habit], accent, false);

    const skills = [kind.attack.name, ...kind.skills.map((id) => data.heads.skills[id]?.displayName ?? id)];
    if (kind.ultimate) skills.push(`${data.heads.skills[kind.ultimate]?.displayName ?? kind.ultimate} \u2605`);
    y = this.section(add, x1, start, labels.skills, [skills.join(', ')], accent, false);
    const found = discoveredCombos();
    const combos = combosOf(data, classId).map((c) => (found.has(c.id) ? c.displayName : labels.unknownCombo));
    const shown = combos.slice(0, MAX_COMBOS);
    if (combos.length > MAX_COMBOS) shown.push('\u2026');
    if (shown.length > 0) y = this.section(add, x1, y, labels.combos, shown, accent);
    const mine = heads.filter((h) => h.classId === classId);
    const lines = mine.length === 0 ? [labels.noneGrown] : mine.map((h) => fillText(labels.headLine, { name: h.name, level: h.level, hp: Math.ceil(h.hp), maxHp: h.maxHp }));
    for (const h of mine) {
      const o = obsessions.find((x) => x.headId === h.id);
      const words = o ? data.madness.obsessions[o.id] : undefined;
      if (words) lines.push(fillText(data.madness.texts['headLine']!, { head: h.name, obsession: words.name, does: words.does }));
    }
    if (scars > 0) lines.push(fillText(labels.stumps, { n: scars }));
    this.section(add, x1, y, labels.condition, lines, accent, mine.length > 0);

    // Close: a small seal at the top right corner (Esc too).
    const closer = add(
      new SealButton(scene, left + PANEL.width - 14, top + 14, 10, { key: 'ui_seal_close', draw: (c) => {
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-4, -4);
        c.lineTo(4, 4);
        c.moveTo(4, -4);
        c.lineTo(-4, 4);
        c.stroke();
      } }, () => this.close()),
    );
    void closer;
    this.layer.setVisible(true);
  }

  /** A heading in the page's colour and its lines below it; returns where the next section starts. */
  private section(
    add: <T extends Phaser.GameObjects.GameObject>(part: T) => T,
    x: number,
    y: number,
    heading: string,
    lines: readonly string[],
    accent: string,
    bullets = true,
  ): number {
    const head = add(this.scene.add.text(x, y, inCapitals(heading), { fontFamily: FONT.title, fontSize: '9px', color: accent }));
    const body = add(
      this.scene.add.text(x, y + head.height + 1, lines.map((l) => (bullets ? `\u2022 ${l}` : l)).join('\n'), {
        fontFamily: FONT.text,
        fontSize: '9px',
        color: '#e8e0cc',
        wordWrap: { width: COLUMNS.width },
        lineSpacing: 1,
      }),
    );
    return body.y + body.height + 7;
  }
}

/** Combos this kind of head takes part in: by its class, or by the kind of hit it deals (combos.json). */
function combosOf(data: GameData, classId: string): Array<{ id: string; displayName: string }> {
  const kind = data.heads.classes[classId]!;
  const tags = new Set<string>([...kind.attack.tags, ...kind.skills.flatMap((id) => data.heads.skills[id]?.tags ?? [])]);
  return data.combos.combos
    .filter((c) => {
      const when = c.conditions as { headClass?: string; attackTag?: string; otherHeads?: { tag?: string } };
      return when.headClass === classId || (when.attackTag !== undefined && tags.has(when.attackTag)) || (when.otherHeads?.tag !== undefined && tags.has(when.otherHeads.tag));
    })
    .map((c) => ({ id: c.id, displayName: c.displayName }));
}

/** The page: dark, warmed by the head's colour from the left, a gilt edge with a line of its colour inside. */
function pageBackground(scene: Phaser.Scene, classId: string, accent: string): Phaser.GameObjects.Image {
  const { width, height } = PANEL;
  return plate(scene, `ui_headpage_${classId}`, width, height, (c) => {
    const x = width / 2;
    const y = height / 2;
    const cut = 8;
    const edge = new Path2D(`M${cut - x} ${-y} H${x - cut} L${x} ${cut - y} V${y - cut} L${x - cut} ${y} H${cut - x} L${-x} ${y - cut} V${cut - y} Z`);
    c.fillStyle = '#05090a';
    c.fill(edge);
    const warm = c.createRadialGradient(-x + PORTRAIT.x, 0, 10, -x + PORTRAIT.x, 0, width * 0.55);
    warm.addColorStop(0, hexAlpha(accent, 0.32));
    warm.addColorStop(1, hexAlpha(accent, 0));
    c.fillStyle = warm;
    c.fill(edge);
    c.strokeStyle = gilt(c, -y, y);
    c.lineWidth = 1.4;
    c.stroke(edge);
    c.save();
    c.scale((x - 3.5) / x, (y - 3.5) / y);
    c.strokeStyle = hexAlpha(accent, 0.8);
    c.lineWidth = 0.6;
    c.stroke(edge);
    c.restore();
    // Stepped frets in the head's colour at the corners.
    c.strokeStyle = hexAlpha(accent, 0.9);
    c.lineWidth = 0.7;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      c.save();
      c.translate(sx * (x - 12), sy * (y - 12));
      c.scale(sx, sy);
      c.beginPath();
      c.moveTo(-4, 4);
      c.lineTo(-4, -4);
      c.lineTo(4, -4);
      c.lineTo(4, 0);
      c.lineTo(0, 0);
      c.stroke();
      c.restore();
    }
  });
}

function hexAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
