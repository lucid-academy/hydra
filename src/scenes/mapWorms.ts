// The Cinderkin crawling the deep levels (GAME_DESIGN.md §1, §5.1; sim/turn/worms.ts), drawn on the map where the hydra
// sees them. A six-frame wave of steps plays once per hex, with the old scuttle if the strip is absent. It follows the hexes it
// crawled through, faces the way it goes, breathes heat; the hexes behind it glow a while; going down into the floor
// it sinks in a puff of heat, coming up it rises. All the numbers of the look are here, tuned on screenshots.

import type * as Phaser from 'phaser';
import { hexEquals, hexKey } from '../sim/hex';
import type { Hex } from '../sim/hex';
import { levelOf, wormsHere } from '../sim/turn';
import type { RunState, Worm } from '../sim/turn';
import type { Light } from './mapLight';
import { getContext } from './context';
import { framesOf, mapObjectScale } from './mapScenery';

/** What the map lends the tokens: where a hex's feet are, how deep things standing there are drawn, their shadows. */
export interface WormDrawing {
  feet(h: Hex): { x: number; y: number };
  depth(feetY: number): number;
  shadow(x: number, feetY: number, width: number): Phaser.GameObjects.Image;
  /** A soft additive glow at a spot, lying on the ground (for the warm trail). */
  glow(x: number, y: number, tint: number, size: number, alpha: number): Phaser.GameObjects.Image;
}

const KEY = 'map_cinderkin_wanderer';
const WALK = 'map_cinderkin_walk';
/** Time to crawl one hex (slow, grazing), and how the body works while it crawls and while it rests. */
const CRAWL = { stepMs: 420, bob: 1.2, squash: 0.06, scuttleMs: 120, breatheMs: 1400 };
/** Its own heat lights the ground round it; the trail behind it glows, fainter the older. */
const HEAT = { color: 0xff7a2a, radius: 30, strength: 0.5, height: 8 };
const TRAIL = { color: 0xff6a20, size: 26, alpha: 0.32 };
/** Going down into the floor and coming up. */
const BURROW = { ms: 700 };

interface Token {
  image: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  at: string;
  rest: Phaser.Tweens.Tween;
  crawl: Phaser.Tweens.TweenChain | null;
}

export class WormTokens {
  private live = new Map<string, Token>();
  private trail = new Map<string, Phaser.GameObjects.Image>();
  private iconScale = 1;
  private readonly reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly frames: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly drawing: WormDrawing,
  ) {
    this.frames = framesOf(scene, getContext(scene).data, WALK);
  }

  /** Every Cinderkin of the hydra's level where it is, crawling there if it moved; shown only on hexes in sight. */
  sync(state: RunState): void {
    const worms = state.hydra.layer === 'deep' ? wormsHere(state) : [];
    const visibility = state.hydra.layer === 'deep' ? levelOf(state).visibility : new Map<string, string>();
    const seen = (h: Hex) => visibility.get(hexKey(h)) === 'visible';
    for (const worm of worms) {
      const token = this.live.get(worm.id);
      if (!token) {
        this.live.set(worm.id, this.make(worm, seen(worm.at)));
        continue;
      }
      if (token.at !== hexKey(worm.at)) this.crawl(token, worm, seen);
      else this.show(token, seen(worm.at));
    }
    for (const [id, token] of this.live) {
      if (worms.some((w) => w.id === id)) continue;
      this.live.delete(id);
      this.sink(token);
    }
    this.syncTrail(worms, seen);
  }

  /** Light for the light layer: each Cinderkin in sight glows. */
  lights(): Light[] {
    const lights: Light[] = [];
    for (const token of this.live.values()) {
      if (token.image.visible) lights.push({ x: token.image.x, y: token.image.y - HEAT.height * token.image.scaleY, color: HEAT.color, radius: HEAT.radius, strength: HEAT.strength });
    }
    return lights;
  }

  setIconScale(scale: number): void {
    this.iconScale = scale;
    for (const token of this.live.values()) token.image.setScale(mapObjectScale(KEY, scale));
  }

  destroy(): void {
    for (const token of this.live.values()) this.drop(token);
    for (const glow of this.trail.values()) glow.destroy();
    this.live.clear();
    this.trail.clear();
  }

  private make(worm: Worm, visible: boolean): Token {
    const { x, y } = this.drawing.feet(worm.at);
    const scale = mapObjectScale(KEY, this.iconScale);
    const image = this.scene.add.image(x, y, KEY).setOrigin(0.5, 1).setScale(scale).setDepth(this.drawing.depth(y));
    const shadow = this.drawing.shadow(x, y, image.width * mapObjectScale(KEY, 1));
    // Resting: it breathes, slowly.
    const rest = this.scene.tweens.add({ targets: image, scaleY: { from: scale, to: scale * (1 + CRAWL.squash) }, duration: CRAWL.breatheMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    if (this.reduced?.matches) rest.pause();
    const token = { image, shadow, at: hexKey(worm.at), rest, crawl: null };
    // Facing the way it last came.
    if (worm.trail[0]) this.face(token, worm.trail[0], worm.at);
    this.show(token, visible);
    if (visible && worm.trail.length === 0 && !this.reduced?.matches) this.rise(token);
    return token;
  }

  /** Crawls from where it was drawn along the hexes it came through to where it is now. */
  private crawl(token: Token, worm: Worm, seen: (h: Hex) => boolean): void {
    // A fast second world turn can arrive while the previous trail is still being drawn.
    token.crawl?.stop();
    const fromIndex = worm.trail.findIndex((h) => hexKey(h) === token.at);
    const path = fromIndex >= 0 ? [...worm.trail.slice(0, fromIndex).reverse(), worm.at] : [worm.at];
    token.at = hexKey(worm.at);
    token.rest.pause();
    const scale = mapObjectScale(KEY, this.iconScale);
    token.image.setScale(scale);
    if (this.reduced?.matches) {
      const { x, y } = this.drawing.feet(worm.at);
      if (worm.trail[0]) this.face(token, worm.trail[0], worm.at);
      token.image.setPosition(x, y).setDepth(this.drawing.depth(y));
      token.shadow.setPosition(x, y - 1);
      this.show(token, seen(worm.at));
      return;
    }
    if (this.frames) token.image.setTexture(WALK, 0);
    let last: Hex | null = fromIndex >= 0 ? worm.trail[fromIndex]! : null;
    const steps = path.map((h) => {
      const to = this.drawing.feet(h);
      const was = last;
      last = h;
      return {
        x: to.x,
        y: to.y,
        duration: CRAWL.stepMs,
        onStart: () => {
          if (was && !hexEquals(was, h)) this.face(token, was, h);
          this.show(token, seen(h) || (was !== null && seen(was)));
        },
        // The individual tween, not the chain, reports progress for this hex.
        onUpdate: (tween: Phaser.Tweens.Tween, image: Phaser.GameObjects.Image, key: string) => {
          if (key !== 'y') return;
          if (this.frames) {
            const frame = Math.min(this.frames - 1, Math.floor(tween.progress * this.frames));
            if (Number(image.frame.name) !== frame) image.setFrame(frame);
          }
          image.setDepth(this.drawing.depth(image.y));
          token.shadow.setPosition(image.x, image.y - 1);
        },
      };
    });
    const scuttle = this.frames ? null : this.scene.tweens.add({ targets: token.image, scaleY: { from: scale * (1 - CRAWL.squash), to: scale }, duration: CRAWL.scuttleMs, yoyo: true, repeat: -1 });
    const settle = () => {
      scuttle?.remove();
      if (this.frames) token.image.setTexture(KEY);
      token.image.setScale(mapObjectScale(KEY, this.iconScale));
      token.crawl = null;
    };
    token.crawl = this.scene.tweens.chain({
      targets: token.image,
      tweens: steps,
      onStop: settle,
      onComplete: () => {
        settle();
        if (!this.reduced?.matches) token.rest.resume();
        this.show(token, seen(worm.at));
      },
    });
  }

  /** Its picture faces right: turned round when it goes left. */
  private face(token: Token, from: Hex, to: Hex): void {
    const dx = this.drawing.feet(to).x - this.drawing.feet(from).x;
    if (Math.abs(dx) > 0.5) token.image.setFlipX(dx < 0);
  }

  private show(token: Token, visible: boolean): void {
    token.image.setVisible(visible);
    token.shadow.setVisible(visible);
  }

  /** Coming up out of the floor. */
  private rise(token: Token): void {
    const y = token.image.y;
    token.image.setY(y + 10).setAlpha(0);
    this.scene.tweens.add({ targets: token.image, y, alpha: 1, duration: BURROW.ms, ease: 'Quad.easeOut' });
    this.puff(token.image.x, y);
  }

  /** Going down into the floor (only shown when in sight), then gone. */
  private sink(token: Token): void {
    token.crawl?.stop();
    token.rest.remove();
    token.shadow.destroy();
    if (!token.image.visible || this.reduced?.matches) {
      token.image.destroy();
      return;
    }
    this.puff(token.image.x, token.image.y);
    this.scene.tweens.add({ targets: token.image, y: token.image.y + 10, alpha: 0, duration: BURROW.ms, ease: 'Quad.easeIn', onComplete: () => token.image.destroy() });
  }

  /** A breath of heat where it goes into or comes out of the floor. */
  private puff(x: number, y: number): void {
    const glow = this.drawing.glow(x, y - 2, HEAT.color, TRAIL.size * 1.6, 0.8);
    this.scene.tweens.add({ targets: glow, alpha: 0, scale: glow.scale * 1.4, duration: BURROW.ms * 1.8, onComplete: () => glow.destroy() });
  }

  private drop(token: Token): void {
    token.crawl?.stop();
    token.rest.remove();
    token.image.destroy();
    token.shadow.destroy();
  }

  /** The warm hexes behind each Cinderkin in sight, fainter the older. */
  private syncTrail(worms: readonly Worm[], seen: (h: Hex) => boolean): void {
    const wanted = new Map<string, { h: Hex; age: number }>();
    for (const worm of worms) {
      worm.trail.forEach((h, i) => {
        const key = hexKey(h);
        if (!seen(h) || hexEquals(h, worm.at)) return;
        const had = wanted.get(key);
        if (!had || had.age > i) wanted.set(key, { h, age: i });
      });
    }
    for (const [key, glow] of this.trail) {
      if (wanted.has(key)) continue;
      this.scene.tweens.add({ targets: glow, alpha: 0, duration: 600, onComplete: () => glow.destroy() });
      this.trail.delete(key);
    }
    for (const [key, { h, age }] of wanted) {
      const alpha = TRAIL.alpha * (1 - age / (age + 2));
      const had = this.trail.get(key);
      if (had) {
        had.setAlpha(alpha);
        continue;
      }
      const { x, y } = this.drawing.feet(h);
      this.trail.set(key, this.drawing.glow(x, y - 3, TRAIL.color, TRAIL.size, alpha));
    }
  }
}
