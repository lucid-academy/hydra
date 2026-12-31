// Test and debug parameters read from the page URL:
//   ?seed=123     replay the same run
//   ?scene=title  jump straight to a scene
//   ?debug=1      show the debug overlay
//   ?group=patrol with ?scene=battle: which enemy group to fight
//   ?hp=5         with ?scene=battle: start the test battle with this much body HP (to see a defeat quickly)
//   ?allies=3     with ?scene=battle: the test battle is the battle for the lair, with this many Broodlings
//   ?speed=4      battles run this many times faster (for tests)
//   ?near=shrine  with ?scene=map: start next to the nearest object of that kind (shrine, passage, encounter, moisture, curio, chasm...),
//                 place or threshold (brineLake, saltPlug...), or marking shrine (mark)
//   ?vista=rootTangle  with ?scene=map: preview the first discovery of a land without changing exploration
//   ?reveal=1     show the whole underground map at the start (to look at what the generator made)
//   ?modifiers=wetYear,oldWorkings  run modifiers that shape the world (world.json runModifiers)
//   ?zoom=0.45    zoom of the map camera (with ?reveal=1, 0.45 shows the whole underground at once)
//   ?say=toadWelcome  with ?scene=map: show this dialogue (dialogues.json) at the start; with ?scene=battle, a
//                 Serpent's battle line (e.g. battleFires) is said when the battle starts
//   ?event=titheBox   with ?scene=map: an event site with this event (events.json) right next to the hydra
//   ?flags=hushedSongHeard,surveyChain  with ?scene=map: story flags set from the start (as if those steps were done)
//   ?conditions=warmed  with ?scene=map: conditions on the hydra from the start (world.json conditions), for 5 turns
//   ?alert=60     with ?scene=map: the Alert at the start (the Order hears of the stages it passes after End Turn)
//   ?units=patrol,messenger  with ?scene=map: the Order's people of these kinds 2–3 hexes from the hydra, in sight
//   ?ancestors=3  the lineage has already lost this many hydras (each with a mutation, slain by the Order), so the
//                 hydra is an heiress: with ?scene=map her map, ?scene=generation the screen after the last death,
//                 ?scene=book the Book of Lineages
//   ?eggs=3       with ?ancestors=: the eggs the last of them left (0: none, so the lineage dies out); 1 if not given
//   ?hidden=1     with ?ancestors=: Old Mother Toad has an egg of the lineage hidden
//   ?heads=strangler,lantern,tender  with ?scene=battle: the test battle's heads, by class (heads.json)
//   ?level=3      with ?scene=battle: the test battle's heads are this level
//   ?mutations=eelSpined,restless  with ?scene=map: the hydra has these mutations (mutations.json), as if gained
//   ?talents=song  with ?scene=map: the talent trees open at the start on that page (flesh or song); ?verses=stillWater,hum
//                 the hydra knows these verses, ?resonance=12 has this much Resonance and this many Bones, and has
//                 meditated deep enough for every ring
//   ?fraying=12   with ?scene=map: the song in the heads has filled the Fraying bar this far (obsessions come as
//                 thresholds pass); ?relics=tuningFork,brassEar she carries these relics (relics.json);
//                 ?obsessions=listensDown,hums her first heads have these obsessions (madness.json)
//   ?ults=1       ultimate skills (key E) can be used in battle
//   ?surface=1    with ?scene=map: the hydra starts up on the surface, on the first Passage (with ?near=, next to
//                 the nearest of that kind up there: flameShrine, castle, settlement, find...); with ?scene=battle:
//                 the test battle is fought up there, in mist
//   ?exposed=1    with ?surface=1: no mist under the hydra (with ?scene=battle: an Exposed battle)
//   ?raided=trampled  with ?surface=1: every village, mill and watchtower within 8 hexes of the hydra already raided
//                 so (trampled, drowned, emptied or spared; deeds.json raids)
//   ?night=1      with ?scene=map: the game starts on the first turn of the night
//   ?tutorial=1   on a test URL: the tutorial's guide and tips as to a new player (they are off on test URLs)
//   ?castle=2     with ?scene=battle: the test battle is that part of the castle's assault (castle.json parts, from 0;
//                 the last has the Eternal Flame); with ?scene=map: the castle's gate stands open and that many parts
//                 are taken (with ?surface=1&near=castle she starts at its walls)
//   ?depth=2      with ?scene=map: the hydra starts on that depth level (2 = level -2, GAME_DESIGN.md §5.1), where she
//                 comes down its stairs (with ?near=, next to the nearest of that kind down there, e.g. stairs)
//   ?worldEvent=tremor  with ?scene=map: that world event (worldEvents.json) happens a moment after the map opens,
//                 here, whatever its level (its warning skipped); ?worldEvent=warn:tremor: it is announced for the next
//                 turn instead; ?worldEvent=draw: one is drawn as at the start of a turn
//   ?terraces=1   a look to try: the ground of the underground map rises in terraces (only drawn, see mapGround.ts)
//   ?fonts=book   a look to try: the game's texts in the fonts it had before 2026-12-31, "Księga" (src/ui/fonts.ts
//                 FONT_SETS; read there, not here)
// A URL with any of these but seed, debug, speed, zoom, terraces, fonts and tutorial is a test: the saved game is neither loaded nor saved
// (testUrl). ?seed= alone picks the world of a lineage started from the title.

import { RAID_MARKS } from './sim/map/types';
import type { RaidMark } from './sim/map/types';
import { seedFromString } from './sim/rng';

export interface UrlParams {
  /** Seed from the URL, or null if none was given. */
  seed: number | null;
  /** Scene key to start in, or null for the normal flow. */
  scene: string | null;
  debug: boolean;
  /** Enemy group for a test battle, or null for the default. */
  group: string | null;
  /** Body HP at the start of a test battle, or null for full health. */
  hp: number | null;
  /** Broodlings in a test battle (the battle for the lair), or null for an ordinary battle. */
  allies: number | null;
  /** Battles run this many times faster, or null for normal speed. */
  speed: number | null;
  /** Start the map next to the nearest object of this kind, or null. */
  near: string | null;
  vista: string | null;
  /** Show the whole map at the start. */
  reveal: boolean;
  /** Run modifiers (ids from world.json runModifiers), in the order given. */
  modifiers: string[];
  /** Zoom of the map camera, or null for the usual one. */
  zoom: number | null;
  /** A dialogue to show at the start (or a Serpent's line for a test battle), or null. */
  say: string | null;
  /** An event to put next to the hydra at the start, or null. */
  event: string | null;
  /** Story flags set at the start. */
  flags: string[];
  /** Conditions on the hydra at the start (world.json conditions). */
  conditions: string[];
  /** The Alert at the start, or null for the usual. */
  alert: number | null;
  /** Kinds of the Order's units to put near the hydra at the start. */
  units: string[];
  /** Hydras of the lineage that have already died, or null. */
  ancestors: number | null;
  /** Eggs the last ancestor left, or null for the usual one. */
  eggs: number | null;
  /** The lineage has a hidden egg. */
  hidden: boolean;
  /** Head classes for a test battle, or with scene=map the hydra's heads (empty = the usual heads). */
  heads: string[];
  /** Level of the test battle's heads, or with scene=map of the hydra's heads (null = as they are). */
  level: number | null;
  /** With scene=map: mutations the hydra has (empty = her own). */
  mutations: string[];
  /** With scene=map: the talent trees open on this page at the start. */
  talents: 'flesh' | 'song' | null;
  /** With scene=map: verses she knows, and Resonance (and Bones) she has. */
  verses: string[];
  resonance: number | null;
  /** With scene=map: the Fraying bar (madness.json) and relics she carries. */
  fraying: number | null;
  relics: string[];
  obsessions: string[];
  /** Ultimate skills can be used in battle. */
  ults: boolean;
  /** Start on the surface. */
  surface: boolean;
  /** Start on this depth level (2 to 7), or null for level -1. */
  depth: number | null;
  /** The Hushed city is laid out from this plan (depths.json city.versions id), not one picked by the seed. */
  city: string | null;
  /** Start at nightfall. */
  night: boolean;
  /** On the surface, a windy day with the wind blowing this way (0 to 5, as HEX_DIRECTIONS), or null. */
  wind: number | null;
  /** On the surface, with no mist under her. */
  exposed: boolean;
  /** On the surface, the settlements near her already raided so (deeds.json raids), or null. */
  raided: RaidMark | null;
  /** With raided: the nearest raid is played out on the map (raidShow.json) instead of being there already. */
  raidShow: boolean;
  /** The castle's gate open and this many parts taken (a test battle: this part of the assault), or null. */
  castle: number | null;
  /** The terrace look on the underground map (only drawn; not a test, so the saved game plays with it). */
  terraces: boolean;
  /** The tutorial on a test URL (?tutorial=1): the guide and the tips as to a new player (otherwise off on test URLs). */
  tutorial: boolean;
  /** A world event (worldEvents.json) to happen when the map opens, 'draw' for one drawn as at a turn's start, or null. */
  worldEvent: string | null;
}

export function parseUrlParams(search: string): UrlParams {
  const params = new URLSearchParams(search);
  const seedText = params.get('seed');
  const scene = params.get('scene');
  const debug = params.get('debug');
  const group = params.get('group');
  /** A comma-separated list, without blanks or repeats. */
  const list = (name: string): string[] => [...new Set((params.get(name) ?? '').split(',').map((m) => m.trim()).filter((m) => m !== ''))];
  const positive = (name: string): number | null => {
    const value = Number(params.get(name) ?? '');
    return Number.isFinite(value) && value > 0 ? value : null;
  };
  return {
    seed: seedText !== null && seedText.trim() !== '' ? seedFromString(seedText) : null,
    scene: scene !== null && scene.trim() !== '' ? scene.trim() : null,
    debug: debug === '1' || debug === 'true',
    group: group !== null && group.trim() !== '' ? group.trim() : null,
    hp: positive('hp'),
    allies: positive('allies') === null ? null : Math.floor(positive('allies')!),
    speed: positive('speed'),
    near: params.get('near')?.trim() || null,
    vista: params.get('vista')?.trim() || null,
    reveal: params.get('reveal') === '1' || params.get('reveal') === 'true',
    modifiers: list('modifiers'),
    zoom: positive('zoom'),
    say: params.get('say')?.trim() || null,
    event: params.get('event')?.trim() || null,
    flags: list('flags'),
    conditions: list('conditions'),
    alert: positive('alert'),
    units: list('units'),
    ancestors: positive('ancestors') === null ? null : Math.floor(positive('ancestors')!),
    eggs: (params.get('eggs') ?? '').trim() !== '' && Number.isFinite(Number(params.get('eggs'))) && Number(params.get('eggs')) >= 0 ? Math.floor(Number(params.get('eggs'))) : null,
    hidden: params.get('hidden') === '1' || params.get('hidden') === 'true',
    heads: (params.get('heads') ?? '').split(',').map((h) => h.trim()).filter((h) => h !== ''),
    level: positive('level') === null ? null : Math.floor(positive('level')!),
    mutations: list('mutations'),
    talents: params.get('talents') === 'flesh' || params.get('talents') === 'song' ? (params.get('talents') as 'flesh' | 'song') : null,
    verses: list('verses'),
    resonance: positive('resonance') === null ? null : Math.floor(positive('resonance')!),
    fraying: positive('fraying'),
    relics: list('relics'),
    obsessions: list('obsessions'),
    ults: params.get('ults') === '1' || params.get('ults') === 'true',
    surface: params.get('surface') === '1' || params.get('surface') === 'true',
    depth: Number.isInteger(Number(params.get('depth'))) && Number(params.get('depth')) >= 2 && Number(params.get('depth')) <= 7 ? Number(params.get('depth')) : null,
    city: (params.get('city') ?? '').trim() || null,
    night: params.get('night') === '1' || params.get('night') === 'true',
    wind: /^[0-5]$/.test(params.get('wind') ?? '') ? Number(params.get('wind')) : null,
    exposed: params.get('exposed') === '1' || params.get('exposed') === 'true',
    raidShow: params.get('raidShow') === '1',
    raided: (RAID_MARKS as readonly string[]).includes(params.get('raided') ?? '') ? (params.get('raided') as RaidMark) : null,
    castle: (params.get('castle') ?? '').trim() !== '' && Number.isInteger(Number(params.get('castle'))) && Number(params.get('castle')) >= 0 ? Number(params.get('castle')) : null,
    terraces: params.get('terraces') === '1' || params.get('terraces') === 'true',
    tutorial: params.get('tutorial') === '1' || params.get('tutorial') === 'true',
    worldEvent: (params.get('worldEvent') ?? '').trim() || null,
  };
}

/**
 * A test URL: it starts somewhere other than the title, or changes the run. Such a game is played without touching
 * the saved one: nothing is loaded and nothing is saved.
 */
export function testUrl(params: UrlParams): boolean {
  return (
    (params.scene !== null && params.scene !== 'title') ||
    params.near !== null ||
    params.vista !== null ||
    params.event !== null ||
    params.say !== null ||
    params.flags.length > 0 ||
    params.conditions.length > 0 ||
    params.alert !== null ||
    params.units.length > 0 ||
    params.reveal ||
    params.modifiers.length > 0 ||
    params.group !== null ||
    params.hp !== null ||
    params.allies !== null ||
    params.ancestors !== null ||
    params.eggs !== null ||
    params.hidden ||
    params.heads.length > 0 ||
    params.level !== null ||
    params.mutations.length > 0 ||
    params.talents !== null ||
    params.verses.length > 0 ||
    params.resonance !== null ||
    params.fraying !== null ||
    params.relics.length > 0 ||
    params.obsessions.length > 0 ||
    params.ults ||
    params.surface ||
    params.depth !== null ||
    params.city !== null ||
    params.night ||
    params.wind !== null ||
    params.exposed ||
    params.raided !== null ||
    params.castle !== null ||
    params.worldEvent !== null
  );
}
