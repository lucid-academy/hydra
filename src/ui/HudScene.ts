// Map HUD drawn above the map: turn, moves, body, resources, the Alert bar, conditions, the minimap and the End Turn button,
// and at the bottom the hydra's name with the mutations she carries. Also shows short messages (finds, hints,
// thresholds, conditions, mutations, unlocks) and the shrine and place panels. On the surface: day or night, the
// Flame Shrines still burning, whether she is in mist, and the Exhale Mist button. When the hydra dies the map hands
// over to the generation screen.

import { stepKeyFor } from '../scenes/hexKeys';
import type { StepKey } from '../scenes/hexKeys';
import { levelName } from './levelNames';
import * as Phaser from 'phaser';
import { SCREEN } from '../scaling';
import { color, getContext } from '../scenes/context';
import { requireRun } from '../scenes/RunController';
import type { RunController } from '../scenes/RunController';
import { SceneKey } from '../scenes/sceneKeys';
import type { MapScene } from '../scenes/MapScene';
import { fitScreenCamera } from '../scenes/view';
import { hexKey } from '../sim/hex';
import { FONT, inCapitals } from './fonts';
import type { Hex } from '../sim/hex';
import type { Loot } from '../sim/map';
import {
  biomeRuleHere,
  canChooseEventOption,
  canDoPlaceAction,
  canStormCastle,
  castlePanelOpen,
  canExhale,
  canPlantSpores,
  isWaiting,
  depthNow,
  lowestLevel,
  canMeditate,
  canWait,
  canHatch,
  canHideEgg,
  canLayEgg,
  canOpenSealed,
  canUsePassage,
  canUseStairs,
  canWorkThreshold,
  hasMist,
  hiddenUnlessWithin,
  isNight,
  nextCastlePart,
  pendingEventRules,
  currentEventStage,
  pendingPlaceTile,
  pendingThreshold,
  shrinesBurning,
  shrinesToOpen,
  tileHere,
} from '../sim/turn';
import type { LairCheck } from '../sim/turn';
import type { EventOutcome } from '../sim/turn';
import type { RunEvent } from '../sim/turn';
import { playCue, playSound } from '../audio/SoundBoard';
import { ActionBar } from './ActionBar';
import { HeadCluster } from './HeadCluster';
import { HeadPage } from './HeadPage';
import { SEAL_ICONS, SealButton } from './seal';
import type { ActionId, ActionState } from './ActionBar';
import { Button } from './Button';
import { alertTrack, resourceIcon } from './metalwork';
import { GameMenu } from './GameMenu';
import { TestPanel } from './TestPanel';
import { lineages } from '../scenes/LineageKeeper';
import { onKeyDown } from './keys';
import { Minimap } from './Minimap';
import { barEnamel, grecaBand } from './frieze';
import { toggleFullscreen } from './fullscreen';
import { PlacePanel } from './PlacePanel';
import { eventArt } from './locationArt';
import { playEventScene } from './eventScene';
import { meetEvent } from './placesStore';
import { LookCard } from './LookCard';
import { codexBook } from './codexEntries';
import { loreFacts, noteInspected, rememberFlags } from './loreStore';
import { entriesFor, knownLines, knownName, newlyLearned, type LoreFacts } from '../sim/codex';
import type { PlacePanelView } from './PlacePanel';
import { ShrinePanel } from './ShrinePanel';
import { TalentScreen } from './TalentScreen';
import { SongBar } from './SongBar';
import type { CodexStart, CodexTabId } from '../scenes/PlacesScene';
import { SONG_DEATH, chainStatuses, frayingNow, liveObsessions, nextTip, verseReady } from '../sim/turn';
import { GuideCard, type AnchorPoints, type GuideLive } from './GuideCard';
import { TipCard } from './TipCard';
import { WorldEventCard } from './WorldEventCard';
import { markGuideSeen, markTipShown, resetTutorial, setTipsOn, tutorialForTest, tutorialSeen } from '../save/tutorialStore';
import { testUrl } from '../urlParams';
import { ACTION_BAR, sealCentre } from './ActionBar';
import { exposeIllustratedEvent, exposePlacePanel, exposeTutorial, exposeWorldEventCard } from '../testHooks';
import { fillText, mutationName, mutationWords } from './mutationText';

const BAR_HEIGHT = 16;
/** The band of gold frets under the top bar (Astra's greca), and where the bar with it ends. */
const BAND_HEIGHT = 4;
const BAR_BOTTOM = BAR_HEIGHT + BAND_HEIGHT;
/** The Menu seal at the left end of the top bar, and the menu over everything. */
const MENU_SEAL = { x: 12, y: 11, radius: 10 } as const;
/** The seal on the minimap's frame that zooms the map out and in (Near and Far views); angle: where on the frame. */
const VIEW_SEAL = { radius: 11, angle: -Math.PI / 4 } as const;
/** The heads stand at the left, as heroes do in Songs of Conquest (Piotr 2026-12-23: two thirds of the way up from the bottom edge): their group's middle is this far right of the minimap's middle, and this share of the screen's height from the top. */
const HEADS_ABOVE_MINIMAP = { dx: 10, fromTop: 1 / 3 } as const;
/** The line of the hydra's conditions starts right of the heads. */
const CONDITIONS_X = 164;
const MENU_DEPTH = 1000;
/** The world-event card: over the toasts (80), under the place panels (90) and the full-screen pictures (95). */
const WORLD_EVENT_CARD_DEPTH = 85;
/** The guide points at the middle seal of the arc. */
const ACTION_ORDER_MIDDLE = 2;
/** Action id of the one thing to do at a threshold (dig, or open it with a head). */
const WORK_THRESHOLD = '__work';
/** Action ids of an event's choices: this and the choice's index. */
const EVENT_CHOICE = '__event:';
/** Action ids of the ways to open a sealed threshold: this and the way's index. */
const SEALED_WAY = '__sealed:';
/** Action ids in the lair's panel. */
const LAIR = { flesh: '__lair:flesh', rest: '__lair:rest', lay: '__lair:lay', next: '__lair:next', defender: '__lair:defender', scout: '__lair:scout', hide: '__lair:hide' } as const;
/** Action id in a Passage's panel: up, or down. */
const PASSAGE = '__passage';
const STAIRS = '__stairs';
/** Action id in the castle's panel: storm its next part. */
const CASTLE_STORM = '__castle:storm';
const ALERT_BAR_WIDTH = 100;
/** Where each resource counter starts in the top bar. */
const RESOURCE_X = { muck: 228, moisture: 296, bones: 390 } as const;
const TOAST_MS = 2400;
/** Messages start below the line under the top bar (the land, or day and night on the surface) and the conditions. */
const TOAST_TOP = BAR_BOTTOM + 18;
/** Longer messages stay a little longer: this much per character on top of TOAST_MS. */
const TOAST_MS_PER_CHAR = 25;
/** Exhale Mist on the surface: top right, under the line on day and night (the seals fill the bottom right). */
const EXHALE_Y = 52;
/** The hydra's name and mutations at the bottom: between the minimap and the action bar. */
const NAME_X = 212;
const NAME_WIDTH = 186;
/** Keys of the action bar's buttons (End Turn is Enter). */
const ACTION_KEYS: Readonly<Record<string, ActionId>> = { ' ': 'goOn', w: 'wait', q: 'meditate', h: 'lair', c: 'find' };
/** Mutations: messages and the line at the bottom. */
const MUTATION_COLOR = '#c8b0f0';
/** The Song's messages. */
const SONG_COLOR = '#c9b8ff';
/** The talent trees' seal, right of the Menu's on the top bar. */
const TALENTS_SEAL = { x: 34, y: 11, radius: 10 } as const;
/** The tutorial: how often it looks whether a tip's moment has come, and the quiet after a tip before the next. */
const TUTORIAL_TICK_MS = 600;
const TIP_GAP_MS = 6000;
/** The guide waits this long after the map opens, so the land's card and Toad's welcome come first. */
const GUIDE_DELAY_MS = 1200;

export class HudScene extends Phaser.Scene {
  private run!: RunController;
  private info!: Phaser.GameObjects.Text;
  private alertFill!: Phaser.GameObjects.Rectangle;
  private alertValue!: Phaser.GameObjects.Text;
  /** Marks of the Alert stages on the bar (order.json), by stage id. */
  private alertMarks: Array<{ id: string; mark: Phaser.GameObjects.Rectangle }> = [];
  /** Go on, Wait, Meditate, Lair and Find, strung on the serpent beside End Turn. */
  private actionBar!: ActionBar;
  /** Can the turn end now (no battle, shrine or event waits for an answer)? */
  private endTurnReady = true;
  /** A row of small portraits, one per place for a head: her heads lit, burnt stumps charred, empty places grey. */
  private headCluster!: HeadCluster;
  private songBar!: SongBar;
  private headPage!: HeadPage;
  /** The talent trees, The Flesh and The Song (GAME_DESIGN.md §12.1); key T, the seal by the Menu, or the lair. */
  private talents!: TalentScreen;
  /** On the surface: Exhale Mist (key M), and a line on day or night, the flames and the mist. */
  private exhaleButton!: Button;
  private surfaceText!: Phaser.GameObjects.Text;
  /** Underground, in the same place: the land the hydra stands in and its rule in a few words, or that she is hidden. */
  private landText!: Phaser.GameObjects.Text;
  private minimap!: Minimap;
  /** Above the minimap: switches the map between the Near and Far views (GAME_DESIGN.md §5.9); key Z. */
  private viewButton!: SealButton;
  /** Hover hint of the small seals (Menu, zoom). */
  private sealHint!: Phaser.GameObjects.Text;
  /** The hydra's name, generation and mutations, at the bottom. */
  private nameText!: Phaser.GameObjects.Text;
  private shrinePanel!: ShrinePanel;
  private placePanel!: PlacePanel;
  /** The full-screen picture an illustrated event opens with, while it is up; which events have had theirs. */
  private eventScene: (() => void) | null = null;
  private eventScenesShown = new Set<string>();
  /** The world event whose picture is playing full screen now. */
  private worldEventOnScreen: string | null = null;
  private menu!: GameMenu;
  /** The test panel (balance.json testTools.panel), or null when it is turned off. */
  private testPanel: TestPanel | null = null;
  /** The tutorial (tutorial.json): the big guide card, and the tips during play. */
  private guide!: GuideCard;
  private tipCard!: TipCard;
  /** What the world does by itself at the start of a turn (worldEvents.json): its card at the bottom. */
  private worldEventCard!: WorldEventCard;
  private lastTipAt = 0;
  private openedAt = 0;
  /** A closer look at a hex (right click, or a finger held): the Codex's card. */
  private lookCard!: LookCard;
  /** What the Codex knew at the last check, to tell the player when an event or a flag taught it more. */
  private loreKnown: LoreFacts | null = null;
  /** The entry on the card of the last closer look. */
  private lookedAt: string | null = null;
  private conditionsText!: Phaser.GameObjects.Text;
  private resourceTexts!: Record<'muck' | 'moisture' | 'bones', Phaser.GameObjects.Text>;
  /** Messages on screen now, top to bottom, so new ones go below. */
  private toasts: Phaser.GameObjects.Text[] = [];
  /** What was said after the last action at a place, shown in its panel while the hydra stays there. */
  private placeResult: { at: string; text: string } | null = null;
  /** The egg looked at in the lair's panel (its place in the lair's list). */
  private selectedEgg = 0;

  constructor() {
    super(SceneKey.Hud);
  }

  create(): void {
    this.run = requireRun(this);
    fitScreenCamera(this);
    // On a test URL the tutorial is off and remembers nothing, unless the URL asks for it (?tutorial=1).
    if (testUrl(getContext(this).params)) tutorialForTest(getContext(this).params.tutorial);
    const { palette, text } = getContext(this).data;
    const { width, height } = SCREEN;
    const mono = { fontFamily: FONT.text, fontSize: '10px' };

    // Top bar. Interactive, so taps on it don't reach the map below.
    barEnamel(this, width, BAR_HEIGHT).setOrigin(0, 0).setPosition(0, 0).setInteractive();
    this.info = this.add.text(TALENTS_SEAL.x + TALENTS_SEAL.radius + 8, 3, '', { ...mono, color: '#d8e4d0' });
    grecaBand(this, 0, BAR_HEIGHT, width, BAND_HEIGHT);
    this.resourceTexts = Object.fromEntries(
      (['muck', 'moisture', 'bones'] as const).map((r) => {
        const x = RESOURCE_X[r];
        resourceIcon(this, r).setPosition(x + 2, BAR_HEIGHT / 2);
        return [r, this.add.text(x + 11, 3, '', { ...mono, color: '#ede2c9' })];
      }),
    ) as Record<'muck' | 'moisture' | 'bones', Phaser.GameObjects.Text>;

    const alertX = width - ALERT_BAR_WIDTH - 36;
    // The Alert bar in the seal style: a sunk enamel track in a gilt frame, an ember fill, gilt ticks for the stages.
    this.add.text(alertX - 5, 2, inCapitals(text.hud.alert), { fontFamily: FONT.title, fontSize: '10px', color: '#f3d58e' }).setOrigin(1, 0);
    alertTrack(this, ALERT_BAR_WIDTH, 8).setPosition(alertX + ALERT_BAR_WIDTH / 2, BAR_HEIGHT / 2);
    this.alertFill = this.add.rectangle(alertX + 1, 5, 0, 6, color(palette.order.orange)).setOrigin(0, 0);
    this.alertValue = this.add.text(alertX + ALERT_BAR_WIDTH + 4, 3, '', { ...mono, color: palette.order.gold });
    // Where the Order starts doing more (GAME_DESIGN.md §8): a notch on the bar for each stage.
    const { balance, order } = getContext(this).data;
    this.alertMarks = order.alertStages.map((stage) => {
      const share = (stage.at - balance.alert.min) / (balance.alert.max - balance.alert.min);
      const x = alertX + Math.min(ALERT_BAR_WIDTH - 1, Math.round(ALERT_BAR_WIDTH * share));
      return { id: stage.id, mark: this.add.rectangle(x, 3, 0.8, 10, color(palette.order.gold)).setOrigin(0.5, 0) };
    });

    const words = getContext(this).data.surface.texts;
    this.exhaleButton = new Button(
      this,
      width - 56,
      EXHALE_Y,
      words.exhaleMist,
      { width: 104, height: 24, brass: 'primary', fill: 0x101b1c, border: 0xa6804c, textColor: '#f6e6bd', fontSize: '10px' },
      () => (this.run.state.hydra.layer === 'surface' ? this.run.exhaleMist() : this.run.plantSpores()),
    );
    this.surfaceText = this.add.text(width - 6, BAR_BOTTOM + 2, '', { ...mono, fontSize: '9px', color: '#e8e0c0', backgroundColor: '#05090acc', padding: { x: 3, y: 1 } }).setOrigin(1, 0);
    this.landText = this.add.text(width - 6, BAR_BOTTOM + 2, '', { ...mono, fontSize: '9px', color: '#e8e0c0', backgroundColor: '#05090acc', padding: { x: 3, y: 1 } }).setOrigin(1, 0);
    const testTools = getContext(this).data.balance.testTools;
    if (testTools.panel) {
      this.run.testMoves = testTools.unlimitedMoves;
      if (this.run.testSettings.unlimitedMoves) this.run.setTestSwitch('unlimitedMoves', true);
      this.testPanel = new TestPanel(this, MENU_DEPTH - 4, {
        run: this.run,
        map: () => this.mapView(),
        toast: (message) => this.toast(message, '#d8c4f4'),
        seed: () => lineages(this).lineage()?.seed ?? getContext(this).seed,
        generation: () => this.run.state.generation,
        resetTutorial: {
          label: getContext(this).data.tutorial.texts.resetTips,
          press: () => {
            resetTutorial();
            this.toast(getContext(this).data.tutorial.texts.tipsReset, '#d8c4f4');
          },
        },
      });
    }
    onKeyDown(this, (event) => {
      // The test panel: F2 opens and closes it; while marking a spot for a note, the keys wait (Esc stops).
      if (this.testPanel?.isMarking) {
        if (event.key === 'Escape') this.testPanel.escape();
        return;
      }
      // The guide takes the keys while it is open.
      if (this.guide.visible) {
        this.guide.key(event.key);
        return;
      }
      if (event.key === 'F2' && this.testPanel) {
        event.preventDefault();
        this.testPanel.toggle();
        return;
      }
      if (event.key === 'Escape' && this.testPanel?.visible) {
        this.testPanel.close();
        return;
      }
      // The illustration handles its own dismissal. Escape must not also open the menu behind it.
      if (this.run.talking || !this.input.enabled || this.mapView()?.showingVista || this.eventScene) return;
      // The talent trees take the keys while they are open: Esc or T closes them.
      if (this.talents.visible) {
        if (event.key === 'Escape' || event.key === 't' || event.key === 'T') this.talents.close();
        return;
      }
      // The card of a closer look closes on any key.
      if (this.lookCard.visible) {
        this.lookCard.close();
        if (event.key === 'Escape') return;
      }
      // A head's page takes the keys while it is open: Esc closes it.
      if (this.headPage.visible) {
        if (event.key === 'Escape') this.headPage.close();
        return;
      }
      // Esc opens and closes the menu (with a panel open, it leaves the panel instead).
      if (event.key === 'Escape' && (this.menu.visible || !this.placePanel.visible)) {
        this.menu.toggle();
        return;
      }
      if (this.menu.visible) return;
      // Arrows and the number pad step the hydra a hex, as in Heroes; with Shift the arrows scroll the map instead.
      const step = this.placePanel.visible ? null : stepKeyFor(event.code);
      if (step) {
        event.preventDefault();
        const scroll = { e: [1, 0], w: [-1, 0], up: [0, -1], down: [0, 1] } as Partial<Record<StepKey, [number, number]>>;
        const by = scroll[step];
        if (event.shiftKey && by && event.code.startsWith('Arrow')) this.mapView()?.scrollStep(by[0], by[1]);
        else this.mapView()?.stepHydra(step);
        return;
      }
      if (event.key === 'Enter') this.pressAction('endTurn', this.actionStates().endTurn);
      const action = ACTION_KEYS[event.key.toLowerCase()];
      if (action && !this.placePanel.visible) this.pressAction(action, this.actionStates()[action]);
      if (event.key === 'z' || event.key === 'Z') this.mapView()?.toggleView();
      if ((event.key === 't' || event.key === 'T') && !this.placePanel.visible) this.openTalents();
      if (event.key === 'k' || event.key === 'K') this.openCodex();
      // The journal of quests (quests.json): the Codex's last tab.
      if (event.key === 'j' || event.key === 'J') this.openJournal();
      if ((event.key === 'g' || event.key === 'G') && !this.placePanel.visible) this.openGuide();
      if (event.key === 'f' || event.key === 'F') toggleFullscreen();
      // + and − zoom the map a step (= and _ too, the same keys without Shift).
      if (event.key === '+' || event.key === '=') this.mapView()?.zoomStep(1);
      if (event.key === '-' || event.key === '_') this.mapView()?.zoomStep(-1);
      if ((event.key === 'm' || event.key === 'M') && this.run.state.hydra.layer === 'surface' && !this.placePanel.visible) this.run.exhaleMist();
      if ((event.key === 'p' || event.key === 'P') && this.run.state.hydra.layer === 'underground' && !this.placePanel.visible) this.run.plantSpores();
      if (event.key === 'Escape' && this.placePanel.visible) this.run.leavePlace();
    });
    // The song in the heads, the prophecy and the relics (GAME_DESIGN.md §10.1, §10.2), below the top bar at the left.
    this.songBar = new SongBar(this, getContext(this).data, this.run.rules, 6, BAR_BOTTOM + 3, () => this.openJournal(this.run.state.story.questFollowed ?? undefined));
    this.conditionsText = this.add.text(CONDITIONS_X, BAR_BOTTOM + 2, '', { ...mono, fontSize: '9px', color: '#e0c890', backgroundColor: '#05090acc', padding: { x: 3, y: 1 } });

    this.minimap = new Minimap(this, 4, height - 4, this.run, getContext(this).data, (h) => this.lookAt(h));
    this.viewButton = new SealButton(
      this,
      // On the minimap's frame, at its upper right.
      this.minimap.left + this.minimap.radius + Math.cos(VIEW_SEAL.angle) * (this.minimap.radius - 3),
      this.minimap.top + this.minimap.radius + Math.sin(VIEW_SEAL.angle) * (this.minimap.radius - 3),
      VIEW_SEAL.radius,
      { key: 'ui_seal_zoomOut', draw: SEAL_ICONS.zoomOut },
      () => this.mapView()?.toggleView(),
      (over) => this.showSealHint(over ? this.viewHint() : null, this.viewButton),
    );
    this.shrinePanel = new ShrinePanel(this, getContext(this).data, () => this.run.acceptBlessing(), () => this.run.refuseBlessing());
    this.placePanel = new PlacePanel(
      this,
      (id) => {
        if (id === WORK_THRESHOLD) this.run.workThreshold();
        else if (id === PASSAGE) this.run.usePassage();
        else if (id === STAIRS) this.run.useStairs();
        else if (id === CASTLE_STORM) this.run.stormCastle();
        else if (id.startsWith('__lair:')) this.lairAction(id);
        else if (id.startsWith(SEALED_WAY)) this.run.openSealed(Number(id.slice(SEALED_WAY.length)));
        else if (id.startsWith(EVENT_CHOICE)) this.run.chooseEventOption(Number(id.slice(EVENT_CHOICE.length)));
        else this.run.doPlaceAction(id);
      },
      () => (this.run.state.pendingEvent ? this.run.closeEvent() : this.run.leavePlace()),
    );
    this.nameText = this.add
      .text(NAME_X, height - 6, '', { ...mono, fontSize: '9px', color: MUTATION_COLOR, backgroundColor: '#05090acc', padding: { x: 4, y: 1 }, align: 'center', wordWrap: { width: NAME_WIDTH } })
      .setOrigin(0.5, 1);
    this.toasts = [];
    this.placeResult = null;
    // A queued panel isn't clickable while a discovery or a dialogue covers the map.
    exposeIllustratedEvent(() => (this.eventScene ? (this.worldEventOnScreen ? `world:${this.worldEventOnScreen}` : this.run.state.pendingEvent?.eventId ?? null) : null));
    exposePlacePanel(() => (this.input.enabled && !this.run.talking && !this.mapView()?.showingVista && !this.eventScene && this.placePanel.visible ? this.placePanel.buttons : null));
    this.menu = new GameMenu(this, MENU_DEPTH, {
      seed: lineages(this).lineage()?.seed ?? getContext(this).seed,
      inBattle: false,
      view: { now: () => this.mapView()?.viewNow() ?? null, toggle: () => this.mapView()?.toggleView() },
      codex: { label: getContext(this).data.codex.texts.button, open: () => this.openCodex() },
      guide: {
        label: getContext(this).data.tutorial.texts.menuGuide,
        open: () => this.openGuide(),
        tipsLabel: () => (tutorialSeen().tipsOn ? getContext(this).data.tutorial.texts.tipsOn : getContext(this).data.tutorial.texts.tipsOff),
        toggleTips: () => {
          setTipsOn(!tutorialSeen().tipsOn);
          if (!tutorialSeen().tipsOn) this.tipCard.clear();
        },
      },
      test: this.testPanel ? { label: text.menu.testPanel, open: () => this.testPanel?.open() } : undefined,
      onQuit: () => {
        this.scene.stop(SceneKey.Dialogue);
        this.scene.stop(SceneKey.Map);
        this.scene.start(SceneKey.Title);
      },
    });
    const menuSeal: SealButton = new SealButton(this, MENU_SEAL.x, MENU_SEAL.y, MENU_SEAL.radius, { key: 'ui_seal_menu', draw: SEAL_ICONS.menu }, () => this.menu.open(), (over) =>
      this.showSealHint(over ? text.menu.button : null, menuSeal),
    );
    this.sealHint = this.add
      .text(0, 0, '', { fontFamily: FONT.text, fontSize: '9px', color: '#efe0c2', backgroundColor: '#05090add', padding: { x: 4, y: 2 } })
      .setVisible(false);

    this.lookCard = new LookCard(this, MENU_DEPTH - 1, () => this.openCodex(this.lookedAt ?? undefined));
    // Until any hydra has looked closer at anything, say how.
    // (Not while the tutorial's guide is still to come: it teaches the same.)
    if (loreFacts().inspected.size === 0 && (tutorialSeen().guide || !tutorialSeen().tipsOn)) {
      const words = getContext(this).data.codex.texts;
      this.time.delayedCall(2500, () => this.toast(this.sys.game.device.input.touch && !this.sys.game.device.os.desktop ? words.hintTouch : words.hint, '#9fe8d8'));
    }
    this.actionBar = new ActionBar(this, text.actions, (id, state) => this.pressAction(id, state));
    this.headPage = new HeadPage(this, getContext(this).data, MENU_DEPTH - 2);
    this.talents = new TalentScreen(this, getContext(this).data, this.run, MENU_DEPTH - 3);
    const talentsSeal: SealButton = new SealButton(this, TALENTS_SEAL.x, TALENTS_SEAL.y, TALENTS_SEAL.radius, { key: 'ui_seal_talents', draw: SEAL_ICONS.talents }, () => this.openTalents(), (over) =>
      this.showSealHint(over ? getContext(this).data.talents.texts['openButton']! : null, talentsSeal),
    );
    const headsCentre = {
      x: this.minimap.left + this.minimap.radius + HEADS_ABOVE_MINIMAP.dx,
      y: height * HEADS_ABOVE_MINIMAP.fromTop,
    };
    this.headCluster = new HeadCluster(this, getContext(this).data, headsCentre, (classId) => {
      if (this.menu.visible || this.run.talking) return;
      playCue(this, 'ui', 'head');
      this.headPage.open(classId, this.run.state.hydra.heads, this.run.state.hydra.scars, liveObsessions(this.run.state.hydra));
    });

    this.setUpTutorial();
    this.worldEventCard = new WorldEventCard(this, WORLD_EVENT_CARD_DEPTH, (h) => this.mapView()?.hexOnScreen(h) ?? null);

    const onChanged = (): void => this.refresh();
    const onZoomed = (): void => this.showView();
    const mapEvents = this.scene.get(SceneKey.Map).events;
    mapEvents.on('zoomed', onZoomed);
    mapEvents.on('journey', onChanged);
    const reportBreach = (message: string): void => this.toast(message, palette.order.orange);
    mapEvents.on('cinderBreakthrough', reportBreach);
    const onLook = (keys: string[]): void => this.lookCloser(keys);
    mapEvents.on('lookCloser', onLook);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      mapEvents.off('lookCloser', onLook);
      mapEvents.off('zoomed', onZoomed);
      mapEvents.off('journey', onChanged);
      mapEvents.off('cinderBreakthrough', reportBreach);
    });
    const onEvents = (events: RunEvent[]): void => this.announce(events);
    const onNotice = (id: 'outOfReach' | 'noWayThere' | 'journeyWaits'): void => this.toast(text.hud[id], '#c8c0b0');
    const onUnlocked = (ids: string[]): void => this.announceUnlocks(ids);
    this.run.on('changed', onChanged);
    this.run.on('settled', onChanged);
    this.run.on('events', onEvents);
    this.run.on('notice', onNotice);
    this.run.on('unlocked', onUnlocked);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.run.off('changed', onChanged);
      this.run.off('settled', onChanged);
      this.run.off('events', onEvents);
      this.run.off('notice', onNotice);
      this.run.off('unlocked', onUnlocked);
    });
    // The world's run modifiers, once per run.
    if (!this.run.modifiersShown) {
      this.run.modifiersShown = true;
      const { runModifiers } = getContext(this).data.world;
      for (const id of this.run.state.map.layout.modifiers) {
        const modifier = runModifiers[id as keyof typeof runModifiers];
        if (modifier && typeof modifier === 'object') this.toast(`${modifier.name}. ${modifier.text}`, '#e0c890');
      }
      // The Serpent's prophecy for this life (GAME_DESIGN.md §10.2).
      const prophecy = this.run.state.prophecy;
      const { prophecies } = getContext(this).data;
      const words = prophecy && !prophecy.fulfilled ? prophecies.prophecies[prophecy.id]?.words : undefined;
      if (words) this.toast(fillText(prophecies.texts['given']!, { words }), SONG_COLOR);
    }
    // Test URLs: the talent trees open at the start (?talents=flesh or song).
    const talentsPage = getContext(this).params.talents;
    if (talentsPage) this.time.delayedCall(400, () => this.talents.open(talentsPage));
    // What happened just before this screen opened, e.g. the Bones from the battle that just ended.
    this.announce(this.run.lastEvents);
    this.run.lastEvents = [];
    this.refresh();
  }

  /** Short messages for things worth noticing. */
  private announce(events: readonly RunEvent[]): void {
    const { text, palette, shrines, world } = getContext(this).data;
    const hint = '#a8c8d8';
    const talk = getContext(this).data.talents.texts;
    const { madness, relics, prophecies } = getContext(this).data;
    const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
    for (const event of events) {
      playCue(this, 'map', event.type);
      switch (event.type) {
        case 'collected': {
          const amount = `+${event.amount} ${event.resource === 'muck' ? text.hud.muck : text.hud.moisture}`;
          this.toast(event.rich ? `${text.hud.richDeposit} ${amount}` : amount, '#d8e4d0');
          break;
        }
        case 'remainsFound':
          this.toast(`${world.remains.lines[event.pool]?.[event.line] ?? ''} ${this.lootText(event.loot)}`.trim(), '#d8d0c0');
          break;
        case 'hoardTaken':
          this.toast(`${world.guardedHoard.text} ${this.lootText(event.loot)}`, '#d8d0c0');
          break;
        case 'battleWon':
          if (event.bones > 0) this.toast(`+${event.bones} ${text.hud.bones}`, '#d8d0c0');
          if (event.silenced) this.toast(text.hud.silenced, hint);
          break;
        case 'rested':
          this.toast(text.hud.rested, palette.underground.bioluminescence);
          break;
        case 'blessingAccepted':
          this.toast(shrines.blessings.find((b) => b.id === event.blessingId)?.name ?? event.blessingId, '#7fe0d6');
          break;
        case 'placeAction': {
          const action = world.places[event.placeId]?.actions?.find((a) => a.id === event.actionId);
          const said = [action?.result, this.lootText(event.gain)].filter((part) => part).join(' ');
          // While the hydra stays, its panel says it; carried away, a message does.
          if (this.run.state.pendingPlace && hexKey(this.run.state.pendingPlace) === hexKey(event.at)) this.placeResult = { at: hexKey(event.at), text: said };
          else if (said) this.toast(said, palette.underground.bioluminescence);
          break;
        }
        case 'landmarkSighted':
          this.toast(fill(text.hud.landmarkSighted, { name: world.places[event.placeId]?.name ?? event.placeId }), hint);
          break;
        case 'chasmSeen':
          this.toast(event.line, hint);
          break;
        case 'wormMet':
          if (event.eventId === null) this.toast(getContext(this).data.depths.cinderkin.letsYouBy, hint);
          break;
        case 'echoHeard': {
          const line = event.echo.placeId ? world.places[event.echo.placeId]?.echo : world.echoes[event.echo.biome];
          if (line) this.toast(line, hint);
          break;
        }
        case 'draughtFelt': {
          const line = world.thresholds[event.thresholdId]?.hint;
          if (line) this.toast(line, hint);
          break;
        }
        case 'thresholdFound': {
          const threshold = world.thresholds[event.thresholdId];
          if (threshold) this.toast(`${threshold.name}. ${threshold.text}`, '#e8e0d0');
          break;
        }
        case 'thresholdDug': {
          const threshold = world.thresholds[event.thresholdId];
          if (threshold && event.dug < event.needed) {
            this.toast(`${threshold.dig?.progress ?? ''} ${fill(text.place.digProgress, { dug: event.dug, needed: event.needed })}`.trim(), '#d8d0c0');
          }
          break;
        }
        case 'thresholdOpened':
          this.toast(fill(text.hud.thresholdOpened, { name: world.thresholds[event.thresholdId]?.name ?? event.thresholdId }), palette.underground.bioluminescence);
          break;
        case 'conditionStarted': {
          const condition = world.conditions[event.id];
          if (condition) this.toast(`${condition.name}. ${condition.text}`, '#e0c890');
          break;
        }
        case 'conditionEnded':
          this.toast(fill(text.hud.conditionEnded, { name: world.conditions[event.id]?.name ?? event.id }), '#e0c890');
          break;
        case 'tunnelBored':
          this.toast(fill(text.hud.tunnelBored, { direction: this.directionWord(this.run.state.hydra.position, event.at) }), palette.order.orange);
          break;
        case 'boreFailed':
          this.toast(text.hud.boreFailed, '#c8c0b0');
          break;
        case 'shaftOpened':
          this.toast(getContext(this).data.depths.texts.shaftOpened, palette.order.orange);
          break;
        case 'leadPlaced': {
          const title = this.run.rules.story.events.find((e) => e.id === event.eventId)?.title ?? event.eventId;
          this.toast(fill(text.hud.leadPlaced, { name: title, direction: this.directionWord(this.run.state.hydra.position, event.at) }), palette.underground.bioluminescence);
          break;
        }
        case 'leadLost':
          this.toast(text.hud.leadLost, '#c8c0b0');
          break;
        case 'questAdvanced': {
          // A quest chain moved (quests.json): begun, a step on (what to do now), or ended.
          const words = getContext(this).data.quests.texts;
          const status = chainStatuses(this.run.rules.quests, this.run.state.story.flags).find((c) => c.chain.id === event.chainId);
          if (!status) break;
          const quest = status.chain.title;
          const todo = status.open[0]?.todo;
          const desktop = this.sys.game.device.os.desktop;
          const message =
            event.state === 'ended' ? fill(words.finished, { quest }) : event.state === 'advanced' && todo ? fill(words.advanced, { quest, todo }) : fill(words.begun, { quest }) + (desktop ? ` (${words.keyHint})` : '');
          this.toast(message, '#e0c890');
          break;
        }
        case 'expeditionTurnedBack':
          this.toast(getContext(this).data.quests.texts.turnedBack, '#e0c890');
          break;
        case 'burned':
          this.toast(fill(text.hud.burned, { n: -event.amount }), palette.order.orange);
          break;
        case 'tunnelCooled':
          this.toast(text.hud.tunnelCooled, '#c8c0b0');
          break;
        case 'eggLaid':
          this.placeResult = { at: hexKey(this.run.state.map.lair), text: getContext(this).data.brood.texts.laid };
          break;
        case 'eggHidden':
          this.placeResult = { at: hexKey(this.run.state.map.lair), text: getContext(this).data.brood.texts.hidden };
          break;
        case 'hatchingStarted': {
          const index = this.run.state.lair.eggs.findIndex((e) => e.id === event.eggId);
          const turns = this.run.rules.brood.hatchTurns;
          this.placeResult = { at: hexKey(this.run.state.map.lair), text: fill(getContext(this).data.brood.texts.hatchingStarted, { n: index + 1, turns }) };
          break;
        }
        case 'hatched': {
          const words = getContext(this).data.brood.texts;
          this.toast(event.role === 'scout' ? words.hatchedScout : words.hatched, palette.underground.bioluminescence);
          break;
        }
        case 'scoutKilled':
          this.toast(getContext(this).data.brood.texts.scoutKilled, palette.order.orange);
          break;
        case 'eggsBroken':
          this.toast(fill(getContext(this).data.brood.texts.eggsBroken, { n: event.count }), palette.order.orange);
          break;
        case 'expeditionSent': {
          const { order } = getContext(this).data;
          this.toast(event.kind === 'greatBurning' ? order.greatBurning.sent : order.expeditions.sent, palette.order.orange);
          break;
        }
        case 'lairRaided': {
          const { siege } = getContext(this).data.order;
          this.toast(event.killed === 'defender' ? siege.killedDefender : siege.brokeEgg, palette.order.orange);
          break;
        }
        case 'actBegins':
          this.toast(fill(getContext(this).data.order.greatBurning.beaten, { act: event.act }), palette.order.fire);
          break;
        case 'orderArrived':
          if (event.kind === 'patrol' && this.run.state.order.units.find((u) => u.id === event.unitId)?.layer === 'surface') this.announceSurface(event);
          else if (event.kind === 'patrol') this.toast(getContext(this).data.order.patrols.arrived, palette.order.gold);
          break;
        case 'raidStreak':
          this.toast(fill(text.hud.raidStreak, { n: event.count, bones: event.bones, muck: event.muck, moves: event.movement }), palette.order.orange);
          break;
        case 'messengerSent':
          this.toast(getContext(this).data.order.messengers.sent, palette.order.gold);
          break;
        case 'messengerEscaped':
          this.toast(`${getContext(this).data.order.messengers.escaped} ${fill(text.hud.messengerEscaped, { n: event.alert })}`, palette.order.orange);
          break;
        case 'messengerEaten': {
          const line = getContext(this).data.order.messengers.eatenLines[event.line] ?? '';
          this.toast(`${line} ${fill(text.hud.messengerEaten, { bones: event.bones, alert: event.alert > 0 ? `+${event.alert}` : event.alert })}`.trim(), '#d8d0c0');
          break;
        }
        case 'alertStage': {
          const stage = getContext(this).data.order.alertStages.find((s) => s.id === event.stageId);
          if (stage) this.toast(stage.text, palette.order.orange);
          break;
        }
        case 'waited':
          this.toast(text.actions.waited, palette.underground.bioluminescence);
          break;
        case 'meditated':
          // In a place of silence there is nothing to hear (GAME_DESIGN.md §10.1): she only rests.
          if (event.silent) this.toast(`${text.actions.meditated} ${madness.texts['silentMeditation'] ?? ''}`.trim(), palette.mist);
          else this.toast(event.heard ? text.actions.meditated : `${text.actions.meditated} ${text.actions.silent}`, palette.mist);
          if (verseReady(this.run.state, this.run.rules)) this.toast(talk['verseReady']!, SONG_COLOR);
          break;
        case 'evolved':
          this.toast(fill(talk['evolved']!, { name: mutationName(getContext(this).data, event.formId) }), '#ff8a9c');
          break;
        case 'verseLearned': {
          const verse = this.verseWords(event.verseId);
          this.toast(`${fill(talk['verseLearned']!, { name: verse?.name ?? event.verseId })} “${verse?.serpent ?? ''}”`, SONG_COLOR);
          break;
        }
        case 'resonanceGained':
          this.toast(fill(talk['resonanceGained']!, { n: event.amount }), SONG_COLOR);
          break;
        case 'wrongSong':
        case 'blissFelt':
        case 'lullabySung':
        case 'serpentAnswered':
        case 'songLinesShown':
        case 'chrysalisWoke':
        case 'dug':
          this.toast(talk[event.type]!, event.type === 'wrongSong' ? '#9fe6c0' : event.type === 'chrysalisWoke' || event.type === 'dug' ? '#ff8a9c' : SONG_COLOR);
          break;
        case 'headLevelled':
          this.toast(fill(text.hud.headLevelled, { name: event.name, level: event.level }), palette.underground.bioluminescence);
          break;
        case 'titheTaken': {
          const { tithe } = getContext(this).data.order;
          const list = this.lootText(event).replace(/\+/g, '') || tithe.nothing;
          this.toast(`${fill(tithe.taken, { list })} ${tithe.receipt}`, palette.order.gold);
          break;
        }
        case 'frayingChanged':
          this.toast(event.amount > 0 ? fill(madness.texts['rose']!, { n: event.amount }) : fill(madness.texts['fell']!, { n: -event.amount }), SONG_COLOR);
          break;
        case 'obsessionCaught': {
          const o = madness.obsessions[event.obsessionId];
          this.toast(fill(madness.texts['obsessed']!, { obsession: o?.name ?? event.obsessionId, text: fill(o?.text ?? '', { head: event.headName }) }), '#d06cff');
          break;
        }
        case 'obsessionsCalmed':
          this.toast(madness.texts['calmed']!, SONG_COLOR);
          break;
        case 'obsessionEased':
          this.toast(fill(madness.texts['eased']!, { head: event.headName, obsession: madness.obsessions[event.obsessionId]?.name ?? event.obsessionId }), SONG_COLOR);
          break;
        case 'frayingFull':
          this.toast(fill(madness.texts['full']!, { name: madness.lost.name, does: madness.lost.does, turns: event.turnsLeft ?? '∞' }), '#d06cff');
          break;
        case 'songPulls':
          this.toast(event.turnsLeft <= 1 ? madness.texts['lastTurn']! : fill(madness.texts['pulls']!, { turns: event.turnsLeft }), '#d06cff');
          break;
        case 'songLoosened':
          this.toast(madness.texts['loosened']!, SONG_COLOR);
          break;
        case 'relicFound': {
          const r = relics.relics[event.relicId];
          this.toast(fill(relics.texts['found']!, { name: r?.name ?? event.relicId, text: r?.text ?? '' }), '#e0c890');
          break;
        }
        case 'relicLeft':
          this.toast(fill(relics.texts['noRoom']!, { name: relics.relics[event.relicId]?.name ?? event.relicId }), '#c8c0b0');
          break;
        case 'relicSetComplete': {
          const set = relics.sets[event.setId];
          this.toast(fill(relics.texts['setComplete']!, { name: set?.name ?? event.setId, text: set?.text ?? '' }), '#e0c890');
          break;
        }
        case 'prophecyFulfilled':
          this.toast(fill(prophecies.texts['fulfilled']!, { mutation: mutationName(getContext(this).data, event.mutationId) }), '#f3d58e');
          break;
        case 'hydraDied':
          if (this.run.state.deathCause?.groupId === SONG_DEATH) this.toast(madness.texts['followed']!, '#d06cff');
          break;
        case 'mutationGained': {
          const data = getContext(this).data;
          this.toast(fillText(text.lineages.mutationGained, { name: mutationName(data, event.id), text: mutationWords(data, event.id) }), MUTATION_COLOR);
          break;
        }
        case 'worldEventWarned':
        case 'worldEventHappened':
        case 'worldEventEnded':
        case 'worldEventFizzled':
          this.announceWorldEvent(event);
          break;
        default:
          this.announceSurface(event);
          break;
      }
    }
  }

  /**
   * The world did something by itself (worldEvents.json): announced or happening, on the card at the bottom with a
   * head's line; what it left wearing off, or one that came to nothing, as a short message.
   */
  private announceWorldEvent(event: Extract<RunEvent, { type: 'worldEventWarned' | 'worldEventHappened' | 'worldEventEnded' | 'worldEventFizzled' }>): void {
    const rule = this.run.rules.worldEvents.events.find((e) => e.id === event.id);
    if (!rule) return;
    const words = getContext(this).data.worldEvents.texts;
    const line = this.run.testSettings.quietHeads ? null : 'line' in event ? event.line : null;
    switch (event.type) {
      case 'worldEventWarned':
        this.worldEventCard.show({ title: rule.name, text: rule.warning?.text ?? rule.text, tag: words.warned, line, hexes: spotsOf(event) });
        if (rule.warning?.sound) playSound(this, rule.warning.sound);
        break;
      case 'worldEventHappened': {
        const card = { title: rule.name, text: event.hit && rule.hitText ? rule.hitText : rule.text, tag: null, line, hexes: spotsOf(event) };
        if (rule.sound) playSound(this, rule.sound);
        if (!this.playWorldEventScene(rule.id, rule.picture, rule.name, () => this.worldEventCard.show(card))) this.worldEventCard.show(card);
        break;
      }
      case 'worldEventEnded':
        if (rule.endText) this.toast(rule.endText, '#a8c8d8');
        break;
      case 'worldEventFizzled':
        this.toast(rule.fizzleText ?? words.fizzled, '#c8c0b0');
        break;
    }
  }

  /**
   * A world event with its own picture (worldEvents.json `picture`, Astra's pack 12) opens full screen like an
   * illustrated event, with its living light from eventScenes.json, the first time it happens in this run; its card
   * comes after, and later times only the card (the test panel's Happen now shows it again). Not over a dialogue, a
   * vista or another scene. Automated browsers skip it unless the URL asks for it (?eventScene=1). False when it
   * doesn't play.
   */
  private playWorldEventScene(id: string, picture: string, name: string, then: () => void): boolean {
    const { manifest, eventScenes } = getContext(this).data;
    const shown = this.run.worldEventPicturesShown;
    // A picture not drawn yet is a blank placeholder: nothing to show.
    if (!manifest.images[picture]?.file || !this.textures.exists(picture) || shown.has(id)) return false;
    if (this.eventScene || this.run.talking || this.mapView()?.showingVista || !this.cameras.main.visible) return false;
    const forced = new URLSearchParams(window.location.search).get('eventScene') === '1';
    if (navigator.webdriver && !forced) return false;
    shown.add(id);
    // The picture needs the whole screen: the test panel (Happen now) steps aside.
    if (this.testPanel?.visible) this.testPanel.close();
    this.worldEventOnScreen = id;
    const motion = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.eventScene = playEventScene(this, eventScenes, { key: picture, name, added: null }, motion, () => {
      this.eventScene = null;
      this.worldEventOnScreen = null;
      then();
      this.refresh();
    });
    return true;
  }

  /** A verse's words from talents.json. */
  private verseWords(verseId: string): { name: string; serpent: string } | undefined {
    const { song } = getContext(this).data.talents;
    return [...song.strands.flatMap((s) => s.verses), ...song.dissonance.verses].find((v) => v.id === verseId);
  }

  /** The talent trees; on the map only, not while something else covers it. */
  private openTalents(page?: 'flesh' | 'song'): void {
    if (this.menu.visible || this.run.talking || this.headPage.visible) return;
    this.talents.open(page);
  }

  /** Messages of the surface (M4). */
  private announceSurface(event: RunEvent): void {
    const { surface, palette } = getContext(this).data;
    const words = surface.texts;
    const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
    const mist = palette.mist;
    switch (event.type) {
      case 'climbed':
        if (event.level !== undefined) {
          const { depths } = getContext(this).data;
          const said = event.down ? depths.texts.wentDown : depths.texts.wentUp;
          this.toast(fill(said, { name: levelName(depths, event.level) }), palette.underground.bioluminescence);
          break;
        }
        this.toast(event.layer === 'surface' ? words.climbedUp : words.wentDown, event.layer === 'surface' ? '#e8e0c0' : palette.underground.bioluminescence);
        break;
      case 'mistExhaled':
        this.toast(words.exhaled, mist);
        break;
      case 'exposed':
        this.toast(fill(words.exposed, { n: event.bodyHp }), palette.order.orange);
        break;
      case 'covered':
        this.toast(words.covered, mist);
        break;
      case 'nightFalls':
        this.toast(words.nightFalls, '#a8b8e0');
        break;
      case 'dayBreaks':
        this.toast(event.windy ? `${words.dayBreaks} ${words.windyDay}` : words.dayBreaks, '#e8e0c0');
        break;
      case 'findTaken': {
        const find = surface.finds[event.findId];
        if (find) this.toast(`${find.name}. ${find.text} ${this.lootText(event.loot)}`.trim(), '#d8d0c0');
        break;
      }
      case 'shrineOut':
        this.toast(event.left === 0 ? words.allShrinesOut : fill(words.shrineOut, { left: event.left }), mist);
        break;
      case 'relightSent':
        this.toast(words.relightSent, palette.order.gold);
        break;
      case 'shrineRelit':
        this.toast(words.shrineRelit, palette.order.orange);
        break;
      case 'sourceWoken':
        this.toast(words.sourceWoken, mist);
        break;
      case 'sourceDried':
        this.toast(words.sourceDried, palette.order.orange);
        break;
      case 'bellowsSent':
        this.toast(words.bellowsSent, palette.order.gold);
        break;
      case 'becameBog':
        this.toast(words.becameBog, mist);
        break;
      case 'sporesPlanted':
        this.toast(`${words.sporesPlanted} ${fill(words.sporesGrowing, { n: event.turns })}`, palette.underground.bioluminescence);
        break;
      case 'sporesFailed':
        this.toast(words.sporesNothingAbove, '#d8d0c0');
        break;
      case 'chimneyGrown':
        this.toast(words.chimneyGrown, palette.underground.bioluminescence);
        break;
      case 'castleReached': {
        // At the walls its panel says it all; from afar, a word on it.
        const castle = surface.places['castle'];
        if (castle && !castlePanelOpen(this.run.state)) this.toast(`${castle.name}. ${castle.text}`, palette.order.gold);
        break;
      }
      case 'castleOpened':
        this.toast(getContext(this).data.castle.texts.opened, palette.order.gold);
        break;
      case 'castleShut':
        this.toast(getContext(this).data.castle.texts.shutAgain, palette.order.orange);
        break;
      case 'castlePartWon': {
        const { castle } = getContext(this).data;
        const part = castle.parts.list.find((p) => p.id === event.partId);
        if (part && event.nextPartId !== null) this.toast(fill(castle.texts.partWon, { part: part.name }), mist);
        break;
      }
      case 'orderArrived': {
        if (event.kind !== 'patrol' || this.run.state.order.units.find((u) => u.id === event.unitId)?.layer !== 'surface') break;
        const where = this.homeName(event.at) ?? surface.places['castle']?.name ?? '';
        if (event.seen) this.toast(fill(words.patrolOut, { where }), palette.order.gold);
        break;
      }
      default:
        break;
    }
  }

  /** The name of the castle or camp a surface patrol set out from (it starts on the home's hex or next to it). */
  private homeName(at: Hex): string | null {
    const { surface } = this.run.state;
    const { places } = getContext(this).data.surface;
    const near = (h: Hex) => Math.abs(h.q - at.q) + Math.abs(h.r - at.r) + Math.abs(h.q + h.r - at.q - at.r) <= 2;
    if (near(surface.map.castle)) return places['castle']?.name ?? null;
    if (surface.map.camps.some(near)) return places['camp']?.name ?? null;
    return null;
  }

  /** Run modifiers unlocked for every lineage by what this hydra did. */
  private announceUnlocks(ids: readonly string[]): void {
    const { text, world } = getContext(this).data;
    for (const id of ids) {
      const modifier = world.runModifiers[id as keyof typeof world.runModifiers];
      if (modifier && typeof modifier === 'object') this.toast(fillText(text.lineages.unlocked, { name: modifier.name, text: modifier.text }), getContext(this).data.palette.order.gold);
    }
  }

  /** What an event's outcome did besides its words: "+12 Muck. Alert +4." (empty for nothing). */
  private effectsText(o: EventOutcome): string {
    const { text, heads, world } = getContext(this).data;
    const effects = text.event.effects;
    const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
    const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (all, name: string) => values[name] ?? all);
    const names = { muck: text.hud.muck, moisture: text.hud.moisture, bones: text.hud.bones } as const;
    const loot = (['muck', 'moisture', 'bones'] as const).filter((k) => o.loot[k] !== 0).map((k) => `${signed(o.loot[k])} ${names[k]}`);
    const parts = [
      loot.join(', '),
      o.alert !== 0 ? fill(effects.alert, { n: signed(o.alert) }) : '',
      o.bodyHp !== 0 ? fill(effects.bodyHp, { n: signed(o.bodyHp) }) : '',
      o.headsHp !== 0 ? fill(effects.headsHp, { n: signed(o.headsHp) }) : '',
      o.condition ? (world.conditions[o.condition.id]?.name ?? o.condition.id) : '',
      o.newHead ? fill(effects.newHead, { name: heads.classes[o.newHead]?.displayName ?? o.newHead }) : '',
      o.reveal > 0 ? effects.reveal : '',
      o.battle ? effects.battle : '',
      o.mutation ? fill(effects.mutation, { name: mutationName(getContext(this).data, o.mutation) }) : '',
      o.lead || o.pointTo ? effects.lead : '',
    ].filter((part) => part);
    return parts.map((part) => (/[.!?]$/.test(part) ? part : `${part}.`)).join(' ');
  }

  /** Which way `to` lies from `from` on the screen (north is up), as a word from text.json hud.directions. */
  private directionWord(from: Hex, to: Hex): string {
    const { directions } = getContext(this).data.text.hud;
    const x = to.q - from.q + (to.r - from.r) / 2;
    const y = ((to.r - from.r) * Math.sqrt(3)) / 2;
    const names = [directions.east, directions.southEast, directions.south, directions.southWest, directions.west, directions.northWest, directions.north, directions.northEast];
    return names[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8]!;
  }

  /** "+5 Muck, +3 Bones" (empty for no loot). */
  private lootText(loot: Loot): string {
    const { text } = getContext(this).data;
    const names = { muck: text.hud.muck, moisture: text.hud.moisture, bones: text.hud.bones } as const;
    return (['muck', 'moisture', 'bones'] as const)
      .filter((kind) => (loot[kind] ?? 0) > 0)
      .map((kind) => `+${loot[kind]} ${names[kind]}`)
      .join(', ');
  }

  // ------------------------------------------------------------ the Codex

  /** Flags known now: the world's, and the running life's story. */
  private flagsNow(): string[] {
    return [...lineages(this).profile.knowledge.flags, ...this.run.state.story.flags];
  }

  /** After a change: keeps flags that teach the Codex, and says when an event or a flag taught it something. */
  private checkLore(): void {
    const book = codexBook(getContext(this).data);
    rememberFlags(this.run.state.story.flags, book.flags);
    const now = loreFacts(this.flagsNow());
    const before = this.loreKnown;
    this.loreKnown = now;
    if (!before) return;
    const learned = newlyLearned(book.entries, before, now);
    if (learned.length === 0) return;
    const words = getContext(this).data.codex.texts;
    this.toast(words.learnedToast.replace('{name}', learned.map((e) => knownName(e, now)).join(', ')), '#9fe8d8');
  }

  /** A closer look at what a hex holds (MapScene lookCloser): note it in the Codex and show its card. */
  private lookCloser(keys: string[]): void {
    if (this.menu.visible || this.talents.visible || this.headPage.visible || this.eventScene || this.run.talking) return;
    const data = getContext(this).data;
    const book = codexBook(data);
    const found = entriesFor(keys, book.byKey);
    const main = found[0];
    if (!main) return;
    const { state } = this.run;
    const level = state.hydra.layer === 'surface' ? 0 : depthNow(state);
    const before = loreFacts(this.flagsNow());
    const fresh = noteInspected(found.map((e) => e.id), level);
    const after = loreFacts(this.flagsNow());
    this.loreKnown = after;
    const words = data.codex.texts;
    const lines = knownLines(main, after).map((l) => l.text);
    const more = main.lines.length - lines.length;
    // A head says something the first time any hydra looks at it.
    const heads = state.hydra.heads;
    let chorus: { head: string; line: string } | null = null;
    if (fresh.includes(main.id) && main.chorus.length > 0 && heads.length > 0) {
      const pick = [...main.id].reduce((sum, c) => sum + c.charCodeAt(0), state.turn);
      chorus = { head: heads[pick % heads.length]!.name, line: main.chorus[pick % main.chorus.length]! };
    }
    const others = found.slice(1).filter((e) => knownLines(e, after).length > 0 && !e.id.startsWith('biome.') && e.id !== 'hydra');
    this.lookedAt = main.id;
    this.lookCard.show({
      name: knownName(main, after),
      picture: main.picture && this.textures.exists(main.picture.split(':')[0]!) ? main.picture : null,
      lines,
      news: newlyLearned([main], before, after).length > 0 ? words.newEntry : null,
      also: others.length > 0 ? others.map((e) => knownName(e, after)).join(' · ') : null,
      chorus,
      more: more > 0 ? words.moreToLearn.replace('{n}', String(more)) : null,
      codexLabel: words.button,
      closeHint: words.close,
    });
  }

  /** The Codex over the paused map; Back (or Esc, or K) comes back to it. */
  private openCodex(entry?: string, tab?: CodexTabId): void {
    if (this.run.talking || this.eventScene || this.mapView()?.showingVista) return;
    this.lookCard.close();
    const data = getContext(this).data;
    const start: CodexStart = { from: 'run', tab: tab ?? (entry ? codexBook(data).entries.find((e) => e.id === entry)?.tab : undefined), entry, run: this.run.state };
    this.scene.pause(SceneKey.Map);
    this.scene.pause();
    this.scene.launch(SceneKey.Places, start);
    // The chain followed may have changed there: the line under the prophecy shows it.
    this.events.once(Phaser.Scenes.Events.RESUME, () => this.refresh());
  }

  /** The journal of quests: the Codex at its last tab (at a chain's page, when one is given). */
  private openJournal(chainId?: string): void {
    this.openCodex(chainId, 'quests');
  }

  private toast(message: string, textColor: string): void {
    const { width } = SCREEN;
    const last = this.toasts[this.toasts.length - 1];
    const label = this.add
      .text(width / 2, last ? last.y + last.height + 2 : TOAST_TOP, message, {
        fontFamily: FONT.text,
        fontSize: '10px',
        color: textColor,
        backgroundColor: '#05090acc',
        padding: { x: 5, y: 2 },
        align: 'center',
        wordWrap: { width: width - 120 },
      })
      .setOrigin(0.5, 0)
      .setDepth(80);
    this.toasts.push(label);
    this.tweens.add({
      targets: label,
      alpha: 0,
      delay: TOAST_MS + message.length * TOAST_MS_PER_CHAR,
      duration: 500,
      onComplete: () => {
        this.toasts = this.toasts.filter((t) => t !== label);
        label.destroy();
      },
    });
  }

  /** The map screen's view controls, when it is running. */
  private mapView(): MapScene | null {
    return this.scene.isActive(SceneKey.Map) ? this.scene.get(SceneKey.Map) as MapScene : null;
  }

  /** Don't let the minimap or buttons show through a vista or a speaker's portrait.
   * Keep the scene running so any queued encounter panel is ready when they leave. */
  override update(): void {
    const visible = !this.run.talking && !this.mapView()?.showingVista;
    // A waiting event's full-screen picture plays once the vista or the dialogue has gone.
    if (visible && !this.cameras.main.visible && this.run.state.pendingEvent) this.refresh();
    this.cameras.main.setVisible(visible);
    this.input.enabled = visible;
  }

  /** The view button offers the other view: Zoom out when near, Zoom in when far. */
  private showView(): void {
    const view = this.mapView()?.viewNow() ?? 'near';
    this.viewButton.setIcon(view === 'far' ? { key: 'ui_seal_zoomIn', draw: SEAL_ICONS.zoomIn } : { key: 'ui_seal_zoomOut', draw: SEAL_ICONS.zoomOut });
  }

  private lookAt(h: Hex): void {
    const map = this.scene.get(SceneKey.Map) as unknown as { lookAt?: (h: Hex) => void };
    map.lookAt?.(h);
  }

  /** The words for the zoom seal: what a press will do. */
  private viewHint(): string {
    const { hud } = getContext(this).data.text;
    return this.mapView()?.viewNow() === 'far' ? hud.zoomIn : hud.zoomOut;
  }

  /** A hover hint beside a small seal (the mouse only: a finger sees what the press does). */
  private showSealHint(words: string | null, seal: SealButton): void {
    if (!words || this.input.activePointer.wasTouch) {
      this.sealHint.setVisible(false);
      return;
    }
    const right = seal.x < SCREEN.width / 2;
    this.sealHint
      .setText(words)
      .setOrigin(right ? 0 : 1, 0.5)
      .setPosition(seal.x + (right ? 1 : -1) * (seal.width / 2 + 16), seal.y)
      .setDepth(MENU_DEPTH - 1)
      .setVisible(true);
  }

  /** What each button of the action bar can do now, and why not. */
  private actionStates(): Record<ActionId, ActionState> {
    const { state, rules } = this.run;
    const why = getContext(this).data.text.actions.why;
    const map = this.mapView();
    const busy = this.run.animating || this.run.talking || state.over || state.pendingBattle !== null;
    const no = (reason: string): ActionState => ({ can: false, why: reason });
    const still = (check: ReturnType<typeof canWait>): ActionState =>
      check.can ? { can: true } : no(check.why === 'notYet' ? fillText(why.notYet, { turn: check.turn ?? state.turn }) : why[check.why]);
    const journey = map?.journeyNow() ?? 'none';
    const atLair = state.hydra.layer === 'underground' && hexKey(state.hydra.position) === hexKey(state.map.lair);
    return {
      // With no way to go on today, Go on (Space) uses what she stands on: stairs, a Passage, a place.
      goOn: busy
        ? no(why.busy)
        : journey === 'today' ? { can: true, call: true }
        : this.run.canUseHere() ? { can: true, call: true }
        : no(journey === 'later' ? why.journeyWaits : why.noJourney),
      wait: busy ? no(why.busy) : still(canWait(state, rules)),
      meditate: busy ? no(why.busy) : still(canMeditate(state, rules)),
      lair: busy ? no(why.busy) : state.hydra.layer !== 'underground' ? no(why.lairElsewhere) : atLair ? no(why.atLair) : { can: true },
      find: { can: true },
      endTurn: this.endTurnReady ? { can: true } : no(why.busy),
    };
  }

  private pressAction(id: ActionId, state: ActionState): void {
    if (this.menu.visible || this.mapView()?.showingVista) return;
    // Each seal has its own sound, by mouse or by key; one that can't be pressed now gives a dull knock.
    playCue(this, 'ui', state.can ? id : 'refused');
    if (!state.can) {
      if (state.why) this.toast(state.why, '#c8c0b0');
      return;
    }
    const map = this.mapView();
    if (id === 'goOn') {
      if (map?.journeyNow() === 'today') map.goOn();
      else this.run.useHere();
    }
    else if (id === 'wait') this.run.waitTurn();
    else if (id === 'meditate') this.run.meditate();
    else if (id === 'lair') map?.markJourney(this.run.state.map.lair);
    else if (id === 'endTurn') this.run.endTurn();
    else this.lookAt(this.run.state.hydra.position);
  }

  /**
   * An event met for the first time this turn opens with its picture full screen (eventScenes.json), and goes
   * into the Book of Places. Automated browsers skip the scene unless the URL asks for it (?eventScene=1).
   */
  private openEventScene(view: PlacePanelView | null): void {
    const pending = this.run.state.pendingEvent;
    if (!view || !pending || this.eventScene || this.mapView()?.showingVista) return;
    const added = meetEvent(pending.eventId);
    const key = view.art.panorama;
    if (pending.previous || pending.result || !key || !this.textures.exists(key)) return;
    const instance = `${pending.eventId}@${this.run.state.turn}@${hexKey(this.run.state.hydra.position)}`;
    if (this.eventScenesShown.has(instance)) return;
    this.eventScenesShown.add(instance);
    const forced = new URLSearchParams(window.location.search).get('eventScene') === '1';
    if (navigator.webdriver && !forced) return;
    const { eventScenes } = getContext(this).data;
    const motion = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.eventScene = playEventScene(this, eventScenes, { key, name: view.name, added: added ? eventScenes.texts.added : null }, motion, () => {
      this.eventScene = null;
      this.refresh();
    });
  }

  // ---------------------------------------------------------------- the tutorial (tutorial.json)

  private setUpTutorial(): void {
    const { tutorial } = getContext(this).data;
    this.guide = new GuideCard(this, MENU_DEPTH + 2, tutorial.guide, tutorial.texts, () => this.tutorialAnchors(), () => this.guideLive(), () => {
      markGuideSeen();
      // The first tip waits a little after the guide.
      this.lastTipAt = this.time.now;
    });
    this.tipCard = new TipCard(this, MENU_DEPTH - 5, tutorial.texts, () => this.tutorialAnchors(), (noMore) => {
      this.lastTipAt = this.time.now;
      if (noMore) {
        setTipsOn(false);
        this.toast(tutorial.texts.tipsOffToast, '#c8c0b0');
      }
    });
    this.openedAt = this.time.now;
    exposeTutorial(() => this.guide.openPage, () => this.tipCard.shownId, () => this.guide.flying);
    exposeWorldEventCard(() => this.worldEventCard.shown);
    this.time.addEvent({ delay: TUTORIAL_TICK_MS, loop: true, callback: () => this.tutorialTick() });
  }

  /** Where each thing the tutorial can point at is on the screen now (640×360). */
  private tutorialAnchors(): AnchorPoints {
    const { text } = getContext(this).data;
    const { width, height } = SCREEN;
    // Moves and Body share one line of text: find where each word starts in it.
    const line = this.info.text;
    const charWidth = line.length > 0 ? this.info.width / line.length : 5;
    const at = (word: string): number => this.info.x + Math.max(0, line.indexOf(word)) * charWidth + word.length * charWidth * 0.5;
    const barY = 8;
    const resource = (r: keyof typeof RESOURCE_X): { x: number; y: number } => ({ x: RESOURCE_X[r] + 2, y: barY });
    const hydra = this.mapView()?.hydraOnScreen();
    const meditate = sealCentre(ACTION_ORDER_MIDDLE);
    return {
      moves: { x: at(text.hud.moves), y: barY },
      body: { x: at(text.battle.body), y: barY },
      muck: resource('muck'),
      moisture: resource('moisture'),
      bones: resource('bones'),
      alert: { x: width - ALERT_BAR_WIDTH / 2 - 36, y: barY },
      // The middle of the Fraying bar (SongBar: its word, then the bar).
      fraying: { x: 92, y: BAR_BOTTOM + 6 },
      heads: { x: this.minimap.left + this.minimap.radius + HEADS_ABOVE_MINIMAP.dx, y: height * HEADS_ABOVE_MINIMAP.fromTop + 18 },
      map: hydra && hydra.x > 0 && hydra.x < width && hydra.y > 0 && hydra.y < height ? hydra : { x: width / 2, y: height / 2 },
      land: { x: width - 40, y: BAR_BOTTOM + 7 },
      minimap: { x: this.minimap.left + this.minimap.radius, y: this.minimap.top + this.minimap.radius },
      actions: { x: meditate.x, y: meditate.y },
      endTurn: { x: ACTION_BAR.endTurn.x, y: ACTION_BAR.endTurn.y },
      seals: { x: (MENU_SEAL.x + TALENTS_SEAL.x) / 2, y: MENU_SEAL.y },
    };
  }

  /** What the guide's big pictures show of the run now. */
  private guideLive(): GuideLive {
    const { hydra, alert } = this.run.state;
    const { balance, madness } = getContext(this).data;
    return {
      moves: `${hydra.movementLeft}/${hydra.movementPerTurn}`,
      body: `${Math.ceil(hydra.bodyHp)}/${hydra.bodyMaxHp}`,
      heads: hydra.heads.map((h) => h.classId),
      alert: (alert - balance.alert.min) / (balance.alert.max - balance.alert.min),
      fraying: frayingNow(this.run.state) / madness.fraying.max,
    };
  }

  /** Is the screen free for the guide or a tip: nothing else open, nothing being said or shown? */
  private tutorialFree(): boolean {
    const map = this.mapView();
    return (
      this.input.enabled &&
      !this.run.talking &&
      !this.run.animating &&
      !map?.showingVista &&
      !this.eventScene &&
      !this.menu.visible &&
      !this.talents.visible &&
      !this.headPage.visible &&
      !this.lookCard.visible &&
      !(this.testPanel?.visible ?? false) &&
      !this.worldEventCard.visible &&
      !this.run.state.over
    );
  }

  private tutorialTick(): void {
    if (this.guide.visible) return;
    const seen = tutorialSeen();
    if (!seen.guide) {
      if (this.time.now - this.openedAt >= GUIDE_DELAY_MS && this.tutorialFree() && !this.placePanel.visible) this.guide.open();
      return;
    }
    if (!seen.tipsOn || this.tipCard.visible || this.time.now - this.lastTipAt < TIP_GAP_MS || !this.tutorialFree()) return;
    const tips = getContext(this).data.tutorial.tips;
    const id = nextTip(tips, this.run.state, this.run.rules, seen.tips);
    const tip = id ? tips.find((t) => t.id === id) : undefined;
    if (!tip) return;
    markTipShown(tip.id);
    this.tipCard.show(tip);
  }

  private openGuide(): void {
    if (this.guide.visible) return;
    this.tipCard.clear();
    this.guide.open();
  }

  private refresh(): void {
    this.testPanel?.refresh();
    this.checkLore();
    const { text, balance, world } = getContext(this).data;
    const { turn, hydra, resources, alert, pendingBattle, pendingShrine, pendingPlace, over } = this.run.state;
    this.info.setText(
      `${text.hud.turn} ${turn}  ${text.hud.moves} ${hydra.movementLeft}/${hydra.movementPerTurn}  ` +
        `${text.battle.body} ${Math.ceil(hydra.bodyHp)}/${hydra.bodyMaxHp}`,
    );
    this.resourceTexts.muck.setText(`${text.hud.muck} ${resources.muck}`);
    this.resourceTexts.moisture.setText(`${text.hud.moisture} ${resources.moisture}`);
    this.resourceTexts.bones.setText(`${text.hud.bones} ${resources.bones}`);
    this.conditionsText.setText(hydra.conditions.map((c) => `${world.conditions[c.id]?.name ?? c.id} (${c.turnsLeft})`).join('  '));
    this.conditionsText.setVisible(hydra.conditions.length > 0);
    // Panels wait until the map has finished showing the walk there.
    // On the level she is on (a deeper level has its own map; state.map is level -1).
    const shrineTile = pendingShrine && !this.run.animating && !this.run.talking ? tileHere(this.run.state, pendingShrine) : null;
    const shrine = shrineTile?.object;
    this.shrinePanel.show(shrine?.kind === 'shrine' ? (shrine.mark ? { mark: shrine.mark } : { blessingId: shrine.blessingId }) : null, shrineTile?.biome);
    if (!pendingPlace || (this.placeResult && this.placeResult.at !== hexKey(pendingPlace))) this.placeResult = null;
    const placeView = this.run.animating || this.run.talking ? null : this.placeView();
    this.openEventScene(placeView);
    this.placePanel.show(this.eventScene ? null : placeView);
    const share = (alert - balance.alert.min) / (balance.alert.max - balance.alert.min);
    this.alertFill.setSize(Math.round((ALERT_BAR_WIDTH - 2) * share), 6);
    this.alertValue.setText(String(Math.floor(alert)));
    // A stage the Order has reached is marked in fire.
    const { palette } = getContext(this).data;
    for (const { id, mark } of this.alertMarks) {
      const reached = this.run.state.order.stagesReached.includes(id);
      mark.setFillStyle(color(reached ? palette.order.fire : palette.order.gold), reached ? 1 : 0.7);
    }
    const panel = pendingPlace ? tileHere(this.run.state, pendingPlace)?.object?.kind : undefined;
    // The panels of the lair, of a Passage and of the castle need no answer: the turn can end with them open.
    const restingPanel = panel === 'lair' || panel === 'passage' || panel === 'castle';
    this.endTurnReady = pendingBattle === null && pendingShrine === null && (pendingPlace === null || restingPanel) && this.run.state.pendingEvent === null && !this.run.talking && !over;
    this.actionBar.show(this.actionStates());
    this.songBar.show(this.run.state);
    const obsessed = liveObsessions(hydra).flatMap((o) => hydra.heads.filter((h) => h.id === o.headId).map((h) => ({ classId: h.classId, obsession: o.id })));
    this.headCluster.show(hydra.heads, obsessed);
    this.refreshSurface();
    this.refreshLand();
    const data = getContext(this).data;
    const name = fillText(text.lineages.hudName, { name: hydra.name, generation: this.run.state.generation });
    this.nameText.setText([name, ...hydra.mutations.map((id) => mutationName(data, id))].join('  ·  ')).setVisible(hydra.name !== '');
    this.minimap.redraw();
    this.showView();
  }

  /**
   * Underground: the land the hydra stands in, and its rule in a few words (GAME_DESIGN.md §9.2), or, where the roots
   * or a spore cloud hide her, that she is hidden.
   */
  private refreshLand(): void {
    // While the map still shows the walk there, the line keeps the land she set off from.
    if (this.run.animating) return;
    const { state, rules } = this.run;
    const { biomes, text, palette } = getContext(this).data;
    const tile = state.hydra.layer !== 'surface' ? tileHere(state, state.hydra.position) : undefined;
    const biome = tile ? biomes.biomes[tile.biome] : undefined;
    this.landText.setVisible(biome !== undefined);
    if (!biome) return;
    const within = hiddenUnlessWithin(state, rules);
    const hidden = Number.isFinite(within) ? (within <= 1 ? text.hud.hiddenNextTo : fillText(text.hud.hiddenWithin, { n: within })) : null;
    // Below level -1 the line starts with the level (GAME_DESIGN.md §5.1).
    const { depths } = getContext(this).data;
    const level = state.hydra.layer === 'deep' ? fillText(depths.texts.levelLabel, { name: levelName(depths, state.depths.level) }) : null;
    // The entire city shares one name. Keep the underlying district's rule visible.
    const city = level && depths.levels.find(l => l.level === state.depths.level)?.city;
    this.landText.setText([level, city ? null : biome.displayName, hidden ?? biomeRuleHere(state, rules)?.short].filter((part) => part).join('  ·  '));
    this.landText.setColor(hidden ? palette.underground.bioluminescence : '#e8e0c0');
  }

  /**
   * On the surface: Exhale Mist and its cost, and the line on day or night, the flames and the mist. On level -1 the
   * same button plants spores for a fungal chimney up to the surface.
   */
  private refreshSurface(): void {
    const { state, rules } = this.run;
    const up = state.hydra.layer === 'surface';
    const { texts } = getContext(this).data.surface;
    const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
    const below = state.hydra.layer === 'underground';
    this.exhaleButton.setVisible(up || below);
    this.surfaceText.setVisible(up);
    if (below) {
      const spores = canPlantSpores(state, rules, isWaiting(state));
      this.exhaleButton.setLabel(`${texts.plantSpores} (${rules.surface.chimneys.moisture})`);
      this.exhaleButton.setEnabled(spores.can && !this.run.talking);
      return;
    }
    if (!up) return;
    const check = canExhale(state, rules);
    this.exhaleButton.setLabel(`${texts.exhaleMist} (${rules.surface.mist.exhale.moisture})`);
    this.exhaleButton.setEnabled(check.can && !this.run.talking && state.pendingPlace === null);
    const { dayTurns, nightTurns } = rules.surface.dayNight;
    const day = Math.floor((state.turn - 1) / (dayTurns + nightTurns)) + 1;
    // A windy day says where the wind blows from (it drifts the mist the other way, GAME_DESIGN.md §5.6).
    const direction = state.surface.windDirection ?? null;
    const wind = state.surface.windy ? `, ${direction === null ? texts.windy : fill(texts.windFrom, { dir: texts.windDirections[direction] ?? '' })}` : '';
    const time = isNight(state.turn, rules) ? texts.night : `${texts.day} ${day}${wind}`;
    const cover = hasMist(state, state.hydra.position) ? texts.inMist : texts.exposedNow;
    this.surfaceText.setText(`${time}  ·  ${fill(texts.shrinesBurning, { n: shrinesBurning(state) })}  ·  ${cover}`);
    this.surfaceText.setColor(hasMist(state, state.hydra.position) ? '#e8e0c0' : getContext(this).data.palette.order.orange);
  }

  private lairAction(id: string): void {
    const { eggs } = this.run.state.lair;
    const egg = eggs[Math.min(this.selectedEgg, eggs.length - 1)];
    if (id === LAIR.flesh) this.openTalents('flesh');
    else if (id === LAIR.rest) this.run.endTurn();
    else if (id === LAIR.lay) this.run.layEgg();
    else if (id === LAIR.next) {
      this.selectedEgg = eggs.length > 0 ? (this.selectedEgg + 1) % eggs.length : 0;
      this.refresh();
    } else if (egg && (id === LAIR.defender || id === LAIR.scout)) this.run.hatchEgg(egg.id, id === LAIR.defender ? 'defender' : 'scout');
    else if (egg && id === LAIR.hide) this.run.hideEgg(egg.id);
  }

  /** A Passage's panel: up to the surface, or down to the underground. */
  private passageView(): PlacePanelView {
    const { text, surface } = getContext(this).data;
    const { state, rules } = this.run;
    // A bog or a fungal chimney is a Passage nobody dug (GAME_DESIGN.md §5.6).
    const here = tileHere(state, state.hydra.position)?.object;
    const passage = surface.places[here?.kind === 'passage' && here.made ? here.made : 'passage'] ?? surface.places['passage'];
    const check = canUsePassage(state, rules);
    const up = state.hydra.layer === 'underground';
    return {
      art: { biome: tileHere(state, state.hydra.position)!.biome, figure: here?.kind === 'passage' && here.made ? (here.made === 'bog' ? 'map_bog' : 'map_fungal_chimney') : up ? 'map_passage' : 'map_passage_down' },
      kind: up ? surface.texts.wayUp : surface.texts.wayDown,
      name: passage?.name ?? '',
      text: passage?.text ?? '',
      status: null,
      result: null,
      leave: text.place.leaveButton,
      actions: [{ id: PASSAGE, label: up ? surface.texts.climbUp : surface.texts.goDown, enabled: check.can, why: check.can || check.why !== 'noMovement' ? null : surface.texts.noMovement }],
    };
  }

  /** Stairs to another depth level (GAME_DESIGN.md §5.1): down (sealed until the way opens) or back up. */
  private stairsView(): PlacePanelView {
    const { text, depths } = getContext(this).data;
    const { state, rules } = this.run;
    const object = tileHere(state, state.hydra.position)?.object;
    const down = object?.kind === 'stairs' && object.down;
    const shaft = object?.kind === 'stairs' && object.shaft === true;
    const check = canUseStairs(state, rules);
    const words = depths.texts;
    const why = check.can ? null : check.why === 'sealed' ? words.sealed : check.why === 'noMovement' ? words.noMovement : null;
    return {
      art: { biome: tileHere(state, state.hydra.position)!.biome, figure: shaft ? 'map_cinder_shaft' : down ? 'map_stairs_down' : 'map_stairs_up' },
      kind: down ? words.kindDown : words.kindUp,
      name: shaft ? words.shaftName : down ? words.stairsDownName : words.stairsUpName,
      text: shaft ? words.shaftText : down ? words.stairsDownText : words.stairsUpText,
      status: null,
      result: null,
      leave: text.place.leaveButton,
      actions: [{ id: STAIRS, label: down ? words.goDown : words.goUp, enabled: check.can, why }],
    };
  }

  /**
   * The castle's panel at its walls: shut while the Flame Shrines burn; open, the part of the assault fought next,
   * how many are taken, and Storm (Press on after the first) or Leave (Fall back after the first).
   */
  private castleView(): PlacePanelView {
    const { castle, surface } = getContext(this).data;
    const words = castle.texts;
    const { state, rules } = this.run;
    const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
    const won = state.surface.castle.partsWon;
    const check = canStormCastle(state, rules);
    const nextRule = nextCastlePart(state, rules);
    const part = castle.parts.list.find((p) => p.id === nextRule?.id) ?? null;
    const open = state.surface.castle.opened;
    const left = Math.max(1, shrinesToOpen(state, rules) - (state.surface.map.shrines.length - shrinesBurning(state)));
    return {
      art: { biome: 'surface' },
      kind: words.kind,
      name: open && part ? part.name : (surface.places['castle']?.name ?? ''),
      text: open && part ? part.text : fill(words.shut, { left }),
      status: open ? [words.open, fill(words.taken, { won, parts: castle.parts.list.length })].join(' ') : null,
      result: null,
      leave: won > 0 ? words.fallBack : words.leave,
      actions: part
        ? [
            {
              id: CASTLE_STORM,
              label: fill(won > 0 ? words.pressOn : words.storm, { part: part.name }),
              enabled: check.can,
              why: check.can || check.why !== 'notNext' ? null : words.notNext,
            },
          ]
        : [],
    };
  }

  /** The lair's panel: the eggs (one looked at closely), the Broodlings, and what can be done with them. */
  private lairView(): PlacePanelView {
    const data = getContext(this).data;
    const words = data.brood.texts;
    const { state, rules } = this.run;
    const { eggs, defenders, scouts } = state.lair;
    const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
    this.selectedEgg = Math.max(0, Math.min(this.selectedEgg, eggs.length - 1));
    const egg = eggs[this.selectedEgg];
    const n = this.selectedEgg + 1;
    const mutations = egg && egg.mutations.length > 0 ? egg.mutations.map((id) => mutationName(data, id)).join(', ') : words.noMutations;
    const eggLine = !egg
      ? words.noEggs
      : egg.hatching
        ? fill(words.eggHatching, { n, role: words.roles[egg.hatching.role], turns: Math.max(0, egg.hatching.onTurn - state.turn), mutations })
        : fill(words.egg, { n, mutations });
    const status = [
      eggs.length > 0 ? fill(words.eggs, { n: eggs.length }) : '',
      eggLine,
      fill(words.broodlings, { defenders, scouts: scouts.length }),
      state.lair.eggHidden ? words.keptHidden : '',
    ]
      .filter((p) => p)
      .join(' ');
    const lay = canLayEgg(state, rules);
    const hatch = egg ? canHatch(state, egg.id) : { can: false as const, why: 'noEgg' as const };
    const hide = egg ? canHideEgg(state, egg.id) : { can: false as const, why: 'noEgg' as const };
    const cost = this.lootText(rules.brood.eggCost).replace(/\+/g, '');
    const why = (check: LairCheck) => (check.can ? null : check.why === 'cost' ? data.text.event.cantAfford : check.why === 'notInLair' ? null : words[check.why]);
    return {
      art: { biome: data.biomes.lairBiome, figure: 'dialogue_oldMotherToad' },
      kind: words.kind,
      name: words.name,
      text: words.text,
      status,
      result: this.placeResult?.text ?? null,
      leave: data.text.place.leaveButton,
      actions: [
        { id: LAIR.lay, label: `${words.lay} (${cost})`, enabled: lay.can, why: why(lay) },
        ...(eggs.length > 1 ? [{ id: LAIR.next, label: words.nextEgg, enabled: true, why: null }] : []),
        { id: LAIR.defender, label: fill(words.hatchDefender, { n }), enabled: hatch.can, why: why(hatch) },
        { id: LAIR.scout, label: fill(words.hatchScout, { n }), enabled: hatch.can, why: why(hatch) },
        { id: LAIR.hide, label: fill(words.hide, { n }), enabled: hide.can, why: why(hide) },
        { id: LAIR.flesh, label: data.talents.texts['fleshTitle']!, enabled: true, why: null },
        { id: LAIR.rest, label: words.rest, enabled: true, why: null },
      ],
    };
  }

  /** What the place panel shows for the place, threshold or event the hydra is at, or null when there is none. */
  private placeView(): PlacePanelView | null {
    const { text, world, heads } = getContext(this).data;
    const { state, rules } = this.run;
    const className = (classId: string) => heads.classes[classId]?.displayName ?? classId;
    const conditionName = (id: string) => world.conditions[id]?.name ?? id;
    const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all));
    const why = (reason: string, values: Record<string, string | number> = {}) => fill(text.place.why[reason as keyof typeof text.place.why] ?? reason, values);

    const event = pendingEventRules(state, rules);
    const stage = currentEventStage(state, rules);
    if (event && stage && state.pendingEvent) {
      const { result, previous, shown } = state.pendingEvent;
      const { event: words } = text;
      const priced = (cost: Loot) => this.lootText(cost).replace(/\+/g, '');
      const said = (o: EventOutcome) => [o.text, this.effectsText(o)].filter((part) => part).join(' ');
      return {
        art: eventArt(event.id, event.conditions.biomes?.[0] ?? tileHere(state, state.hydra.position)!.biome, event.mapFigure),
        kind: event.quest ? fill(words.questKind, { quest: event.quest }) : tileHere(state, state.pendingEvent.at)?.object?.kind === 'settlement' ? words.raidKind : words.kind,
        name: event.title,
        // A later scene of the event: what came of the last choice leads on. A giver who remembers her mother says so first.
        text: previous ? said(previous) : state.pendingEvent.greeting ? `${state.pendingEvent.greeting}\n\n${event.text}` : event.text,
        status: null,
        result: result ? said(result.outcome) : null,
        leave: result ? words.continueButton : null,
        actions: result
          ? []
          : shown.map((i) => {
              const choice = stage.choices[i]!;
              const check = canChooseEventOption(state, rules, i);
              const cost = priced(choice.cost);
              const obsession = choice.needsObsession ? getContext(this).data.madness.obsessions[choice.needsObsession]?.name ?? choice.needsObsession : '';
              const label = [
                obsession ? `[${obsession}]` : '',
                choice.needsHead ? `[${className(choice.needsHead)}]` : '',
                choice.needsCondition ? `[${conditionName(choice.needsCondition)}]` : '',
                choice.needsHeads ? fill(words.headsTag, { count: choice.needsHeads }) : '',
                choice.text,
                cost ? fill(words.cost, { cost }) : '',
                choice.chance !== null ? words.gamble : '',
                // A relic shows the chance of a gamble (relics.json showChances).
                choice.chance !== null && choice.failure !== null && this.songBar.showsChances(state) ? fillText(getContext(this).data.relics.texts['chance']!, { n: Math.round(choice.chance * 100) }) : '',
              ]
                .filter((part) => part)
                .join(' ');
              return {
                id: `${EVENT_CHOICE}${i}`,
                label,
                enabled: check.can,
                why: check.can
                  ? null
                  : check.why === 'cost'
                    ? words.cantAfford
                    : check.why === 'needsFlag'
                      ? fill(getContext(this).data.quests.texts.needsItem, { item: rules.quests.items[choice.needsFlag ?? '']?.name ?? choice.needsFlag ?? '' })
                      : why(check.why, { class: className(choice.needsHead ?? ''), condition: conditionName(choice.needsCondition ?? ''), count: choice.needsHeads ?? 0 }),
              };
            }),
      };
    }

    if (state.pendingPlace && state.hydra.layer === 'underground' && hexKey(state.pendingPlace) === hexKey(state.map.lair)) return this.lairView();
    if (state.pendingPlace && tileHere(state, state.pendingPlace)?.object?.kind === 'passage') return this.passageView();
    if (state.pendingPlace && tileHere(state, state.pendingPlace)?.object?.kind === 'stairs') return this.stairsView();
    if (castlePanelOpen(state)) return this.castleView();

    const place = pendingPlaceTile(state);
    if (place) {
      const { placeId } = place.object;
      const data = world.places[placeId];
      if (!data) return null;
      return {
        art: { biome: data.biome ?? place.biome, figure: data.type === 'landmark' ? undefined : `map_place_${placeId}` },
        kind: text.place.kinds[data.type],
        name: data.name,
        text: data.text,
        status: null,
        result: this.placeResult?.text ?? null,
        leave: text.place.leaveButton,
        actions: (rules.places[placeId]?.actions ?? []).map((action) => {
          const label = data.actions?.find((a) => a.id === action.id)?.label ?? action.id;
          const check = canDoPlaceAction(state, action);
          return {
            id: action.id,
            label: action.headClass ? `[${className(action.headClass)}] ${label}` : label,
            enabled: check.can,
            why: check.can
              ? null
              : why(check.why, { class: className(action.headClass ?? ''), turn: state.turn + (check.turnsLeft ?? 0) }),
          };
        }),
      };
    }

    const threshold = pendingThreshold(state);
    if (threshold) {
      const { thresholdId, dug, digsNeeded } = threshold.object;
      const data = world.thresholds[thresholdId];
      if (!data) return null;
      const art = { biome: threshold.biome, figure: `map_threshold_${thresholdId}` };
      if (data.sealed) {
        // A step of a mini quest: each way needs something found along it, and says what is missing.
        return {
          art,
          kind: text.place.kinds.threshold,
          name: data.name,
          text: data.text,
          status: null,
          result: null,
          leave: text.place.leaveButton,
          actions: data.sealed.ways.map((way, i) => {
            const can = canOpenSealed(state, rules, i).can;
            return { id: `${SEALED_WAY}${i}`, label: way.label, enabled: can, why: can ? null : way.missing };
          }),
        };
      }
      const check = canWorkThreshold(state, rules);
      const headClass = data.open?.headClass ?? null;
      const label = data.dig?.label ?? (data.open ? `[${className(data.open.headClass)}] ${data.open.label}` : null);
      return {
        art,
        kind: text.place.kinds.threshold,
        name: data.name,
        text: data.text,
        status: data.dig && dug > 0 ? fill(text.place.digProgress, { dug, needed: digsNeeded }) : null,
        result: null,
        leave: text.place.leaveButton,
        actions: label
          ? [{ id: WORK_THRESHOLD, label, enabled: check.can, why: check.can ? null : why(check.why, { class: className(headClass ?? '') }) }]
          : [],
      };
    }
    return null;
  }
}

/** Where a world event happens on the map, for its card to keep clear of. */
function spotsOf(event: { at: Hex | null; hexes: Hex[] }): Hex[] {
  return event.at ? [event.at, ...event.hexes] : event.hexes;
}
