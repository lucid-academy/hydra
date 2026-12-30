// A raid on the surface played out on the map (deeds.json raids, raidShow.json), after its event panel closes: she
// tramples it in a few heavy blows, drowns it in mist and water, or screams everyone out of it. Only the look: the
// sim has already decided everything. Uses map_raid_dust, map_raid_debris and map_villager_flee when they exist and
// draws its own stand-ins until then.

import Phaser from 'phaser';
import type { RaidShowData } from '../data/deedsSchemas';
import type { RaidMark } from '../sim/map';
import { HD_DENSITY, useDensity } from './view';

/** Code-drawn stand-ins (HD pixels, two to a screen unit). */
const PUFF_TEXTURE = 'raid_puff';
const CHUNK_TEXTURE = 'raid_chunk';
const PERSON_TEXTURE = 'raid_person';
const SPARK_TEXTURE = 'raid_spark';

/** Colours of the stand-ins: dust, smoke, thatch and timber, fire, water, mist. */
const COLOURS = {
  dust: 0xb5a48a,
  smoke: 0x4a4440,
  debris: [0xc9a75a, 0x6b4a2e, 0x2e2622, 0x8a8478, 0x9a4a32, 0x7a6248],
  ember: [0xffb347, 0xff7a2a, 0xffd27a],
  water: 0x8fb8c4,
  mist: 0xdde6e4,
  people: [0xc89a5a, 0x9a8ac8, 0xc85a3a, 0x8ab06a, 0xd8d0b8],
} as const;

export interface RaidStage {
  scene: Phaser.Scene;
  /** The settlement's feet on the map, and its picture (the standing one, held back until the show ends). */
  x: number;
  feet: number;
  building: Phaser.GameObjects.Image | null;
  /** The hydra's token: she rears and slams down on it. */
  hydra: Phaser.GameObjects.Image;
  /** Depth for something standing with its feet at this y. */
  depthAt: (feetY: number) => number;
  show: RaidShowData;
  hasPicture: (key: string) => boolean;
  sound: (cue: 'raidHit' | 'raidCollapse' | 'raidSplash' | 'raidScream') => void;
  /** A seed for where the bits fly (the same raid looks the same each time). */
  seed: number;
  /** Hex middles round it the fire runs out to (a rampage); empty: none. */
  burning: ReadonlyArray<{ x: number; y: number }>;
}

/** Plays the raid that left `mark`; `done` when it is over (at once for a spared one). */
export function playRaid(stage: RaidStage, mark: RaidMark, done: () => void): void {
  makeTextures(stage.scene);
  const rng = new Phaser.Math.RandomDataGenerator([String(stage.seed)]);
  const { scene, hydra, show } = stage;
  const play = mark === 'trampled' ? trample : mark === 'drowned' ? drown : mark === 'emptied' ? scare : null;
  if (!play) {
    done();
    return;
  }
  // She stands on its hex and would hide it: she steps aside first, and back onto it when it is over.
  const home = { x: hydra.x, y: hydra.y };
  const onIt = Math.abs(hydra.x - stage.x) < 4;
  const aside = onIt ? show.standAside * (stage.x > scene.cameras.main.midPoint.x ? -1 : 1) : 0;
  const back = (): void => {
    if (!onIt) return done();
    scene.tweens.add({ targets: hydra, x: home.x, y: home.y, duration: show.stepMs, ease: 'Sine.easeInOut', onComplete: done });
  };
  scene.tweens.add({ targets: hydra, x: home.x + aside, y: home.y + (onIt ? 3 : 0), duration: onIt ? show.stepMs : 0, ease: 'Sine.easeInOut', onComplete: () => play(stage, rng, back) });
}

/** A drowned roof keeps the standing canvas. Anchor its painted waterline at the hex's feet. */
export function waterlineOrigin(show: RaidShowData, image: Phaser.GameObjects.Image): number {
  const y = show.drowned.waterlines[image.texture.key];
  return y === undefined ? 1 : y / image.frame.cutHeight;
}

/** Leave the map's own image in place so refresh can take it back after the show. */
function changePainting(stage: RaidStage, key: string, duration: number): void {
  const { building, scene } = stage;
  if (!building || !stage.hasPicture(key)) return;
  const old = scene.add.image(building.x, building.y, building.texture.key)
    .setOrigin(building.originX, building.originY).setScale(building.scaleX, building.scaleY)
    .setAngle(building.angle).setDepth(building.depth).setTint(building.tintTopLeft);
  building.setTexture(key).setAngle(0).setAlpha(0).setOrigin(0.5, 1);
  scene.tweens.add({ targets: old, alpha: 0, duration, onComplete: () => old.destroy() });
  scene.tweens.add({ targets: building, alpha: 1, duration });
}

function trample(stage: RaidStage, rng: Phaser.Math.RandomDataGenerator, done: () => void): void {
  const { scene, hydra, building, show } = stage;
  const t = show.trampled;
  const restY = hydra.y;
  const restX = hydra.x;
  // Towards it on each blow (a third of the way), if she stands beside it.
  const lunge = (stage.x - restX) * 0.35;
  const tall = building ? building.height > building.width * 1.3 : false;
  const base = building?.texture.key;
  let hit = 0;
  const blow = (): void => {
    // She rears up, then comes down on it.
    scene.tweens.add({
      targets: hydra,
      y: restY - t.rise,
      x: restX - lunge * 0.3,
      duration: t.hitMs * 0.55,
      ease: 'Quad.easeOut',
      onComplete: () => {
        scene.tweens.add({
          targets: hydra,
          y: restY,
          x: restX + lunge,
          duration: t.hitMs * 0.2,
          ease: 'Quad.easeIn',
          onComplete: () => {
            hit += 1;
            const last = hit === t.hits;
            stage.sound(last ? 'raidCollapse' : 'raidHit');
            scene.cameras.main.shake(t.shakeMs * (last ? 1.6 : 1), t.shake * (last ? 1.5 : 1));
            dust(stage, rng, t.dust * (last ? 1.6 : 1), COLOURS.dust);
            debris(stage, rng, t.debris);
            if (hit === 1) flee(stage, rng, t.villagers);
            if (building && base) {
              const ruin = base + '_ruin';
              if (last && stage.hasPicture(ruin)) {
                changePainting(stage, ruin, t.hitMs * 0.6);
              } else {
                if (hit === 1) changePainting(stage, base + '_damaged', t.hitMs * 0.25);
                knock(stage, building, hit / t.hits, tall && last, stage.hasPicture(base + '_damaged'));
              }
            }
            if (last) {
              embers(stage, rng, t.embers);
              smoke(stage, rng, t.smokeMs);
              for (const [i, at] of stage.burning.entries()) {
                const field = { ...stage, x: at.x, feet: at.y + 4 };
                scene.time.delayedCall(150 + i * 120, () => {
                  embers(field, rng, Math.ceil(t.embers / 2));
                  smoke(field, rng, t.smokeMs * 0.6);
                });
              }
              scene.tweens.add({ targets: hydra, x: restX, duration: t.hitMs * 0.5, ease: 'Sine.easeOut' });
              scene.time.delayedCall(Math.max(show.endMs, t.smokeMs * 0.6), done);
            } else blow();
          },
        });
      },
    });
  };
  blow();
}

/** Each blow leaves it lower, darker and askew; a tall one goes over on the last. */
function knock(stage: RaidStage, building: Phaser.GameObjects.Image, share: number, topple: boolean, painted: boolean): void {
  const { scene, show } = stage;
  const scaleY = building.scaleY;
  building.setScale(building.scaleX * 1.06, scaleY * (1 - show.trampled.squash * 1.6));
  scene.tweens.add({ targets: building, scaleX: building.scaleX / 1.06, scaleY: painted ? scaleY : scaleY * (1 - show.trampled.squash), duration: 160, ease: 'Back.easeOut' });
  const grey = Math.round(255 - 110 * share);
  if (!painted) building.setTint(Phaser.Display.Color.GetColor(grey, Math.round(grey * 0.92), Math.round(grey * 0.86)));
  const x = building.x;
  scene.tweens.add({ targets: building, x: { from: x - 1.5, to: x }, duration: 140, ease: 'Bounce.easeOut' });
  if (topple) scene.tweens.add({ targets: building, angle: 78, y: building.y + 2, duration: 520, ease: 'Quad.easeIn' });
}

function drown(stage: RaidStage, rng: Phaser.Math.RandomDataGenerator, done: () => void): void {
  const { scene, building, show, x, feet } = stage;
  const d = show.drowned;
  stage.sound('raidSplash');
  // Mist rolls in round it.
  for (let i = 0; i < d.mist; i++) {
    const angle = rng.realInRange(0, Math.PI * 2);
    const from = 26 + rng.realInRange(0, 10);
    const puff = scene.add.image(x + Math.cos(angle) * from, feet - 4 + Math.sin(angle) * from * 0.5, PUFF_TEXTURE)
      .setTint(COLOURS.mist).setAlpha(0).setScale(rng.realInRange(1.4, 2.4)).setDepth(stage.depthAt(feet + 3));
    scene.tweens.add({
      targets: puff,
      x: x + Math.cos(angle) * 16,
      y: feet - 2 + Math.sin(angle) * 7,
      alpha: { from: 0, to: 0.4 },
      duration: d.sinkMs * 0.6,
      delay: rng.between(0, d.sinkMs * 0.3),
      ease: 'Sine.easeOut',
      onComplete: () => scene.tweens.add({ targets: puff, alpha: 0, duration: d.sinkMs * 0.5, onComplete: () => puff.destroy() }),
    });
  }
  // Rings of water spread from its feet.
  for (let i = 0; i < d.ripples; i++) {
    const ring = scene.add.ellipse(x, feet, 8, 4).setStrokeStyle(1, COLOURS.water, 0.9).setFillStyle().setDepth(stage.depthAt(feet - 6));
    scene.tweens.add({
      targets: ring,
      scaleX: 6,
      scaleY: 6,
      alpha: { from: 0.9, to: 0 },
      duration: d.sinkMs * 0.55,
      delay: (i * d.sinkMs) / (d.ripples + 1),
      ease: 'Sine.easeOut',
      onComplete: () => ring.destroy(),
    });
  }
  // Bubbles come up as it goes down.
  for (let i = 0; i < d.bubbles; i++) {
    const bubble = scene.add.image(x + rng.realInRange(-16, 16), feet - rng.realInRange(0, 4), SPARK_TEXTURE)
      .setTint(COLOURS.water).setAlpha(0).setDepth(stage.depthAt(feet + 1));
    scene.tweens.add({
      targets: bubble,
      y: bubble.y - rng.realInRange(4, 10),
      alpha: { from: 0.9, to: 0 },
      duration: 500,
      delay: rng.between(d.sinkMs * 0.2, d.sinkMs),
      onComplete: () => bubble.destroy(),
    });
  }
  if (building) {
    scene.time.delayedCall(d.sinkMs * 0.45, () => stage.sound('raidSplash'));
    const drowned = building.texture.key + '_drowned';
    if (stage.hasPicture(drowned)) {
      // The visible roof descends as the lower storey disappears under the mist.
      changePainting(stage, drowned, d.sinkMs * 0.45);
      scene.tweens.addCounter({
        from: 1, to: waterlineOrigin(show, building), duration: d.sinkMs, ease: 'Sine.easeInOut',
        onUpdate: tween => building.setOrigin(0.5, tween.getValue() ?? 1),
      });
    } else {
      scene.tweens.add({ targets: building, y: building.y + d.sink, angle: rng.pick([-1, 1]) * d.lean, duration: d.sinkMs, ease: 'Sine.easeIn' });
    }
    scene.tweens.addCounter({
      from: 255,
      to: 150,
      duration: d.sinkMs,
      onUpdate: (tween) => {
        const v = Math.round(tween.getValue() ?? 255);
        building.setTint(Phaser.Display.Color.GetColor(Math.round(v * 0.9), v, Math.min(255, Math.round(v * 1.05))));
      },
    });
  }
  scene.time.delayedCall(d.sinkMs * 0.25, () => flee(stage, rng, d.villagers));
  scene.time.delayedCall(d.sinkMs + show.endMs * 0.5, done);
}

function scare(stage: RaidStage, rng: Phaser.Math.RandomDataGenerator, done: () => void): void {
  const { scene, building, show, hydra } = stage;
  const e = show.emptied;
  stage.sound('raidScream');
  // She throws her heads up and screams: rings go out from her.
  scene.tweens.add({ targets: hydra, scaleY: hydra.scaleY * 1.12, duration: 160, yoyo: true, repeat: e.rings - 1, ease: 'Sine.easeOut' });
  for (let i = 0; i < e.rings; i++) {
    const ring = scene.add.circle(hydra.x, hydra.y - 8, 6).setStrokeStyle(1.5, 0xf0e6c8, 0.9).setFillStyle().setDepth(stage.depthAt(hydra.y + 20));
    scene.tweens.add({ targets: ring, scale: 7, alpha: { from: 0.9, to: 0 }, duration: e.ringMs * 2.2, delay: i * e.ringMs, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
  }
  scene.cameras.main.shake(e.shakeMs, e.shake);
  if (building) {
    const empty = building.texture.key + '_emptied';
    scene.time.delayedCall(e.ringMs * e.rings, () => changePainting(stage, empty, e.ringMs));
    const x = building.x;
    scene.tweens.add({ targets: building, x: { from: x - 1, to: x + 1 }, duration: 50, yoyo: true, repeat: 5, onComplete: () => building.setX(x) });
    scene.tweens.addCounter({
      from: 255,
      to: 185,
      duration: e.ringMs * e.rings + 600,
      onUpdate: (tween) => {
        const v = Math.round(tween.getValue() ?? 255);
        building.setTint(Phaser.Display.Color.GetColor(v, v, Math.round(v * 0.97)));
      },
    });
  }
  scene.time.delayedCall(e.ringMs * 0.5, () => flee(stage, rng, e.villagers));
  scene.time.delayedCall(e.ringMs * e.rings + show.villager.runMs * 0.8, done);
}

/** Dust bursts from its feet. */
function dust(stage: RaidStage, rng: Phaser.Math.RandomDataGenerator, count: number, tint: number): void {
  const { scene, x, feet } = stage;
  const sheet = stage.hasPicture('map_raid_dust');
  if (sheet) {
    const cloud = scene.add.sprite(x, feet, 'map_raid_dust', 0).setOrigin(0.5, 1).setDepth(stage.depthAt(feet + 2));
    let frame = 0;
    scene.time.addEvent({ delay: 70, repeat: 5, callback: () => (++frame < 6 ? cloud.setFrame(frame) : cloud.destroy()) });
    return;
  }
  for (let i = 0; i < Math.round(count); i++) {
    const angle = rng.realInRange(Math.PI * 0.95, Math.PI * 2.05);
    const reach = rng.realInRange(10, 22);
    const puff = scene.add.image(x + rng.realInRange(-10, 10), feet - rng.realInRange(0, 8), PUFF_TEXTURE).setTint(tint).setAlpha(0.9).setScale(rng.realInRange(1, 1.8)).setDepth(stage.depthAt(feet + 2));
    scene.tweens.add({
      targets: puff,
      x: puff.x + Math.cos(angle) * reach,
      y: puff.y + Math.sin(angle) * reach * 0.45 - rng.realInRange(0, 5),
      scale: puff.scale * 2.2,
      alpha: 0,
      duration: rng.between(500, 850),
      ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
  }
}

/** Thatch, planks and stones fly up and fall round it. */
function debris(stage: RaidStage, rng: Phaser.Math.RandomDataGenerator, count: number): void {
  const { scene, x, feet } = stage;
  const sheet = stage.hasPicture('map_raid_debris');
  for (let i = 0; i < count; i++) {
    const piece = sheet
      ? scene.add.image(x, feet - 8, 'map_raid_debris', rng.between(0, 5))
      : scene.add.image(x, feet - 8, CHUNK_TEXTURE).setTint(rng.pick([...COLOURS.debris])).setScale(rng.realInRange(1, 2));
    piece.setDepth(stage.depthAt(feet + 3)).setAngle(rng.between(0, 359));
    const dx = rng.realInRange(-26, 26);
    const land = feet + rng.realInRange(-4, 6);
    const peak = feet - 8 - rng.realInRange(10, 24);
    const ms = rng.between(450, 700);
    scene.tweens.add({ targets: piece, x: x + dx, angle: piece.angle + rng.between(-360, 360), duration: ms, ease: 'Linear' });
    scene.tweens.add({
      targets: piece,
      y: peak,
      duration: ms * 0.45,
      ease: 'Quad.easeOut',
      onComplete: () => scene.tweens.add({ targets: piece, y: land, duration: ms * 0.55, ease: 'Quad.easeIn', onComplete: () => fadeOut(scene, piece, 900, 600) }),
    });
  }
}

/** Sparks go up from the wreck. */
function embers(stage: RaidStage, rng: Phaser.Math.RandomDataGenerator, count: number): void {
  const { scene, x, feet } = stage;
  for (let i = 0; i < count; i++) {
    const spark = scene.add.image(x + rng.realInRange(-12, 12), feet - rng.realInRange(2, 10), SPARK_TEXTURE)
      .setTint(rng.pick([...COLOURS.ember])).setBlendMode(Phaser.BlendModes.ADD).setDepth(stage.depthAt(feet + 4));
    scene.tweens.add({
      targets: spark,
      y: spark.y - rng.realInRange(14, 30),
      x: spark.x + rng.realInRange(-6, 6),
      alpha: { from: 1, to: 0 },
      duration: rng.between(700, 1300),
      delay: rng.between(0, 900),
      onComplete: () => spark.destroy(),
    });
  }
}

/** A column of smoke that leans with the wind and thins out. */
function smoke(stage: RaidStage, rng: Phaser.Math.RandomDataGenerator, ms: number): void {
  const { scene, x, feet } = stage;
  const puffs = Math.round(ms / 110);
  for (let i = 0; i < puffs; i++) {
    const puff = scene.add.image(x + rng.realInRange(-6, 6), feet - 6, PUFF_TEXTURE).setTint(COLOURS.smoke).setAlpha(0).setScale(0.8).setDepth(stage.depthAt(feet + 5));
    scene.tweens.add({
      targets: puff,
      y: feet - 6 - rng.realInRange(24, 40),
      x: puff.x + rng.realInRange(4, 14),
      scale: rng.realInRange(2, 3),
      alpha: { from: 0.55, to: 0 },
      duration: rng.between(1100, 1600),
      delay: i * 110,
      ease: 'Sine.easeOut',
      onComplete: () => puff.destroy(),
    });
  }
}

/** People run out of it in every direction, then are gone. */
function flee(stage: RaidStage, rng: Phaser.Math.RandomDataGenerator, count: number): void {
  const { scene, x, feet, show } = stage;
  const v = show.villager;
  const sheet = stage.hasPicture('map_villager_flee');
  for (let i = 0; i < count; i++) {
    // Mostly sideways and down the screen, away from the hydra's bulk.
    const angle = rng.realInRange(-0.6, 0.6) + (rng.frac() < 0.5 ? 0 : Math.PI);
    const reach = (v.speed * v.runMs) / 1000;
    const person = sheet
      ? scene.add.sprite(x + rng.realInRange(-6, 6), feet, 'map_villager_flee', 0)
      : scene.add.image(x + rng.realInRange(-6, 6), feet, PERSON_TEXTURE).setTint(rng.pick([...COLOURS.people]));
    person.setOrigin(0.5, 1).setFlipX(Math.cos(angle) < 0).setDepth(stage.depthAt(feet + 1));
    const toX = person.x + Math.cos(angle) * reach;
    const toY = person.y + Math.abs(Math.sin(angle)) * reach * 0.4 + rng.realInRange(0, 6);
    const delay = rng.between(0, 250);
    scene.tweens.add({
      targets: person,
      x: toX,
      duration: v.runMs,
      delay,
      onUpdate: () => person.setDepth(stage.depthAt(person.y + 1)),
    });
    scene.tweens.add({ targets: person, y: toY, duration: v.runMs, delay });
    // A hop each step (and a frame of the run, when it has a picture).
    let step = 0;
    scene.time.addEvent({
      delay: 90,
      startAt: 0,
      repeat: Math.floor((v.runMs + delay) / 90),
      callback: () => {
        if (!person.active) return; // The fade can finish between two steps.
        step += 1;
        person.y -= step % 2 === 0 ? v.hop : -v.hop;
        if (sheet && person instanceof Phaser.GameObjects.Sprite) person.setFrame(step % 4);
      },
    });
    fadeOut(scene, person, v.runMs + delay - 300, 300);
  }
}

function fadeOut(scene: Phaser.Scene, target: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, delay: number, ms: number): void {
  scene.tweens.add({ targets: target, alpha: 0, delay, duration: ms, onComplete: () => target.destroy() });
}

function makeTextures(scene: Phaser.Scene): void {
  const make = (key: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): void => {
    if (scene.textures.exists(key)) return;
    const texture = scene.textures.createCanvas(key, width, height)!;
    draw(texture.context);
    texture.refresh();
    useDensity(texture, HD_DENSITY);
  };
  // A soft round puff of dust or smoke (tinted).
  make(PUFF_TEXTURE, 12, 12, (c) => {
    const g = c.createRadialGradient(6, 6, 0, 6, 6, 6);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 12, 12);
  });
  // A bit of thatch or timber (tinted).
  make(CHUNK_TEXTURE, 6, 4, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 1, 6, 2);
    c.fillRect(1, 0, 3, 1);
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(0, 3, 5, 1);
  });
  // A spark, a bubble.
  make(SPARK_TEXTURE, 2, 2, (c) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 2, 2);
  });
  // A tiny running person, side on (tinted: the coat; outline and skin stay as they are): head, coat, legs apart, arms up.
  make(PERSON_TEXTURE, 10, 16, (c) => {
    const rows = [
      '....oo....',
      '...osso...',
      '.o.osso.o.',
      '.so.oo.os.',
      '..oowwoo..',
      '...owwo...',
      '...owwo...',
      '...owwo...',
      '...owwo...',
      '..owwwwo..',
      '..ow..wo..',
      '.ow....wo.',
      '.ow....wo.',
      'ow......wo',
      'oo......oo',
      '..........',
    ];
    const colours: Record<string, string> = { o: '#2a2420', s: '#e8c8a8', w: '#ffffff' };
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const fill = colours[ch];
      if (!fill) return;
      c.fillStyle = fill;
      c.fillRect(x, y, 1, 1);
    }));
  });
}
