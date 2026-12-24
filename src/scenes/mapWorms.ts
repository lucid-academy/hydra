// The Cinderkin crawling the deep levels (GAME_DESIGN.md §1, §5.1; sim/turn/worms.ts), drawn on the map where the hydra
// sees them: one picture (manifest map_cinderkin_wanderer), moved and animated in code. It scuttles along the hexes it
// crawled through, faces the way it goes, breathes heat; the hexes behind it glow a while; going down into the floor
// it sinks in a puff of heat, coming up it rises. All the numbers of the look are here, tuned on screenshots.

import type * as Phaser from 'phaser';
import { hexEquals, hexKey } from '../sim/hex';
import type { Hex } from '../sim/hex';
import { levelOf, wormsHere } from '../sim/turn';
import type { RunState, Worm } from '../sim/turn';
import type { Light } from './mapLight';
import { mapObjectScale } from './mapScenery';

/** What the map lends the tokens: where a hex's feet are, how deep things standing there are drawn, their shadows. */
export interface WormDrawing {
  feet(h: Hex): { x: number; y: number };
  depth(feetY: number): number;
  shadow(x: number, feetY: number, width: number): Phaser.GameObjects.Image;
  /** A soft additive glow at a spot, lying on the ground (for the warm trail). */
  glow(x: number, y: number, tint: number, size: number, alpha: number): Phaser.GameObjects.Image;
}

const KEY = 'map_cinderkin_wanderer';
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
}

export class WormTokens {
  private live = new Map<string, Token>();
  private trail = new Map<string, Phaser.GameObjects.Image>();
  private iconScale = 1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly drawing: WormDrawing,
  ) {}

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
    const token = { image, shadow, at: hexKey(worm.at), rest };
    // Facing the way it last came.
    if (worm.trail[0]) this.face(token, worm.trail[0], worm.at);
    this.show(token, visible);
    if (visible && worm.trail.length === 0) this.rise(token);
    return token;
  }

  /** Crawls from where it was drawn along the hexes it came through to where it is now. */
  private crawl(token: Token, worm: Worm, seen: (h: Hex) => boolean): void {
    const fromIndex = worm.trail.findIndex((h) => hexKey(h) === token.at);
    const path = fromIndex >= 0 ? [...worm.trail.slice(0, fromIndex).reverse(), worm.at] : [worm.at];
    token.at = hexKey(worm.at);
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
      };
    });
    const scale = mapObjectScale(KEY, this.iconScale);
    token.rest.pause();
    // Scuttling: many legs, a quick small bob.
    const scuttle = this.scene.tweens.add({ targets: token.image, scaleY: { from: scale * (1 - CRAWL.squash), to: scale }, duration: CRAWL.scuttleMs, yoyo: true, repeat: -1 });
    this.scene.tweens.chain({
      targets: token.image,
      tweens: steps,
      onUpdate: () => {
        token.image.setDepth(this.drawing.depth(token.image.y));
        token.shadow.setPosition(token.image.x, token.image.y - 1);
      },
      onComplete: () => {
        scuttle.remove();
        token.image.setScale(scale);
        token.rest.resume();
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
    token.rest.remove();
    token.shadow.destroy();
    if (!token.image.visible) {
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
