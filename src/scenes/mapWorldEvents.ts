// What world events show on the map (sim/turn/worldEvents.ts, worldEvents.json): a sign where an announced one will
// happen (grit falling from a tunnel's roof, the water creeping up, a patch of floor going warm, smoke on the road),
// and a short effect where one happens (dust and a shudder, ripples, a puff of spores, a glint over a find, a light over
// a hall far off). Drawn in code, no pictures; all the numbers of the look are here, tuned on screenshots.

import * as Phaser from 'phaser';
import { hexKey } from '../sim/hex';
import type { Hex } from '../sim/hex';
import { worldLevelNow } from '../sim/turn';
import type { RunEvent, RunRules, RunState, WorldEventRules } from '../sim/turn';
import { LIGHT_TEXTURE, LIGHT_TEXTURE_SIZE } from './mapLight';

/** What the map lends the marks: where a hex's middle is, which hexes she knows, and the depths to draw at. */
export interface WorldEventDrawing {
  centre(h: Hex): { x: number; y: number };
  known(h: Hex): boolean;
  depth: { ground: number; glow: number; hint: number };
}

const LOOK = {
  /** A ring round the spot where something is coming (rubble, a Cinderkin), pulsing. */
  ring: { color: 0xf0a850, width: 30, height: 16, line: 1.8, alpha: 0.95, low: 0.35, pulseMs: 800 },
  /** Grit falling from the roof over a tunnel about to come down. */
  grit: { color: 0xe8dcc4, count: 12, fallMs: 850, from: 24, spread: 10, size: 1.5 },
  /** Water creeping over low ground. */
  water: { color: 0x7cc4e8, width: 40, height: 22, alpha: 0.6, pulseMs: 1100 },
  /** A patch of floor going warm. */
  heat: { color: 0xff7a2a, size: 46, alpha: 0.55, pulseMs: 700 },
  /** Smoke from censers on the road, and the mist puffed off. */
  smoke: { color: 0xc8c0b0, puffs: 5, riseMs: 1600, size: 7 },
  /** Dust where rock fell or gave way. */
  dust: { color: 0xb0a48e, puffs: 12, ms: 1100, reach: 20, size: 6 },
  /** A burst puffball. */
  spores: { color: 0x9c7a4c, puffs: 16, ms: 1500, size: 9 },
  /** A find coming to light. */
  glint: { color: 0xfff0b0, size: 26, ms: 1300 },
  /** A hall far off made known, or fog rising. */
  bloom: { color: 0xbfe8ff, mist: 0xe8eef0, size: 90, ms: 1900 },
  /** The ground shakes: a rock fall, a wall giving way; harder when it comes down on her. */
  shake: { ms: 280, strength: 0.0035, hit: 0.009 },
} as const;

interface Sign {
  key: string;
  parts: Phaser.GameObjects.GameObject[];
  tweens: Phaser.Tweens.Tween[];
}

export class WorldEventMarks {
  private sign: Sign | null = null;
  private readonly reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly drawing: WorldEventDrawing,
  ) {}

  /** The sign of the event announced on the level shown, where it will happen; none when nothing is announced here. */
  sync(state: RunState, rules: RunRules): void {
    const pending = state.worldEvents?.pending ?? null;
    const here = pending && pending.where === String(worldLevelNow(state)) ? pending : null;
    const rule = here ? rules.worldEvents.events.find((e) => e.id === here.id) : undefined;
    const hexes = here ? here.hexes.filter((h) => this.drawing.known(h)) : [];
    const key = here && rule ? `${here.id}@${here.on}@${hexes.map(hexKey).join(';')}` : '';
    if ((this.sign?.key ?? '') === key) return;
    this.clearSign();
    if (!here || !rule || hexes.length === 0) return;
    this.sign = { key, parts: [], tweens: [] };
    switch (rule.effect) {
      case 'rubble':
        this.ringAt(hexes[0]!, LOOK.ring.color);
        this.gritAt(hexes[0]!);
        break;
      case 'flood':
        for (const h of hexes) this.waterAt(h);
        break;
      case 'cinderkin':
        this.heatAt(hexes[0]!);
        this.ringAt(hexes[0]!, LOOK.heat.color);
        break;
      case 'clearMist':
        this.smokeAt(hexes[0]!, true);
        break;
      default:
        break;
    }
  }

  /** Short effects where world events happened (or what they left wore off) on the level shown. */
  play(events: readonly RunEvent[], rules: RunRules): void {
    for (const event of events) {
      if (event.type !== 'worldEventHappened' && event.type !== 'worldEventEnded') continue;
      const rule = rules.worldEvents.events.find((e) => e.id === event.id);
      if (!rule) continue;
      if (event.type === 'worldEventEnded') {
        if (rule.effect === 'flood') for (const h of event.hexes.filter((x) => this.drawing.known(x))) this.ripple(h, 300);
        continue;
      }
      this.happened(rule, event.at, event.hexes.filter((h) => this.drawing.known(h)), event.hit);
    }
  }

  destroy(): void {
    this.clearSign();
  }

  private happened(rule: WorldEventRules, at: Hex | null, hexes: Hex[], hit: boolean): void {
    const spot = at && this.drawing.known(at) ? at : null;
    switch (rule.effect) {
      case 'rubble':
      case 'breach':
        if (spot) this.dustAt(spot);
        this.shake(hit);
        break;
      case 'flood':
        hexes.forEach((h, i) => this.ripple(h, i * 60));
        break;
      case 'spores':
        if (spot) this.sporesAt(spot);
        break;
      case 'find':
        hexes.forEach((h, i) => this.glintAt(h, i * 180));
        break;
      case 'reveal':
        if (spot) this.bloomAt(spot, LOOK.bloom.color);
        break;
      case 'cinderkin':
        if (spot) this.heatFlash(spot);
        break;
      case 'mist':
        if (spot) this.bloomAt(spot, LOOK.bloom.mist);
        break;
      case 'clearMist':
        if (spot) this.smokeAt(spot, false);
        break;
      default:
        break;
    }
  }

  // ---------------------------------------------------------------- signs of what is coming (they stay until it comes)

  private ringAt(h: Hex, tint: number): void {
    const { x, y } = this.drawing.centre(h);
    const ring = this.scene.add.graphics().setDepth(this.drawing.depth.hint);
    ring.lineStyle(LOOK.ring.line, tint, 1);
    // Dashed: twelve short arcs round the hex.
    for (let i = 0; i < 12; i += 2) {
      const a = (i / 12) * Math.PI * 2;
      const b = ((i + 1) / 12) * Math.PI * 2;
      ring.beginPath();
      for (let s = 0; s <= 4; s++) {
        const t = a + ((b - a) * s) / 4;
        const px = x + (Math.cos(t) * LOOK.ring.width) / 2;
        const py = y + (Math.sin(t) * LOOK.ring.height) / 2;
        if (s === 0) ring.moveTo(px, py);
        else ring.lineTo(px, py);
      }
      ring.strokePath();
    }
    ring.setAlpha(LOOK.ring.alpha);
    this.keep(ring, this.scene.tweens.add({ targets: ring, alpha: { from: LOOK.ring.alpha, to: LOOK.ring.low }, duration: LOOK.ring.pulseMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  }

  private gritAt(h: Hex): void {
    if (this.reduced?.matches) return;
    const { x, y } = this.drawing.centre(h);
    const g = LOOK.grit;
    for (let i = 0; i < g.count; i++) {
      const dx = (((i * 37) % 17) / 17 - 0.5) * g.spread * 2;
      const fleck = this.scene.add.rectangle(x + dx, y - g.from, g.size, g.size * 2, g.color).setDepth(this.drawing.depth.hint).setAlpha(0);
      this.keep(
        fleck,
        this.scene.tweens.add({ targets: fleck, y: { from: y - g.from, to: y - 2 }, alpha: { from: 0.9, to: 0 }, duration: g.fallMs, delay: (i * g.fallMs) / g.count, repeat: -1, ease: 'Quad.easeIn' }),
      );
    }
  }

  private waterAt(h: Hex): void {
    const { x, y } = this.drawing.centre(h);
    const w = LOOK.water;
    const sheen = this.scene.add.image(x, y, LIGHT_TEXTURE).setTint(w.color).setScale(w.width / LIGHT_TEXTURE_SIZE, w.height / LIGHT_TEXTURE_SIZE).setDepth(this.drawing.depth.ground).setAlpha(w.alpha * 0.4).setBlendMode(Phaser.BlendModes.ADD);
    this.keep(sheen, this.scene.tweens.add({ targets: sheen, alpha: { from: w.alpha * 0.25, to: w.alpha }, duration: w.pulseMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  }

  private heatAt(h: Hex): void {
    const { x, y } = this.drawing.centre(h);
    const k = LOOK.heat;
    const glow = this.scene.add.image(x, y, LIGHT_TEXTURE).setTint(k.color).setBlendMode(Phaser.BlendModes.ADD).setScale(k.size / LIGHT_TEXTURE_SIZE, (k.size * 0.6) / LIGHT_TEXTURE_SIZE).setDepth(this.drawing.depth.glow).setAlpha(k.alpha);
    this.keep(glow, this.scene.tweens.add({ targets: glow, alpha: { from: k.alpha * 0.5, to: k.alpha }, duration: k.pulseMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
  }

  private smokeAt(h: Hex, lasting: boolean): void {
    const { x, y } = this.drawing.centre(h);
    const k = LOOK.smoke;
    for (let i = 0; i < k.puffs; i++) {
      const puff = this.scene.add.circle(x + (i - k.puffs / 2) * 3, y - 2, k.size, k.color, 0.5).setDepth(this.drawing.depth.glow).setAlpha(0);
      const tween = this.scene.tweens.add({
        targets: puff,
        y: y - 20,
        scale: { from: 0.6, to: 1.6 },
        alpha: { from: 0.45, to: 0 },
        duration: k.riseMs,
        delay: (i * k.riseMs) / k.puffs,
        repeat: lasting ? -1 : 0,
        onComplete: lasting ? undefined : () => puff.destroy(),
      });
      if (lasting) this.keep(puff, tween);
    }
  }

  private keep(part: Phaser.GameObjects.GameObject, tween: Phaser.Tweens.Tween): void {
    this.sign?.parts.push(part);
    this.sign?.tweens.push(tween);
  }

  private clearSign(): void {
    if (!this.sign) return;
    for (const tween of this.sign.tweens) tween.remove();
    for (const part of this.sign.parts) part.destroy();
    this.sign = null;
  }

  // ---------------------------------------------------------------- one-shot effects (they go by themselves)

  private dustAt(h: Hex): void {
    const { x, y } = this.drawing.centre(h);
    const k = LOOK.dust;
    for (let i = 0; i < k.puffs; i++) {
      const angle = (i / k.puffs) * Math.PI * 2;
      const puff = this.scene.add.circle(x, y - 4, k.size, k.color, 0.7).setDepth(this.drawing.depth.glow);
      this.scene.tweens.add({
        targets: puff,
        x: x + Math.cos(angle) * k.reach,
        y: y - 4 + Math.sin(angle) * k.reach * 0.55 - 4,
        scale: { from: 0.5, to: 1.8 },
        alpha: { from: 0.75, to: 0 },
        duration: k.ms,
        ease: 'Cubic.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private ripple(h: Hex, delay: number): void {
    const { x, y } = this.drawing.centre(h);
    const ring = this.scene.add.ellipse(x, y, 10, 6).setStrokeStyle(1, LOOK.water.color, 0.9).setDepth(this.drawing.depth.glow).setAlpha(0);
    this.scene.tweens.add({ targets: ring, scale: { from: 0.6, to: 2.6 }, alpha: { from: 0.9, to: 0 }, duration: 900, delay, ease: 'Sine.easeOut', onComplete: () => ring.destroy() });
  }

  private sporesAt(h: Hex): void {
    const { x, y } = this.drawing.centre(h);
    const k = LOOK.spores;
    for (let i = 0; i < k.puffs; i++) {
      const angle = (i / k.puffs) * Math.PI * 2;
      const reach = 14 + (i % 3) * 10;
      const puff = this.scene.add.circle(x, y - 6, k.size, k.color, 0.6).setDepth(this.drawing.depth.glow);
      this.scene.tweens.add({
        targets: puff,
        x: x + Math.cos(angle) * reach,
        y: y - 6 + Math.sin(angle) * reach * 0.6,
        scale: { from: 0.4, to: 2.2 },
        alpha: { from: 0.7, to: 0 },
        duration: k.ms,
        ease: 'Cubic.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private glintAt(h: Hex, delay: number): void {
    const { x, y } = this.drawing.centre(h);
    const k = LOOK.glint;
    const glint = this.scene.add.image(x, y - 6, LIGHT_TEXTURE).setTint(k.color).setBlendMode(Phaser.BlendModes.ADD).setScale(k.size / LIGHT_TEXTURE_SIZE).setDepth(this.drawing.depth.glow).setAlpha(0);
    this.scene.tweens.add({ targets: glint, alpha: { from: 0.9, to: 0 }, y: y - 16, duration: k.ms, delay, ease: 'Sine.easeOut', onComplete: () => glint.destroy() });
  }

  private bloomAt(h: Hex, tint: number): void {
    const { x, y } = this.drawing.centre(h);
    const k = LOOK.bloom;
    const bloom = this.scene.add.image(x, y, LIGHT_TEXTURE).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(0.1).setDepth(this.drawing.depth.glow).setAlpha(0.8);
    this.scene.tweens.add({ targets: bloom, scale: k.size / LIGHT_TEXTURE_SIZE, alpha: 0, duration: k.ms, ease: 'Sine.easeOut', onComplete: () => bloom.destroy() });
  }

  private heatFlash(h: Hex): void {
    const { x, y } = this.drawing.centre(h);
    const k = LOOK.heat;
    const flash = this.scene.add.image(x, y, LIGHT_TEXTURE).setTint(k.color).setBlendMode(Phaser.BlendModes.ADD).setScale((k.size * 0.5) / LIGHT_TEXTURE_SIZE).setDepth(this.drawing.depth.glow).setAlpha(0.9);
    this.scene.tweens.add({ targets: flash, scale: (k.size * 1.6) / LIGHT_TEXTURE_SIZE, alpha: 0, duration: 900, ease: 'Sine.easeOut', onComplete: () => flash.destroy() });
  }

  private shake(hit: boolean): void {
    if (this.reduced?.matches) return;
    this.scene.cameras.main.shake(LOOK.shake.ms, hit ? LOOK.shake.hit : LOOK.shake.strength);
  }
}
