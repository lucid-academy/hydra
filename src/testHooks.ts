// A tiny window.__hydra object for automated screenshots and smoke tests:
// which scenes have finished drawing, and where on screen the map's clickable hexes are.

export interface ScreenPoint {
  x: number;
  y: number;
  /** Movement points needed to get there. */
  cost: number;
  /** There is an encounter on this hex: walking there starts a battle. */
  encounter: boolean;
  /** Kind of object on this hex (shrine, muck...), or null. */
  object: string | null;
  /** For a place or a threshold: its id (brineLake, saltPlug...). */
  id: string | null;
  /** How many hexes not seen yet would be within sight from there. */
  unexploredNear: number;
}

/** A known closed threshold, or the place the hydra stands on: tapping it opens its panel. */
export interface InspectablePoint {
  x: number;
  y: number;
  object: string;
  id: string;
  /** Hexes from the hydra. */
  distance: number;
}

declare global {
  interface Window {
    __hydra?: {
      readyScenes: string[];
      /** Screen positions (in game pixels, 640×360) of hexes the hydra can reach now. */
      reachableOnScreen?: () => ScreenPoint[];
      /** Screen positions (in game pixels) of thresholds and places a tap would open. */
      inspectableOnScreen?: () => InspectablePoint[];
      /** The map is still showing a move (the hydra walking, the view following it): taps now may land elsewhere. */
      mapBusy?: () => boolean;
      /** With ?raided=...&raidShow=1: plays out the raid waiting (mapRaid.ts); false if none could start. */
      playRaidShow?: () => boolean;
      /** How much the map scene draws: game objects in it, those shown, and those the camera skips as off screen. */
      /** The surface mist as drawn: misty hexes, wisps over them, marshy hexes under lasting mist. */
      mapMist?: () => { hexes: number; wisps: number; marsh: number };
      mapLoad?: () => { objects: number; shown: number; offScreen: number };
      /** The full-screen illustration currently playing, after any intervening biome vista ("world:<id>" for a world event). */
      illustratedEvent?: () => string | null;
      /** The tutorial's guide: the page open (from 0), or null when it is closed. */
      guidePage?: () => number | null;
      /** The tutorial's guide is playing a flight to the HUD. */
      guideBusy?: () => boolean;
      /** The tutorial's tip on screen (its id), or null. */
      tip?: () => string | null;
      /** The world-event card on screen: its title and whether it is a warning ("Next turn"); null when none. */
      worldEventCard?: () => { title: string; warning: boolean } | null;
      /** The open place or threshold panel: where its buttons are (game pixels), or null when none is open. */
      placePanel?: () => { leave: { x: number; y: number } | null; actions: Array<{ id: string; x: number; y: number; enabled: boolean }> } | null;
      /** The dialogue on screen: its id, the line shown, and where its answers are (game pixels); null when none. */
      dialogue?: () => { id: string; line: number; typing: boolean; choices: Array<{ x: number; y: number }> } | null;
      /** Short summary of the current battle; positions in game pixels (640×360). */
      battleSummary?: () => {
        tick: number;
        outcome: string | null;
        paused: boolean;
        enemies: Array<{ id: number; typeId: string; x: number; y: number }>;
        heads: Array<{ id: string; classId: string; x: number; y: number }>;
        /** Ids of the heads the player has picked. */
        selected: string[];
        /** Middle of each head card on screen. */
        cards: Array<{ id: string; x: number; y: number }>;
        /** Enemy each head was ordered to attack (null = none). */
        orders: Record<string, number | null>;
        clouds: number;
        combos: string[];
        /** Broodlings on the board (the battle for the lair). */
        allies: number;
        /** The Eternal Flame (the castle's last battle; a tap on it sends the body to lie down by it); null elsewhere. */
        flame: { x: number; y: number; strength: number; out: boolean } | null;
      };
      /** The music: the track the place asks for, the one playing, and the tracks made so far (in the sound cache). */
      music?: () => { wanted: string | null; playing: string | null; made: string[]; silent: boolean; heartbeat: boolean };
      /** Buttons on the screen now (the title, the generation screen, the Book of Lineages), by name: where they are (game pixels). */
      buttons?: () => Record<string, { x: number; y: number }>;
      /** Short summary of the current run. */
      runSummary?: () => {
        /** The hydra's name, her generation, and the mutations she carries. */
        hydraName: string;
        generation: number;
        mutations: string[];
        turn: number;
        muck: number;
        moisture: number;
        bones: number;
        alert: number;
        inBattle: boolean;
        /** Standing at a shrine, waiting for Accept or Refuse. */
        atShrine: boolean;
        /** A place's or threshold's panel is open. */
        atPlace: boolean;
        /** An event's panel is open. */
        atEvent: boolean;
        /** A dialogue is on screen. */
        talking: boolean;
        /** Story flags set, and dialogues and events seen so far. */
        flags: string[];
        storySeen: string[];
        blessings: number;
        explored: number;
        /** Ids of the conditions on the hydra. */
        conditions: string[];
        /** Echoes heard and draughts felt so far. */
        echoes: number;
        draughts: number;
        /** The Order's act and stages, and its people on the map by kind. */
        act: number;
        stages: string[];
        orderUnits: string[];
        /** Eggs in the lair, Broodlings guarding it, scouts out. */
        eggs: number;
        defenders: number;
        scouts: number;
        /** The heads: class, level and experience. */
        heads: Array<{ classId: string; level: number; xp: number }>;
      };
    };
  }
}

function hooks(): NonNullable<Window['__hydra']> {
  window.__hydra ??= { readyScenes: [] };
  return window.__hydra;
}

export function markReady(sceneKey: string): void {
  hooks().readyScenes.push(sceneKey);
}

export function exposeReachable(probe: () => ScreenPoint[]): void {
  hooks().reachableOnScreen = probe;
}

export function exposeInspectable(probe: () => InspectablePoint[]): void {
  hooks().inspectableOnScreen = probe;
}

export function exposeMapLoad(probe: () => { objects: number; shown: number; offScreen: number }): void {
  hooks().mapLoad = probe;
}

export function exposeMapMist(probe: () => { hexes: number; wisps: number; marsh: number }): void {
  hooks().mapMist = probe;
}

export function exposeRaidShow(probe: () => boolean): void {
  hooks().playRaidShow = probe;
}

export function exposeMapBusy(probe: () => boolean): void {
  hooks().mapBusy = probe;
}

export function exposeRunSummary(summary: NonNullable<Window['__hydra']>['runSummary']): void {
  hooks().runSummary = summary;
}

export function exposeBattleSummary(summary: NonNullable<Window['__hydra']>['battleSummary']): void {
  hooks().battleSummary = summary;
}

export function exposePlacePanel(probe: NonNullable<Window['__hydra']>['placePanel']): void {
  hooks().placePanel = probe;
}

export function exposeIllustratedEvent(probe: NonNullable<Window['__hydra']>['illustratedEvent']): void {
  hooks().illustratedEvent = probe;
}

export function exposeTutorial(guidePage: () => number | null, tip: () => string | null, guideBusy: () => boolean): void {
  hooks().guidePage = guidePage;
  hooks().guideBusy = guideBusy;
  hooks().tip = tip;
}

export function exposeWorldEventCard(probe: NonNullable<Window['__hydra']>['worldEventCard']): void {
  hooks().worldEventCard = probe;
}

export function exposeDialogue(probe: NonNullable<Window['__hydra']>['dialogue']): void {
  hooks().dialogue = probe;
}

export function exposeButtons(probe: NonNullable<Window['__hydra']>['buttons']): void {
  hooks().buttons = probe;
}

export function exposeMusic(probe: NonNullable<Window['__hydra']>['music']): void {
  hooks().music = probe;
}
