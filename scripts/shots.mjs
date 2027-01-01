// Screenshots of key screens for review: opens the built game (dist/) in a headless browser
// and saves PNGs to docs/screens/. Run `npm run build` first. Fails on any browser console error.

import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { worldScenes } from '../public/gallery/worldScenes.js';

const DESKTOP = { width: 1280, height: 720 };

async function tapGame(page, point) {
  const canvas = (await page.locator('canvas').boundingBox()) ?? { x: 0, y: 0, width: 640, height: 360 };
  const scale = canvas.width / 640;
  await page.mouse.click(canvas.x + point.x * scale, canvas.y + point.y * scale);
}

/** Sends the hydra to a hex in reach with the mouse: the first click plans the way, the second sets off. */
async function goTo(page, point) {
  await tapGame(page, point);
  await page.waitForTimeout(150);
  await tapGame(page, point);
}

/** Waits for a panel to open, reading through any dialogue that comes first (e.g. on entering a new biome). */
async function waitForPanel(page) {
  for (let i = 0; i < 60; i++) {
    if (await page.evaluate(() => window.__hydra.placePanel() !== null)) break;
    if (await page.evaluate(() => window.__hydra.dialogue?.() != null)) await tapGame(page, { x: 320, y: 120 });
    await page.waitForTimeout(200);
  }
  await page.waitForFunction(() => window.__hydra.placePanel() !== null, null, { timeout: 5_000 });
}

/** Steps onto the reachable place with this id (it is next to the hydra with ?near=), and waits for its panel. */
async function stepOntoPlace(page, id) {
  const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
  const target = points.find((p) => p.id === id);
  if (!target) throw new Error(`No ${id} next to the hydra`);
  await goTo(page, target);
  await waitForPanel(page);
  await page.waitForTimeout(300);
}

/** Taps a closed threshold the hydra knows, and waits for its panel. */
async function tapThreshold(page, id) {
  const points = await page.evaluate(() => window.__hydra.inspectableOnScreen());
  const target = points.find((p) => p.id === id);
  if (!target) throw new Error(`No ${id} in sight`);
  await tapGame(page, target);
  await page.waitForFunction(() => window.__hydra.placePanel() !== null, null, { timeout: 5_000 });
  await page.waitForTimeout(300);
}

/** Taps the castle (in sight), and waits for its panel. */
async function tapCastle(page) {
  await readThrough(page);
  const points = await page.evaluate(() => window.__hydra.inspectableOnScreen());
  const target = points.find((p) => p.object === 'castle');
  if (!target) throw new Error('No castle in sight');
  await tapGame(page, target);
  await waitForPanel(page);
  await page.waitForTimeout(300);
}

/** Taps the reachable hex that costs the most to reach, like a player would. */
async function moveFarthest(page) {
  const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
  if (points.length === 0) throw new Error('No reachable hex to tap');
  const target = points.reduce((a, b) => (b.cost > a.cost ? b : a));
  await goTo(page, target);
  // Walking and the view following, however long the drawing takes.
  await page.waitForFunction(() => !window.__hydra.mapBusy?.(), null, { timeout: 15_000 });
  await page.waitForTimeout(300);
}

/** Waits for the dialogue screen and taps until line `line` of it is shown in full (or its answers are up). */
async function readDialogueTo(page, line) {
  await page.waitForFunction(() => window.__hydra.dialogue?.() != null, null, { timeout: 10_000 });
  for (let i = 0; i < 20; i++) {
    const d = await page.evaluate(() => window.__hydra.dialogue());
    if (d.choices.length > 0 || (d.line >= line && !d.typing)) break;
    await tapGame(page, { x: 320, y: 120 });
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(400);
}

/** Taps through dialogues until line `line` of the dialogue `id` is shown in full. */
async function readUntilDialogue(page, id, line = 0) {
  for (let i = 0; i < 40; i++) {
    const d = await page.evaluate(() => window.__hydra.dialogue?.() ?? null);
    if (d && d.id === id && d.line >= line && !d.typing) break;
    await tapGame(page, { x: 320, y: 120 });
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(400);
}

/** Taps through the dialogues stepping onto a shrine brought on (a new biome), and waits for the shrine's panel. */
async function readThroughToShrine(page) {
  const summary = () => page.evaluate(() => window.__hydra.runSummary());
  for (let i = 0; i < 40; i++) {
    if ((await summary()).talking) await tapGame(page, { x: 320, y: 120 });
    await page.waitForTimeout(600); // a dialogue may still be about to open
    const { atShrine, talking } = await summary();
    if (atShrine && !talking) break;
  }
  await page.waitForTimeout(600);
}

/** One step to a plain hex next to the hydra (with ?near= on the edge of a land she hasn't been in, into it). */
async function stepIntoNewLand(page) {
  const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
  const step = points.find((p) => p.cost === 1 && p.object === null);
  if (!step) throw new Error('Nowhere to step');
  await goTo(page, step);
}

/** Taps through any dialogue on screen. */
async function readThrough(page) {
  for (let i = 0; i < 40; i++) {
    if (!(await page.evaluate(() => window.__hydra.runSummary().talking))) break;
    await tapGame(page, { x: 320, y: 120 });
    await page.waitForTimeout(400);
  }
}

/** Reads through any dialogue on screen, then ends the turn. */
async function endTurn(page) {
  await readThrough(page);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
}

/** Waits for a world event's card: its warning, or the event itself; then for the card to finish coming in. */
async function waitForWorldEventCard(page, warning) {
  await page.waitForFunction((w) => window.__hydra.worldEventCard?.()?.warning === w, warning, { timeout: 30_000 });
  await page.waitForTimeout(600);
}

/** Steps onto the event site next to the hydra (?event=), and waits for its panel. */
async function stepOntoEvent(page) {
  const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
  const target = points.find((p) => p.object === 'event');
  if (!target) throw new Error('No event site next to the hydra');
  await goTo(page, target);
  await waitForPanel(page);
  await page.waitForTimeout(300);
}

/** Steps onto the curio with this id (it is next to the hydra with ?near=), and waits for its event's panel. */
async function stepOntoCurio(page, id) {
  const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
  const target = points.find((p) => p.object === 'curio' && p.id === id);
  if (!target) throw new Error(`No curio ${id} next to the hydra`);
  await goTo(page, target);
  await waitForPanel(page);
  await page.waitForTimeout(300);
}

/** Run by game time. Software WebGL can take longer to draw than the duration of a pose. */
async function wallShots(page, name, fps) {
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(new Date(now + 1500));
  await page.keyboard.press('Enter');
  let elapsed = 0;
  for (const [phase, ms] of [
    ['surface', 3000 / fps], ['melt', 9000 / fps], ['dive', 15000 / fps], ['hot', 18000 / fps + 500],
  ]) {
    await page.clock.runFor(ms - elapsed);
    await page.screenshot({ path: `${OUT_DIR}/${name}-${phase}.png` });
    elapsed = ms;
  }
  await page.clock.runFor(1200); // the regular shot shows the cooled rim
}

/** Chains under way, one ended and a thing on Toad's shelf: the journal's screenshots. */
const QUEST_FLAGS = 'shelfAsked,titheMet,titheAppealed,titheErrorFound,lampRequisition,lampOil,hushedCarving,surveyChain,surveyDone,surveyStamped';

const SHOTS = [
  { name: 'life-small', query: '?scene=map&seed=123&near=cinderBreakthrough&zoom=1.5', viewport: DESKTOP, scene: 'map', clock: true,
    act: page => wallShots(page, 'life-small', 8) },
  { name: 'life-great', query: '?scene=map&seed=123&near=greatCinderkin&zoom=1.3', viewport: DESKTOP, scene: 'map', clock: true,
    act: page => wallShots(page, 'life-great', 6) },
  { name: 'life-drone', query: '?scene=map&seed=4&depth=4&near=cinderkin&zoom=3', viewport: DESKTOP, scene: 'map',
    act: async page => { await page.keyboard.press('Enter'); await page.waitForTimeout(320); } },
  { name: 'life-walk', query: '?scene=map&seed=123&zoom=2', viewport: DESKTOP, scene: 'map',
    act: async page => {
      const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
      await goTo(page, points.find(p => p.cost >= 3 && !p.object));
      await page.waitForTimeout(420);
    } },
  ...['deafBrother', 'overzealousCamp', 'oneCoilCheckpoint', 'discordantOutskirts'].map(event => ({
    name: 'life-' + event, viewport: DESKTOP, scene: 'map',
    query: '?scene=map&seed=123&zoom=3&event=' + event + (event === 'discordantOutskirts' ? '&near=event' : '&depth=2'),
  })),
  { name: 'title', query: '?seed=123', viewport: DESKTOP, scene: 'title' },
  { name: 'title-debug', query: '?seed=123&debug=1', viewport: DESKTOP, scene: 'title' },
  { name: 'title-phone-landscape', query: '?seed=123', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'title' },
  { name: 'map-start', query: '?seed=123&scene=map&debug=1', viewport: DESKTOP, scene: 'map' },
  // ashVeins: a wide painting of the depths; cultMines: no painting yet, its light instead.
  ...['rootTangle', 'floodedCaves', 'oldCrypts', 'saltMines', 'fungalDeeps', 'ashVeins', 'cultMines', 'songChannels'].map((biome) => ({
    name: `discovery-${biome}`, query: `?seed=123&scene=map&vista=${biome}`, viewport: DESKTOP, scene: 'map',
    act: (page) => page.waitForTimeout(1700),
  })),
  { name: 'map-after-moves', query: '?seed=123&scene=map&debug=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await moveFarthest(page);
    // A walk can use up the whole turn's movement.
    if ((await page.evaluate(() => window.__hydra.reachableOnScreen())).length === 0) await endTurn(page);
    await moveFarthest(page);
  } },
  { name: 'map-shrine', query: '?seed=123&scene=map&near=shrine', viewport: DESKTOP, scene: 'map', act: async (page) => {
    // Step onto the shrine like a player: its blessing comes up.
    const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
    const shrine = points.find((p) => p.object === 'shrine');
    if (!shrine) throw new Error('No shrine next to the hydra');
    await goTo(page, shrine);
    await readThroughToShrine(page);
  } },
  // 2026-12-23 bug: a shrine on a deeper level showed no panel and the game hung.
  { name: 'map-shrine-deep', query: '?seed=123&scene=map&depth=2&near=shrine', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
    const shrine = points.find((p) => p.object === 'shrine');
    if (!shrine) throw new Error('No shrine next to the hydra on level -2');
    await goTo(page, shrine);
    await readThroughToShrine(page);
  } },
  { name: 'battle-start', query: '?seed=123&scene=battle&group=burningDetail', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('1'); // battles start paused; select the first head
  } },
  { name: 'battle-fight', query: '?seed=123&scene=battle&group=burningDetail&debug=1', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space'); // start the battle
    await page.waitForTimeout(16_000);
  } },
  { name: 'battle-combo', query: '?seed=123&scene=battle&group=burningDetail', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    // Like a player: send every head at the same enemy, start, and wait for the first combo to land.
    const { heads, enemies } = await page.evaluate(() => window.__hydra.battleSummary());
    const canvas = (await page.locator('canvas').boundingBox()) ?? { x: 0, y: 0, width: 640, height: 360 };
    const scale = canvas.width / 640;
    for (let i = 0; i < heads.length; i++) {
      await page.keyboard.press(String(i + 1));
      await page.mouse.click(canvas.x + enemies[0].x * scale, canvas.y + enemies[0].y * scale);
    }
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.__hydra.battleSummary().combos.length > 0, null, { timeout: 90_000 });
    await page.waitForTimeout(250);
  } },
  { name: 'battle-phone-landscape', query: '?seed=123&scene=battle&group=patrol', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForTimeout(12_000);
  } },
  { name: 'map-order', query: '?seed=123&scene=map&units=patrol,messenger', viewport: DESKTOP, scene: 'map' },
  { name: 'map-order-ghosts', query: '?seed=123&scene=map&units=patrol,messenger', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await moveFarthest(page);
  } },
  { name: 'map-order-attack', query: '?seed=123&scene=map&units=patrol', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await endTurn(page);
    // Old Mother Toad speaks while the hydra rests; then the patrol is upon her.
    for (let i = 0; i < 40 && !(await page.evaluate(() => window.__hydra.readyScenes.includes('battle'))); i++) {
      await readThrough(page);
      await page.waitForTimeout(400);
    }
    await page.waitForFunction(() => window.__hydra?.readyScenes.includes('battle'), null, { timeout: 15_000 });
    await page.waitForTimeout(800);
  } },
  { name: 'map-lair', query: '?seed=123&scene=map', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    const lair = (await page.evaluate(() => window.__hydra.inspectableOnScreen())).find((p) => p.object === 'lair');
    if (!lair) throw new Error('The lair is not there to tap');
    await tapGame(page, lair);
    await page.waitForFunction(() => window.__hydra.placePanel() !== null, null, { timeout: 5_000 });
    await page.waitForTimeout(300);
  } },
  { name: 'map-scout', query: '?seed=123&scene=map&zoom=0.7', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    const lair = (await page.evaluate(() => window.__hydra.inspectableOnScreen())).find((p) => p.object === 'lair');
    await tapGame(page, lair);
    await page.waitForFunction(() => window.__hydra.placePanel() !== null, null, { timeout: 5_000 });
    const scout = (await page.evaluate(() => window.__hydra.placePanel())).actions.find((a) => a.id === '__lair:scout');
    await tapGame(page, scout);
    // Three turns to hatch, then two of scouting.
    for (let i = 0; i < 5; i++) {
      await endTurn(page);
      await page.waitForFunction(() => !window.__hydra.mapBusy?.(), null, { timeout: 15_000 });
    }
    await readThrough(page);
    await page.waitForTimeout(400);
  } },
  { name: 'map-expedition', query: '?seed=123&scene=map&units=expedition,greatBurning', viewport: DESKTOP, scene: 'map' },
  { name: 'map-alert-stage', query: '?seed=123&scene=map&alert=55', viewport: DESKTOP, scene: 'map', act: endTurn },
  { name: 'map-phone-landscape', query: '?seed=123&scene=map', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'map' },
  // M2c: whole worlds at a glance (map revealed and zoomed out), with and without run modifiers.
  { name: 'world-123', query: '?seed=123&scene=map&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map' },
  { name: 'world-7', query: '?seed=7&scene=map&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map' },
  { name: 'world-2026', query: '?seed=2026&scene=map&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map' },
  { name: 'world-146-rare', query: '?seed=146&scene=map&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map' },
  { name: 'world-123-modifiers', query: '?seed=123&scene=map&reveal=1&zoom=0.45&modifiers=wetYear,myceliumBloom,oldWorkings', viewport: DESKTOP, scene: 'map' },
  { name: 'map-reveal-close', query: '?seed=123&scene=map&reveal=1&near=saltPlug', viewport: DESKTOP, scene: 'map' },
  { name: 'map-threshold', query: '?seed=123&scene=map&near=saltPlug', viewport: DESKTOP, scene: 'map', act: async (page) => tapThreshold(page, 'saltPlug') },
  { name: 'map-place', query: '?seed=99&scene=map&near=brineLake', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoPlace(page, 'brineLake');
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]); // drink
    await page.waitForTimeout(400);
  } },
  { name: 'map-place-phone', query: '?seed=7&scene=map&near=lostSurvey', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'map', act: async (page) => stepOntoPlace(page, 'lostSurvey') },
  // A travel plan, as in Heroes: one click on a hex several turns away shows the way and how many turns it takes.
  { name: 'map-journey', query: '?seed=123&scene=map&reveal=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await tapGame(page, { x: 450, y: 238 });
    await page.waitForTimeout(300);
  } },
  { name: 'map-landmark', query: '?seed=123&scene=map&near=sunkenOak', viewport: DESKTOP, scene: 'map' },
  // A look to try, off by default: terraces (?terraces=1), next to a chamber with a few of them.
  { name: 'map-terraces', query: '?seed=123&scene=map&reveal=1&near=saltSaint&terraces=1', viewport: DESKTOP, scene: 'map' },
  // The Undertow's current is drawn on the water, the way it carries the hydra.
  { name: 'map-undertow', query: '?seed=123&scene=map&reveal=1&near=undertow&zoom=2.5', viewport: DESKTOP, scene: 'map' },
  // Biome rules (GAME_DESIGN.md §9.2): spore clouds in the Fungal Deeps, and the land's rule on its card.
  // One step on from the Mother Cap (seed 99 has clouds around it): the land's card with its rule, then the clouds.
  { name: 'map-new-land-rule', query: '?seed=99&scene=map&near=motherCap', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepIntoNewLand(page);
    await page.waitForTimeout(2200);
  } },
  // The moment itself: the land's light sweeping out and its ground lighting up hex by hex.
  { name: 'map-land-reveal', query: '?seed=99&scene=map&near=motherCap', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepIntoNewLand(page);
    await page.waitForTimeout(900);
  } },
  { name: 'map-new-land-rule-phone', query: '?seed=99&scene=map&near=motherCap', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'map', act: async (page) => {
    await stepIntoNewLand(page);
    await page.waitForTimeout(3000);
  } },
  { name: 'map-spores', query: '?seed=99&scene=map&near=motherCap', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepIntoNewLand(page);
    await page.waitForTimeout(7500);
    for (let i = 0; i < 3; i++) {
      await readThrough(page);
      await page.waitForTimeout(800);
    }
  } },
  // M5: dialogues (Old Mother Toad, heads, the Serpent, an answer to pick) and events.
  { name: 'dialogue-toad', query: '?seed=123&scene=map', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await tapGame(page, { x: 590, y: 340 }); // End Turn in the lair: Old Mother Toad speaks
    await readDialogueTo(page, 1);
  } },
  { name: 'dialogue-heads', query: '?seed=123&scene=map&say=biomeOldCrypts', viewport: DESKTOP, scene: 'map', act: async (page) => readDialogueTo(page, 1) },
  { name: 'dialogue-serpent', query: '?seed=123&scene=map&say=serpentFirst', viewport: DESKTOP, scene: 'map', act: async (page) => readDialogueTo(page, 0) },
  { name: 'dialogue-choice', query: '?seed=123&scene=map&say=toadSerpent', viewport: DESKTOP, scene: 'map', act: async (page) => readDialogueTo(page, 99) },
  // M3: the heads meet the Master of the Order, and the Serpent hints at what eating him gives.
  { name: 'dialogue-master', query: '?seed=123&scene=map&say=firstMaster', viewport: DESKTOP, scene: 'map', act: async (page) => readDialogueTo(page, 3) },
  { name: 'dialogue-phone', query: '?seed=123&scene=map&say=afterFirstWin', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'map', act: async (page) => readDialogueTo(page, 0) },
  { name: 'map-event-site', query: '?seed=123&scene=map&near=event', viewport: DESKTOP, scene: 'map' },
  { name: 'event-panel', query: '?seed=123&scene=map&event=noviceChecklist', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  ...[
    ['channelEdge', 4], ['firstHiveCity', 7], ['firstHushedCity', 6], ['overzealousCamp', 2],
    ['discordantOutskirts', 1], ['oneCoilCheckpoint', 2], ['deafBrother', 2], ['lonelyCinderkin', 3],
    ['cinderEggs', 3], ['meltedTunnel', 3], ['hushedFootnote', 3], ['hushedBalcony', 4],
    ['streetOfInstruments', 5], ['hiveBuilders', 7],
  ].map(([event, depth]) => ({
    name: 'illustration-' + event, viewport: DESKTOP, scene: 'map', act: stepOntoEvent,
    query: '?scene=map&seed=123&event=' + event + (depth > 1 ? '&depth=' + depth : ''),
  })),
  // An illustrated event opens full screen with living light before its page (eventScenes.json).
  ...[
    ['noviceChecklist', 1], ['certifiedRelic', 1], ['groaningRock', 1], ['theDrummer', 1],
    ['nineCandles', 1], ['chalkWarning', 1], ['warmCrack', 1], ['titheBox', 1],
    ['lostPilgrim', 1], ['pillarOfSalt', 1], ['oldSkull', 1], ['emptyEgg', 1],
    ['deadLetterBox', 1], ['stillPool', 1], ['regulationFortyOne', 1], ['pedlarOfWrongNotes', 1],
    ['paleRing', 1], ['oldWallow', 1], ['reflectionWithHeads', 1], ['mushroomPickers', 1],
    ['chalkTally', 1], ['drawingFloor', 3], ['twoWheels', 3], ['stillLine', 3], ['standingWater', 4],
    ['openPipes', 5], ['roomWithNoEcho', 5], ['warmShaft', 4], ['notOurs', 5],
    ['hushedFootnote', 3], ['channelEdge', 4], ['cinderEggs', 3], ['streetOfInstruments', 5],
    ['visitDrownedChapel', 1], ['visitSunkenOak', 1], ['visitOssuaryCathedral', 1], ['visitSaltSaint', 1],
    ['visitMotherCap', 1], ['visitSilentBell', 1], ['visitHushedStair', 1], ['coldMachine', 3],
    ['oasisLastLamp', 3], ['lostPatrolQuarters', 5], ['lastKnight', 7],
    ['lastNote', 3], ['hushedCarving', 3], ['threeNotes', 2], ['shedCarapace', 3], ['risingDraught', 4],
    ['raidVillage', 1], ['raidEmptyVillage', 1], ['raidDoubtingVillage', 1], ['raidVillageBlows', 1],
    ['raidVillageWatch', 1], ['raidWatchtowerManned', 1], ['raidMill', 1], ['raidWatchtower', 1],
    ['scarecrowOfTheOrder', 1], ['villageWell', 1], ['pilgrimsOnTheRoad', 1], ['emptyField', 1],
    ['surveyStake', 1], ['surveyors', 1], ['surveyOffice', 1],
  ].map(([event, depth]) => ({
    name: 'event-scene-' + event, viewport: DESKTOP, scene: 'map',
    query: '?scene=map&seed=123&eventScene=1&event=' + event + '&depth=' + depth,
    act: async (page) => {
      const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
      const target = points.find((p) => p.object === 'event');
      if (!target) throw new Error('No event site next to the hydra');
      await goTo(page, target);
      // Some events start immediately, others wait for the first vista of a land.
      await page.waitForFunction(id => window.__hydra.illustratedEvent() === id, event, { timeout: 30000 });
      await page.waitForTimeout(1400);
    },
  })),
  ...[
    ['lostPatrolAsh', 3], ['lostPatrolChannels', 4], ['lostPatrolQuarters', 5], ['lostPatrolCity', 6],
    ['lastKnight', 7], ['oasisLastLamp', 3], ['oasisQuietChapel', 5],
  ].map(([event, depth]) => ({
    name: 'lost-order-' + event, viewport: DESKTOP, scene: 'map', act: readThrough,
    query: '?scene=map&seed=123&event=' + event + '&depth=' + depth + '&zoom=2.2',
  })),
  { name: 'book-places', query: '?scene=places&book=places&all=1', viewport: DESKTOP, scene: 'places' },
  { name: 'book-codex', query: '?scene=places&book=codex&all=1', viewport: DESKTOP, scene: 'places' },
  { name: 'book-ninefold', query: '?scene=places&book=codex&all=1', viewport: DESKTOP, scene: 'places', act: async (page) => {
    await tapGame(page, { x: 104 + 3 * 108, y: 116 + 140 });
    await page.waitForTimeout(400);
  } },
  { name: 'book-who', query: '?scene=places&book=who&all=1', viewport: DESKTOP, scene: 'places' },
  // The Order's entry, with its seal under the portrait.
  { name: 'book-who-order', query: '?scene=places&book=who&all=1', viewport: DESKTOP, scene: 'places', act: async (page) => {
    await tapGame(page, { x: 366, y: 93 });
    await page.waitForTimeout(400);
  } },
  { name: 'book-codex-open', query: '?scene=places&book=codex&all=1', viewport: DESKTOP, scene: 'places', act: async (page) => {
    const box = await page.locator('canvas').boundingBox();
    const s = box.width / 640;
    await page.mouse.click(box.x + (59 + 45) * s, box.y + (56 + 60) * s);
    await page.waitForTimeout(400);
  } },
  // Quest chains (quests.json): a giver, an heiress greeted for her mother, a locked choice that waits for a thing on
  // Toad's shelf, the wax seal over a step's site with the line under the prophecy, the journal and a chain's page.
  ...[
    ['overzealousCamp', 2], ['titheAssessment', 1], ['oasisLastLamp', 3],
    ['lettersLedge', 4], ['surveyors', 1], ['mirrorFirst', 5],
  ].map(([event, depth]) => ({
    name: 'quest-site-' + event, viewport: DESKTOP, scene: 'map', act: readThrough,
    query: '?scene=map&seed=123&event=' + event + '&depth=' + depth + '&zoom=2.2' + (depth === 1 ? '&near=muck' : ''),
  })),
  { name: 'quest-giver', query: '?seed=123&scene=map&event=titheAssessment', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'quest-heiress', query: '?seed=123&scene=map&flags=titheMet&event=titheAssessment', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'quest-locked', query: '?seed=123&scene=map&depth=3&flags=lampRequisition&event=lampReturn', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'quest-seal', query: '?seed=123&scene=map&depth=3&zoom=2&flags=lampRequisition&event=lampReturn', viewport: DESKTOP, scene: 'map', act: readThrough },
  // Walking away from a giver: the chain begins (news at the top), his site waits under its seal, the line follows it.
  { name: 'quest-begun', query: '?seed=123&scene=map&zoom=1.5&event=titheAssessment', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[panel.actions.length - 1]); // Leave it for now.
    await page.waitForTimeout(400);
    const result = await page.evaluate(() => window.__hydra.placePanel());
    if (result?.leave) await tapGame(page, result.leave);
    await page.waitForTimeout(600);
  } },
  { name: 'quest-journal', query: `?seed=123&scene=map&flags=${QUEST_FLAGS}`, viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await page.keyboard.press('j');
    await page.waitForFunction(() => window.__hydra?.readyScenes.includes('places'), null, { timeout: 10_000 });
    await page.waitForTimeout(500);
  } },
  { name: 'quest-page', query: `?seed=123&scene=map&flags=${QUEST_FLAGS}`, viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await page.keyboard.press('j');
    await page.waitForFunction(() => window.__hydra?.readyScenes.includes('places'), null, { timeout: 10_000 });
    await page.waitForTimeout(400);
    await tapGame(page, { x: 320, y: 74 + 44 });
    await page.waitForTimeout(400);
  } },
  { name: 'event-result', query: '?seed=123&scene=map&event=titheBox', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]); // break it open
    await page.waitForTimeout(400);
  } },
  // FTL-style events (2026-11-16): a second scene, a drawn set of wares, and a lead marked on the map.
  { name: 'event-scene-two', query: '?seed=123&scene=map&event=eelsInSession', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]); // take the floor
    await page.waitForTimeout(400);
  } },
  // Stakes without battles (GAME_DESIGN.md §10.1, §10.2, 2026-12-28): the Fraying bar, the prophecy and relics on the
  // map; an obsession's mad choice; a relic that shows a gamble's chance.
  { name: 'stakes-map', query: '?seed=123&scene=map&fraying=11&relics=titheReceipt,pilgrimsLantern,mudIdol', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await page.waitForTimeout(400);
  } },
  { name: 'stakes-mad-choice', query: '?seed=123&scene=map&event=titheBox&obsessions=countsThings&fraying=6', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'stakes-full', query: '?seed=123&scene=map&fraying=20&near=moisture', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await page.waitForTimeout(2600);
  } },
  { name: 'stakes-lost', query: '?seed=123&scene=map&fraying=20&near=moisture', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2600);
  } },
  { name: 'stakes-followed', query: '?seed=123&scene=map&fraying=20&near=moisture', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    // Lost in the Song for a few turns (madness.json lost.turnsBeforeDeath), then she follows it.
    for (let i = 0; i < 6 && !(await page.evaluate(() => window.__hydra.readyScenes.includes('generation'))); i++) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1500);
    }
    await page.waitForFunction(() => window.__hydra.readyScenes.includes('generation'), null, { timeout: 20_000 });
    await page.waitForTimeout(800);
  } },
  // The physics of the song (GAME_DESIGN.md §1, §10.1, 2026-12-30): a step of The Count, a place of silence and its
  // rest (the bar falls, the heads hear one heart), the silent room with an obsession to let go.
  { name: 'song-chalkTally', query: '?seed=123&scene=map&event=chalkTally', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'song-stillLine', query: '?seed=123&scene=map&event=stillLine&depth=3&fraying=8', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'song-stillLine-rest', query: '?seed=123&scene=map&event=stillLine&depth=3&fraying=8', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]); // rest on the line
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, after.leave);
    await page.waitForTimeout(900);
    // Past the new land's line to the heads hearing one heart, at its last line.
    for (let i = 0; i < 30; i++) {
      const talk = await page.evaluate(() => window.__hydra.dialogue?.() ?? null);
      if (talk === null || (talk.id === 'oneHeart' && talk.line === 3 && !talk.typing)) break;
      await tapGame(page, { x: 320, y: 120 });
      await page.waitForTimeout(500);
    }
  } },
  { name: 'song-stillLine-silence', query: '?seed=123&scene=map&event=stillLine&depth=3&fraying=8', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]);
    await page.waitForTimeout(400);
    await tapGame(page, (await page.evaluate(() => window.__hydra.placePanel())).leave);
    await page.waitForTimeout(600);
    await endTurn(page);
    await page.keyboard.press('c'); // the camera went to the other line it points to: back to the hydra
    await page.waitForTimeout(900);
  } },
  { name: 'song-room', query: '?seed=123&scene=map&event=roomWithNoEcho&depth=5&obsessions=countsThings&fraying=12', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  // The Counting Square: the game counts its lamps (src/scenes/countingSquare.ts); the scene ends on the line of forty.
  { name: 'song-countingSquare-scene', query: '?scene=map&seed=123&eventScene=1&event=countingSquare&depth=6', viewport: DESKTOP, scene: 'map', clock: true, act: async (page) => {
    const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
    const target = points.find((p) => p.object === 'event');
    if (!target) throw new Error('No event site next to the hydra');
    await goTo(page, target);
    await page.waitForFunction(() => window.__hydra.illustratedEvent() === 'countingSquare', null, { timeout: 30000 });
    // Game time, frame by frame (software drawing is slower than the scene): the lamps wake, then the line runs.
    const now = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(new Date(now + 50));
    await page.clock.runFor(3300);
  } },
  { name: 'song-countingSquare-map', query: '?seed=123&scene=map&event=countingSquare&depth=6&zoom=1.6', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'song-warmShaft', query: '?seed=123&scene=map&event=warmShaft&depth=4', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'stakes-chances', query: '?seed=123&scene=map&event=paleRing&relics=hushedBell', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'event-pedlar', query: '?seed=123&scene=map&event=pedlarOfWrongNotes', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'event-lead', query: '?seed=123&scene=map&event=knottedPrayers', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]); // follow the ribbons
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, after.leave); // Continue: the camera shows the lead
    await page.waitForTimeout(1200);
  } },
  // Curios (2026-12-23): a glowing thing to look into, its event, and the claw mark it keeps once visited.
  { name: 'curio-glow', query: '?seed=7&scene=map&near=drownedHelmet', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await page.waitForTimeout(600);
  } },
  { name: 'curio-event', query: '?seed=7&scene=map&near=drownedHelmet', viewport: DESKTOP, scene: 'map', act: async (page) => stepOntoCurio(page, 'drownedHelmet') },
  { name: 'curio-visited', query: '?seed=7&scene=map&near=drownedHelmet', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoCurio(page, 'drownedHelmet');
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]);
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, after.leave);
    await page.waitForTimeout(800);
    // Step off it, to see the mark.
    await readThrough(page);
    await page.waitForFunction(() => !window.__hydra.mapBusy?.(), null, { timeout: 15_000 });
    await moveFarthest(page);
    await readThrough(page);
    await page.waitForTimeout(600);
  } },
  { name: 'curio-event-markers', query: '?seed=7&scene=map&near=event&reveal=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await page.waitForTimeout(600);
  } },
  { name: 'place-visit-event', query: '?seed=11&scene=map&near=drownedChapel', viewport: DESKTOP, scene: 'map', act: async (page) => stepOntoPlace(page, 'drownedChapel') },
  // M5 thresholds of the story: the Sealed Door (a step of "The Silent Song") and a tunnel the Cinderkin melt.
  { name: 'sealed-door', query: '?seed=123&scene=map&near=sealedDoor', viewport: DESKTOP, scene: 'map', act: async (page) => tapThreshold(page, 'sealedDoor') },
  { name: 'sealed-door-open', query: '?seed=123&scene=map&near=sealedDoor&flags=hushedSongHeard', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await tapThreshold(page, 'sealedDoor');
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]); // hum the note
    await readDialogueTo(page, 2); // the Serpent's line
  } },
  { name: 'cinder-bore', query: '?seed=123&scene=map&near=sealedDoor&event=cinderSwarm&conditions=warmed', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    const panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]); // let them taste the warmth
    await page.waitForTimeout(600);
  } },
  { name: 'cinder-bore-map', query: '?seed=123&scene=map&near=sealedDoor&event=cinderSwarm&conditions=warmed', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    let panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]);
    await page.waitForTimeout(400);
    panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.leave); // Continue
    // The heads talk it over; then the map shows the glowing tunnel.
    for (let i = 0; i < 30 && (await page.evaluate(() => window.__hydra.dialogue?.() != null || window.__hydra.runSummary().talking)); i++) {
      await tapGame(page, { x: 320, y: 120 });
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(1200);
  } },
  // M3: the battle for the lair with Broodlings, the Order's new people, and the Great Burning's Master.
  { name: 'battle-lair', query: '?seed=123&scene=battle&group=knightsVigil&allies=3', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForTimeout(6000);
    await page.keyboard.press('Space');
  } },
  // Heads of level 3: the level on their cards, and they bite harder.
  { name: 'battle-veterans', query: '?seed=123&scene=battle&level=3&heads=biter,acidSpitter,mistBreather,screamer,glutton,spare,strangler,tender,lantern', viewport: DESKTOP, scene: 'battle' },
  { name: 'battle-tithe', query: '?seed=123&scene=battle&group=titheVisit', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForTimeout(7000);
    await page.keyboard.press('Space');
  } },
  { name: 'battle-great-burning', query: '?seed=123&scene=battle&group=greatBurning&allies=2', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForTimeout(5000);
    await page.keyboard.press('Space');
  } },
  { name: 'battle-serpent', query: '?seed=123&scene=battle&group=patrol&say=battleSmall', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForTimeout(1500);
  } },
  // M6: generations. The title of a saved game, the screen after a death, the Book of Lineages, an heiress greeted by
  // Old Mother Toad, her mother in a dream, and a marking shrine.
  { name: 'title-continue', query: '?seed=123', viewport: DESKTOP, scene: 'title', act: async (page) => {
    await tapGame(page, await page.evaluate(() => window.__hydra.buttons().begin));
    await page.waitForFunction(() => window.__hydra.readyScenes.includes('map'), null, { timeout: 15_000 });
    await page.waitForTimeout(800); // saved
    await page.reload();
    await page.waitForFunction(() => window.__hydra?.readyScenes.includes('title'), null, { timeout: 15_000 });
    await page.waitForTimeout(500);
  } },
  { name: 'generation', query: '?seed=123&scene=generation&ancestors=3&eggs=3', viewport: DESKTOP, scene: 'generation' },
  { name: 'generation-castle', query: '?seed=123&scene=generation&ancestors=3&eggs=2&castle=2', viewport: DESKTOP, scene: 'generation' },
  { name: 'generation-castle-empty', query: '?seed=123&scene=generation&ancestors=3&eggs=0&castle=2', viewport: DESKTOP, scene: 'generation' },
  { name: 'generation-phone', query: '?seed=123&scene=generation&ancestors=3&eggs=3', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'generation' },
  { name: 'generation-extinct', query: '?seed=123&scene=generation&ancestors=2&eggs=0&hidden=1', viewport: DESKTOP, scene: 'generation' },
  { name: 'book', query: '?seed=123&scene=book&ancestors=6', viewport: DESKTOP, scene: 'book' },
  // Its second page: the lands found, each with its own rule (GAME_DESIGN.md §9.2).
  { name: 'book-lands', query: '?seed=123&scene=book&ancestors=6', viewport: DESKTOP, scene: 'book', act: async (page) => {
    await tapGame(page, { x: 600, y: 334 });
    await page.waitForTimeout(400);
  } },
  { name: 'heiress-greeted', query: '?seed=123&scene=map&ancestors=3', viewport: DESKTOP, scene: 'map', act: async (page) => readDialogueTo(page, 1) },
  { name: 'dialogue-ancestor', query: '?seed=123&scene=map&ancestors=1&say=dreamDeeper', viewport: DESKTOP, scene: 'map', act: async (page) => readUntilDialogue(page, 'dreamDeeper') },
  { name: 'map-mark', query: '?seed=123&scene=map&near=mark', viewport: DESKTOP, scene: 'map', act: async (page) => {
    // Step onto the marking shrine like a player: it offers a mutation instead of a blessing.
    const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
    const shrine = points.find((p) => p.object === 'shrine');
    if (!shrine) throw new Error('No shrine next to the hydra');
    await goTo(page, shrine);
    await readThroughToShrine(page);
  } },
  // The depth levels (GAME_DESIGN.md §5.1): the stairs down on -1 (sealed before a Great Burning), and level -2.
  { name: 'depth-stairs-sealed', query: '?seed=123&scene=map&near=stairs', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
    const target = points.find((p) => p.object === 'stairs');
    if (!target) throw new Error('No stairs next to the hydra');
    await goTo(page, target);
    await waitForPanel(page);
    await page.waitForTimeout(300);
  } },
  // Space on the stairs she stands on, with their panel shut: she goes down without opening it again.
  { name: 'depth-space-stairs', query: '?seed=123&scene=map&depth=2&near=stairs', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    const target = (await page.evaluate(() => window.__hydra.reachableOnScreen())).find((p) => p.object === 'stairs');
    if (!target) throw new Error('No stairs next to the hydra');
    await goTo(page, target);
    await waitForPanel(page);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    // Next turn, as when her movement ran out on the stairs.
    await endTurn(page);
    await readThrough(page);
    const before = await page.evaluate(() => window.__hydra.readyScenes.filter((s) => s === 'map').length);
    await page.keyboard.press(' ');
    await page.waitForFunction((n) => window.__hydra.readyScenes.filter((s) => s === 'map').length > n, before, { timeout: 20_000 });
    await page.waitForTimeout(1500);
    await readThrough(page);
  } },
  { name: 'depth-landing', query: '?seed=123&scene=map&depth=2', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'depth-world', query: '?seed=123&scene=map&depth=2&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'depth-5-world', query: '?seed=123&scene=map&depth=5&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'depth-4-world', query: '?seed=123&scene=map&depth=4&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'depth-4-close', query: '?seed=123&scene=map&depth=4&reveal=1&zoom=1.3', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'depth-5-close', query: '?seed=123&scene=map&depth=5&reveal=1&zoom=1.3', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'depth-6-close', query: '?seed=123&scene=map&depth=6&reveal=1&zoom=1.6', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'depth-6-world', query: '?seed=123&scene=map&depth=6&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'city-discovery', query: '?scene=map&seed=123&depth=6&vista=hushedCity', viewport: DESKTOP, scene: 'map', act: page => page.waitForTimeout(1700) },
  ...['spokes', 'canals', 'longStreets'].map(city => ({
    name: 'city-' + city, query: `?scene=map&depth=6&city=${city}&seed=123&reveal=1&zoom=1.1`, viewport: DESKTOP, scene: 'map', act: readThrough,
  })),
  // The Discordant and the Cinderkin (2026-12-22): a camp on -2 and its panel, a fight with the One Coil, a Cinderkin shaft.
  { name: 'depth-camp-map', query: '?seed=123&scene=map&depth=2&event=overzealousCamp&zoom=1.6', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'depth-camp-panel', query: '?seed=123&scene=map&depth=2&event=overzealousCamp', viewport: DESKTOP, scene: 'map', act: stepOntoEvent },
  { name: 'depth-onecoil-battle', query: '?seed=123&scene=battle&group=oneCoilWardens', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForTimeout(5000);
  } },
  { name: 'depth-cinderkin-battle', query: '?seed=123&scene=battle&group=cinderDroneAlone', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForTimeout(5000);
  } },
  { name: 'depth-cinderkin-shaft', query: '?seed=123&scene=map&depth=3&event=lonelyCinderkin&conditions=warmed&zoom=1.6', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoEvent(page);
    let panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.actions[0]); // offer it your warmth
    await page.waitForTimeout(400);
    panel = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, panel.leave);
    await page.waitForTimeout(800);
  } },
  // The surface (M4).
  { name: 'surface-start', query: '?seed=123&scene=map&surface=1&debug=1', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'surface-world', query: '?seed=123&scene=map&surface=1&reveal=1&zoom=0.45', viewport: DESKTOP, scene: 'map', act: readThrough },
  // Without reveal: what she knows on climbing up, the castle and the burning shrines seen from afar.
  { name: 'surface-afar', query: '?seed=123&scene=map&surface=1&zoom=0.45', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'surface-shrine', query: '?seed=123&scene=map&surface=1&near=flameShrine', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'surface-castle-night', query: '?seed=123&scene=map&surface=1&near=castle&night=1', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'surface-village', query: '?seed=123&scene=map&surface=1&near=village', viewport: DESKTOP, scene: 'map', act: readThrough },
  // Raids (GAME_DESIGN.md §5.6, deeds.json): stepping onto a village opens its raid; ruins trampled and drowned.
  { name: 'raid-village', query: '?seed=123&scene=map&surface=1&near=village&zoom=2', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
    const target = points.find((p) => p.object === 'settlement');
    if (!target) throw new Error('No village next to the hydra');
    await goTo(page, target);
    await waitForPanel(page);
    await page.waitForTimeout(300);
  } },
  { name: 'raid-trampled', query: '?seed=123&scene=map&surface=1&near=village&raided=trampled&zoom=2', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'raid-drowned', query: '?seed=123&scene=map&surface=1&near=village&raided=drowned&zoom=2', viewport: DESKTOP, scene: 'map', act: readThrough },
  { name: 'raid-emptied', query: '?seed=123&scene=map&surface=1&near=village&raided=emptied&zoom=2', viewport: DESKTOP, scene: 'map', act: readThrough },
  // A raid played out (raidShow.json): in the middle of it, and the trampled one also from the real panel.
  ...['trampled', 'drowned', 'emptied'].map((mark) => ({
    name: `raid-show-${mark}`, query: `?seed=123&scene=map&surface=1&near=village&raided=${mark}&raidShow=1&zoom=2`, viewport: DESKTOP, scene: 'map', act: async (page) => {
      await readThrough(page);
      if (!(await page.evaluate(() => window.__hydra.playRaidShow()))) throw new Error('No raid to show');
      await page.waitForTimeout(mark === 'trampled' ? 1250 : 900);
    },
  })),
  { name: 'raid-show-panel', query: '?seed=123&scene=map&surface=1&near=village&zoom=2', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
    const target = points.find((p) => p.object === 'settlement');
    if (!target) throw new Error('No village next to the hydra');
    await goTo(page, target);
    await waitForPanel(page);
    // The first choice at each step (a raid may have steps) until the panel can be closed.
    let panel = await page.evaluate(() => window.__hydra.placePanel());
    for (let step = 0; step < 4 && panel?.actions.some((a) => a.enabled); step++) {
      await tapGame(page, panel.actions.find((a) => a.enabled));
      await page.waitForTimeout(500);
      panel = await page.evaluate(() => window.__hydra.placePanel());
    }
    await tapGame(page, panel.leave);
    await page.waitForTimeout(1300);
  } },
  { name: 'surface-passage-panel', query: '?seed=123&scene=map&near=passage', viewport: DESKTOP, scene: 'map', act: stepOntoPassage },
  { name: 'surface-climbed', query: '?seed=123&scene=map&near=passage', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await stepOntoPassage(page);
    const { actions } = await page.evaluate(() => window.__hydra.placePanel());
    await tapGame(page, actions[0]);
    // The map scene starts again, on the surface.
    await page.waitForFunction(() => window.__hydra.readyScenes.filter((s) => s === 'map').length >= 2, null, { timeout: 20_000 });
    await page.waitForTimeout(800);
    await readThrough(page);
  } },
  { name: 'surface-walk', query: '?seed=123&scene=map&surface=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await moveFarthest(page);
    await readThrough(page);
  } },
  { name: 'surface-exhale', query: '?seed=123&scene=map&surface=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await moveFarthest(page);
    await readThrough(page);
    await page.keyboard.press('m');
    await page.waitForTimeout(900);
  } },
  { name: 'surface-phone', query: '?seed=123&scene=map&surface=1', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'map', act: readThrough },
  // A battle on the surface in mist: clouds round the body at the start; a Censer Priest swings, a Brazier Bearer sets a brazier down.
  { name: 'battle-surface-start', query: '?seed=123&scene=battle&surface=1&group=shrineVigil&heads=mistBreather,screamer,glutton', viewport: DESKTOP, scene: 'battle' },
  { name: 'battle-surface-fight', query: '?seed=123&scene=battle&surface=1&group=shrineVigil&heads=mistBreather,screamer,glutton&speed=3', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForFunction(() => (window.__hydra.battleSummary?.().tick ?? 0) > 20 * 19, null, { timeout: 60_000 });
    await page.keyboard.press('Space');
  } },
  // A Brazier Bearer's braziers: dry ground round them, and no mist near them.
  { name: 'battle-surface-brazier', query: '?seed=123&scene=battle&surface=1&group=brazierCrew&heads=biter,acidSpitter&speed=3', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForFunction(() => (window.__hydra.battleSummary?.().tick ?? 0) > 20 * 9, null, { timeout: 60_000 });
    await page.keyboard.press('Space');
  } },
  // The castle (M7): its panel at the walls, shut and open; its battles in the yard and in the cathedral, with the
  // Eternal Flame; the ending and the victorious lineage in the Book.
  { name: 'castle-shut', query: '?seed=123&scene=map&surface=1&near=castle', viewport: DESKTOP, scene: 'map', act: tapCastle },
  { name: 'castle-open', query: '?seed=123&scene=map&surface=1&near=castle&castle=1', viewport: DESKTOP, scene: 'map', act: tapCastle },
  { name: 'castle-battle-gate', query: '?seed=123&scene=battle&castle=0', viewport: DESKTOP, scene: 'battle' },
  { name: 'castle-battle-cathedral', query: '?seed=123&scene=battle&castle=2&heads=biter,acidSpitter,mistBreather,screamer', viewport: DESKTOP, scene: 'battle' },
  { name: 'castle-battle-fight', query: '?seed=123&scene=battle&castle=2&heads=biter,acidSpitter,mistBreather,screamer&speed=3', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.keyboard.press('Space');
    await page.waitForFunction(() => (window.__hydra.battleSummary?.().tick ?? 0) > 20 * 12, null, { timeout: 60_000 });
    await page.keyboard.press('Space');
  } },
  { name: 'castle-ending', query: '?seed=123&scene=ending', viewport: DESKTOP, scene: 'ending', act: async (page) => {
    await page.waitForTimeout(7000);
  } },
  { name: 'castle-ending-phone', query: '?seed=123&scene=ending', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'ending', act: async (page) => {
    await page.waitForTimeout(7000);
  } },
  { name: 'castle-book', query: '?seed=123&scene=ending', viewport: DESKTOP, scene: 'ending', act: async (page) => {
    const { book } = await page.evaluate(() => window.__hydra.buttons());
    await tapGame(page, book);
    await page.waitForFunction(() => window.__hydra.readyScenes.includes('book'), null, { timeout: 10_000 });
    await page.waitForTimeout(400);
  } },
  // The tutorial (tutorial.json): the guide's two pages at the start of the first run, and a tip during play.
  { name: 'tutorial-guide-1', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await openGuide(page);
    await page.waitForTimeout(1800);
  } },
  { name: 'tutorial-guide-flight', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await openGuide(page);
    await page.waitForTimeout(1800);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(350);
  } },
  { name: 'tutorial-guide-2', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => guideStep(page, 1) },
  { name: 'tutorial-guide-3', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => guideStep(page, 2) },
  { name: 'tutorial-guide-4', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => guideStep(page, 3) },
  { name: 'tutorial-guide-5', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => guideStep(page, 4) },
  { name: 'tutorial-guide-9', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => guideStep(page, 8) },
  { name: 'tutorial-guide-phone', query: '?seed=123&scene=map&tutorial=1', viewport: { width: 844, height: 390 }, dpr: 2, scene: 'map', act: async (page) => {
    await openGuide(page);
    await page.waitForTimeout(1800);
  } },
  { name: 'tutorial-tip', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await openGuide(page);
    await page.keyboard.press('Escape');
    await moveFarthest(page);
    await readThrough(page);
    await moveFarthest(page).catch(() => {});
    await readThrough(page);
    await page.waitForFunction(() => window.__hydra.tip?.() != null, null, { timeout: 20_000 });
    await page.waitForTimeout(400);
  } },
  { name: 'tutorial-tip-place', query: '?seed=99&scene=map&near=brineLake&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await openGuide(page);
    await page.keyboard.press('Escape');
    await stepOntoPlace(page, 'brineLake');
    await page.waitForFunction(() => window.__hydra.tip?.() != null, null, { timeout: 20_000 });
    await page.waitForTimeout(400);
  } },
  { name: 'tutorial-menu', query: '?seed=123&scene=map&tutorial=1', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await openGuide(page);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  } },
  ...worldScenes.map(({ id, query }) => ({
    name: 'world-scene-' + id, query: '?' + query, viewport: DESKTOP, scene: 'map',
    act: async (page) => {
      await page.waitForFunction(id => window.__hydra.illustratedEvent?.() === 'world:' + id, id, { timeout: 30000 });
      await page.waitForTimeout(1400);
    },
  })),
  // World events (worldEvents.json): a tremor announced (the card up top, clear of the grit falling on the spot),
  // then a turn later the tunnel comes down; the test panel's controls for them.
  { name: 'world-event-warning', query: '?seed=5&scene=map&near=muck&worldEvent=warn:tremor', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await waitForWorldEventCard(page, true);
  } },
  { name: 'world-event-tremor', query: '?seed=5&scene=map&near=muck&worldEvent=warn:tremor', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await waitForWorldEventCard(page, true);
    await page.keyboard.press('Enter');
    await waitForWorldEventCard(page, false);
  } },
  // A world event with its own picture (pack 12) opens full screen first, the first time it happens.
  ...[['tremor', 1]].map(([id, depth]) => (
    { name: 'world-event-scene-' + id, query: `?seed=5&scene=map&near=muck&eventScene=1&depth=${depth}&worldEvent=warn:${id}`, viewport: DESKTOP, scene: 'map', act: async (page) => {
      await waitForWorldEventCard(page, true);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(2500);
    } })),
  { name: 'world-event-test-panel', query: '?seed=5&scene=map', viewport: DESKTOP, scene: 'map', act: async (page) => {
    await readThrough(page);
    await page.keyboard.press('F2');
    await page.waitForTimeout(600);
    await tapGame(page, { x: 551, y: 59 }); // the Map page
    await page.waitForTimeout(600);
  } },
  // Exposed: no mist, and the board says the heads hit softer.
  { name: 'battle-surface-exposed', query: '?seed=123&scene=battle&surface=1&exposed=1&group=censerWalk', viewport: DESKTOP, scene: 'battle', act: async (page) => {
    await page.waitForTimeout(300);
  } },
];

/** Opens the guide and presses Next until step `n` (from 0) is up and has come in. */
async function guideStep(page, n) {
  await openGuide(page);
  for (let i = 0; i < n; i++) {
    await page.waitForFunction(() => !window.__hydra.guideBusy?.(), null, { timeout: 10_000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction((step) => window.__hydra.guidePage?.() === step, i + 1, { timeout: 10_000 });
  }
  await page.waitForTimeout(1800);
}

/** Waits for the tutorial's guide to open by itself (after the first dialogue, read through). */
async function openGuide(page) {
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(() => window.__hydra.guidePage?.() != null)) break;
    await readThrough(page);
    await page.waitForTimeout(250);
  }
  await page.waitForFunction(() => window.__hydra.guidePage?.() != null, null, { timeout: 10_000 });
  await page.waitForTimeout(400);
}

/** Steps onto the Passage next to the hydra (?near=passage), and waits for its panel. */
async function stepOntoPassage(page) {
  await readThrough(page);
  const points = await page.evaluate(() => window.__hydra.reachableOnScreen());
  const target = points.find((p) => p.object === 'passage');
  if (!target) throw new Error('No Passage next to the hydra');
  await goTo(page, target);
  await waitForPanel(page);
  await page.waitForTimeout(300);
}

const OUT_DIR = 'docs/screens';
// `HYDRA_FONTS=book npm run shots -- title` adds ?fonts=book (src/ui/fonts.ts) to every shot and saves it as
// title-fonts-book.png, to compare font sets on the same screens.
const FONTS = process.env.HYDRA_FONTS ?? '';
await mkdir(OUT_DIR, { recursive: true });

const server = await preview({ preview: { port: 4173, strictPort: false }, logLevel: 'warn' });
const baseUrl = server.resolvedUrls?.local[0] ?? 'http://localhost:4173/';
// Software WebGL, because the server has no graphics card.
const browser = await chromium.launch({ channel: process.env.HYDRA_CHROME_CHANNEL, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const errors = [];
try {
  // `npm run shots -- map world` takes only the shots whose names start with one of these words.
  const only = process.argv.slice(2);
  for (const shot of SHOTS.filter((s) => only.length === 0 || only.some((word) => s.name.startsWith(word)))) {
    const page = await browser.newPage({ viewport: shot.viewport, deviceScaleFactor: shot.dpr ?? 1 });
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`[${shot.name}] ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`[${shot.name}] ${err.message}`));

    if (shot.clock) await page.clock.install();
    await page.goto(new URL(FONTS ? `${shot.query}${shot.query.includes('?') ? '&' : '?'}fonts=${FONTS}` : shot.query, baseUrl).href);
    await page.waitForFunction((scene) => window.__hydra?.readyScenes.includes(scene), shot.scene, { timeout: 60_000 });
    await page.waitForTimeout(500); // let the first frames render
    if (shot.act) await shot.act(page);
    const file = `${OUT_DIR}/${shot.name}${FONTS ? `-fonts-${FONTS}` : ''}.png`;
    await page.screenshot({ path: file });
    console.log(`saved ${file}`);
    await page.close();
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

if (errors.length > 0) {
  console.error('Browser errors:\n' + errors.join('\n'));
  process.exit(1);
}
