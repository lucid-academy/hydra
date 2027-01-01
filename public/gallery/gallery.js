// The art catalogue is independent of the run. Only links into the game load Phaser.
import { worldScenes } from './worldScenes.js';

// TODO(design): names and descriptions follow depths.json and the biome discovery pages.
const lands = {
  cultMines: {
    name: 'Discordant Workings', level: 2, seed: 9, near: 'markedStones',
    line: 'Someone dug here for salt, then kept digging for a sound only they could hear.',
    landmark: 'The Coil Pit',
    clumps: { headframe: 'Mine headframe', scrawlwall: 'Scrawled wall', dormitory: 'Sleeping quarters' },
    terrain: { mud: 'Trampled mud', salt: 'Salt crust', water: 'Flooded workings' },
  },
  ashVeins: {
    name: 'Ash Veins', level: 3, near: 'stairs',
    line: 'The rock here is warm, as if something has only just left.',
    landmark: 'The empty shell',
    clumps: { spires: 'Basalt spires', vents: 'Sulphur vents', buriedPipes: 'Buried pipes' },
    terrain: { mud: 'Volcanic ash', salt: 'Fractured basalt', water: 'Hot springs' },
    finds: { map_trace_cinderTunnel: 'Melted tunnel', map_trace_shedCarapace: 'Shed carapace', map_trace_cinderEggs: 'Cinderkin eggs' },
  },
  songChannels: {
    name: 'Song Channels', level: 4, seed: 312, near: 'saltPlug',
    line: 'Shafts as wide as cathedrals, cut to carry a sound upwards. Somebody built this. Somebody very patient, and very loud.',
    landmark: 'The Throat',
    clumps: { ledgeHouse: 'Cliff dwelling', brokenBridge: 'Broken bridge', mouth: 'Channel mouth' },
    ruins: { buriedHouse: 'Buried house', pipeRun: 'Speaking tube', fallenDome: 'Fallen listening dome' },
    terrain: { mud: 'Grooved stone', salt: 'Scree', water: 'Shallow current' },
    finds: { map_place_overlook: 'The overlook', map_place_songMouth: 'Song mouth' },
  },
  hushedRuins: {
    name: 'Hushed Quarters', level: 5, seed: 9, near: 'larvaClutch',
    line: 'Streets. Doors at the wrong height. Nobody home for a very long time.',
    landmark: 'The silent engine',
    clumps: { organ: 'Organ pipes', aqueduct: 'Broken aqueduct', houses: 'Empty houses' },
    ruins: { buriedStreet: 'Half-buried street', brokenTower: 'Broken tower', meltedCorner: 'Melted corner' },
    terrain: { mud: 'Worn paving', salt: 'Broken stone', water: 'Condensation' },
    finds: { map_place_hushedMask: 'Mask of the Hushed', map_place_quietRoom: 'The quiet room' },
  },
  hushedCity: {
    name: 'The Hushed City', level: 6, seed: 123,
    line: 'Every street leads to a listening post. Nothing answers.',
    plans: { spokes: 'The Spoked City', canals: 'The City of Canals', longStreets: 'The City of Long Streets' },
    landmark: 'Resonance tower',
    clumps: { organHall: 'Organ hall', amphitheatre: 'Amphitheatre' },
    houses: {
      tallHouse: 'Tall house', drumHouse: 'Drum house', bridgedHouses: 'Bridged houses',
      workshop: 'Pipe workshop', listeningDome: 'Listening dome', meltedHouse: 'Melted house',
    },
    terrain: { mud: 'Worn flagstones', salt: 'Salt-dusted paving', water: 'Flooded street' },
  },
  hiveCathedrals: {
    name: 'Hive Cathedrals', level: 7, seed: 2026, near: 'sealedDoor',
    line: 'Vaults of cooled lava, built by something that has never seen a cathedral and got it right anyway.',
    landmark: 'Heart of the hive',
    clumps: { spires: 'Black glass spires', nursery: 'Nursery', melted: 'Devoured engine' },
    terrain: { mud: 'Folded lava', water: 'Black pool' },
    finds: { map_cinderkin_drone: 'Cinderkin drone', map_cinderkin_swarm: 'Cinderkin swarm', dialogue_cinderkinQueen: 'The Cinderkin Queen' },
  },
};

const chapters = {
  ...lands, instruments: { name: 'Instruments' }, discordant: { name: 'The Discordant' }, passages: { name: 'Passages' },
  encounters: { name: 'Encounters' }, events: { name: 'Events' }, world: { name: 'World events' },
  song: { name: 'The Count' }, codex: { name: 'Codex' },
  talents: { name: 'Talents' }, life: { name: 'Life' }, surface: { name: 'Surface' },
  raids: { name: 'Raids' }, quests: { name: 'Quests' }, lost: { name: 'The Lost Order' }, playtest: { name: 'Playtest' },
};
const ids = Object.keys(chapters);
const main = document.querySelector('main');
const nav = document.querySelector('nav');
const dialog = document.querySelector('dialog');
const large = document.querySelector('#large');
const caption = document.querySelector('#caption');
caption.setAttribute('aria-live', 'polite');
// On phones the wide paintings can pan independently of the dialog controls.
const viewport = document.createElement('div');
viewport.className = 'image-viewport';
large.replaceWith(viewport);
viewport.append(large);
let selected;
let stopMotion;

function plate(key, name, layout = '', description = '') {
  const button = document.createElement('button');
  button.className = 'plate ' + layout;
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', 'Enlarge ' + name);
  if (description) button.setAttribute('aria-description', description);
  const image = new Image();
  const portrait = key.startsWith('dialogue_') && key !== 'dialogue_grandMaster';
  image.src = portrait ? '../portraits/' + key.slice(9) + '.png' : '../images/' + key + '.png';
  image.alt = description || (layout === 'vista' ? name : '');
  if (!/^(dialogue|codex)_/.test(key) || key.startsWith('codex_seal_')) image.className = 'pixel';
  if (key.startsWith('event_')) image.classList.add('event-art');
  if (key.startsWith('map_order_')) image.classList.add('lost-figure');
  if (key.startsWith('scene_generationEnd')) image.classList.add('generation-art');
  if (layout === 'quest-giver') image.height = 30;
  if (layout === 'talent-icon' || layout === 'seal' || layout === 'quest-giver') image.classList.add('small-icon');
  button.append(image);
  if (layout !== 'vista' && layout !== 'instrument') button.append(name);
  button.onclick = () => {
    selected = button;
    large.src = caption.href = image.src;
    large.className = image.className;
    large.alt = description;
    caption.textContent = name + ' ↗';
    if (!dialog.open) dialog.showModal();
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
  };
  return button;
}

function sceneGroup(heading, hint, cards) {
  const intro = document.createElement('div');
  intro.className = 'intro';
  intro.innerHTML = `<h2>${heading}</h2><p>${hint}</p>`;
  const gallery = document.createElement('div');
  gallery.className = 'event-grid';
  for (const { key, title, description, label, action, query } of cards) {
    const figure = document.createElement('figure');
    const info = document.createElement('figcaption');
    info.innerHTML = `<div><span class="depth">${label}</span><h3>${title}</h3></div>
      <a href="../?${query}" aria-label="${action} for ${title}">${action} ↗</a>`;
    figure.append(plate(key, title, 'vista', description), info);
    gallery.append(figure);
  }
  main.append(intro, gallery);
}

// TODO(design): gallery headings, notes and descriptions. Event titles follow events.json.
const coldMachine = [3, 'coldMachine', 'The Cold Machine', 'A wheel valve sits above a short brass spout. Water drips into a pool below.'];
const generation = 'seed=123&scene=generation&ancestors=3&eggs=';
const lineages = [
  {
    key: 'scene_generationEnd', title: 'The Last Clutch', label: 'In the lair',
    description: 'Two cream-white eggs cast pale reflections in the water beside an empty nest.',
    action: 'Open page', query: generation + '2',
  },
  {
    key: 'scene_generationEnd_castle', title: 'The Flame Above', label: 'After the assault',
    description: 'The Eternal Flame lights the far end of the pool. Closer to the nest, two pale eggs glow.',
    action: 'Open page', query: generation + '2&castle=2',
  },
  {
    key: 'scene_generationEnd_empty', title: 'The Empty Nest', label: 'No eggs left',
    description: 'A nest of reeds stands at the water’s edge. Nothing lights the water beneath it.',
    action: 'Open page', query: generation + '0',
  },
];

function eventCard([level, id, title, description]) {
  const label = Object.values(lands).find(land => land.level === level)?.name ?? 'Upper Dark';
  return {
    key: 'event_' + id, title, description, label, action: 'Open map',
    // At the lair its foreground reeds can hide the adjacent event marker.
    query: `scene=map&seed=123&eventScene=1&event=${id}` + (level === 1 ? '&near=muck&zoom=1.65' : '&depth=' + level),
  };
}

// TODO(design): captions for the song and places of silence.
function showCount() {
  sceneGroup('The Count', 'Open the map and step onto the marker to see the song move.', [
    [1, 'chalkTally', 'Tally Marks', 'A miner has been keeping count. The lowest chalk marks are fresh.'],
    [3, 'drawingFloor', 'The Floor That Draws', 'Ash jumps on a thin slab spanning a hollow.'],
    [3, 'twoWheels', 'Two Wheels', 'A draught turns two wheels, each with a single tooth of green stone.'],
    [4, 'standingWater', 'Water Standing in Cells', 'A turquoise shaft of light catches the peaks of a trembling pool.'],
    [5, 'openPipes', 'Thirteen Pipes', 'Grey felt plugs stop some of the pipes. Each open one bears a mark.'],
    [6, 'countingSquare', 'The Counting Square', 'From the tower, a bare square awaits the first light.'],
    [4, 'warmShaft', 'The Warm Shaft', 'Rings of grit lie on the smooth lip of a shaft.'],
    [5, 'notOurs', 'Not Ours', 'The last row of marks cuts deeper into the tablet.'],
  ].map(eventCard));
  sceneGroup('Places of silence', 'One was found. The other was grown.', [
    [3, 'stillLine', 'A Still Line', 'A ridge of dust divides the space between two channels.'],
    [5, 'roomWithNoEcho', 'A Room With No Echo', 'Felt wedges point inwards around an empty bench.'],
  ].map(eventCard));
  section('On the map', {
    map_place_stillLine: 'A Still Line', map_place_feltRoom: 'A Room With No Echo',
    map_landmark_countingSquare: 'The Counting Square',
  }, 3);
  section('Where dust settles', { map_patches_stillDust: 'Spores, ash and salt' }, 1, 'wide');
}

function showWorld() {
  for (const [heading, hint, levels] of [
    ['Above ground', 'Open a scene to see the event happen at the start of a turn.', [0]],
    ['The upper dark', 'Water, stone, roots and the people who listen.', [1, 2]],
    ['Ash and the channels', 'Watch the grit and the water.', [3, 4]],
    ['Below the channels', 'Empty streets, then a hall full of sleepers.', [5, 6, 7]],
  ]) {
    sceneGroup(heading, hint, worldScenes.filter(scene => levels.includes(scene.level)).map(scene => ({
      ...scene, action: 'Play scene',
      label: scene.level === 0 ? 'Surface' : Object.values(lands).find(l => l.level === scene.level)?.name ?? 'Upper Dark',
    })));
  }
}

function showEvents() {
  function onMap(heading, rows) {
    sceneGroup(heading, 'Open a map and step onto the event marker.', rows.map(eventCard));
  }

  onMap('Under the swamp', [
    [1, 'noviceChecklist', 'A Novice with a Checklist', 'A novice searches his habit for a pencil. His checklist reaches his boots.'],
    [1, 'certifiedRelic', 'A Certified Relic', 'A bone lies on straw beside a folded certificate.'],
    [1, 'groaningRock', 'Groaning Rock', 'The roof sheds a little grit. A much larger piece still holds.'],
    [1, 'theDrummer', 'The Drummer', 'A man beats a shield laid flat across his knees.'],
    [1, 'nineCandles', 'Nine Candles', 'Nine cold wicks surround an offering of fish heads.'],
    [1, 'chalkWarning', 'A Warning in Chalk', 'A lone serpent survives the chalk strokes that cross out its rival.'],
    [1, 'warmCrack', 'A Warm Crack', 'Only the stones next to the red seam are dry.'],
    [1, 'titheBox', 'The Tithe Box', 'An iron collection box stands below an empty lamp niche.'],
    [1, 'lostPilgrim', 'A Lost Pilgrim', 'A pilgrim sits against the wall beside the remains of his candles.'],
    [1, 'pillarOfSalt', 'A Pillar of Salt', 'A brother made of salt holds a lantern made of the same.'],
    [1, 'oldSkull', 'An Old Skull', 'Water has collected in one of the skull’s many eye sockets.'],
    [1, 'emptyEgg', 'An Empty Egg', 'A trail runs away from a broken shell in the mud.'],
    [1, 'deadLetterBox', 'The Dead Letter Box', 'Webs stretch over a box too full to close.'],
    [1, 'stillPool', 'A Still Pool', 'A single drop hangs above a perfect reflection.'],
    [1, 'regulationFortyOne', 'Regulation Forty-One', 'A notice with three seals hangs by a narrow footbridge.'],
    [1, 'pedlarOfWrongNotes', 'The Pedlar of Wrong Notes', 'Tin hangs from a pedlar’s hat above a cart full of curiosities.'],
  ]);
  onMap('Mud, water and pale caps', [
    [1, 'paleRing', 'A Ring of Pale Caps', 'The dust inside a ring of mushrooms lies untouched.'],
    [1, 'oldWallow', 'An Old Wallow', 'Something large has worn a hollow in the mud.'],
    [1, 'reflectionWithHeads', 'A Reflection', 'The water reflects more heads than lean over it.'],
    [1, 'mushroomPickers', 'The Mushroom Pickers', 'Two novices handle the mushrooms with long wooden tongs.'],
  ]);
  onMap('Places', [
    [1, 'visitDrownedChapel', 'The Drowned Chapel', 'A bell tower rises from black water. The rest of the chapel is below.'],
    [1, 'visitSunkenOak', 'The Sunken Oak', 'An oak hangs by its roots from a hole in the cave roof. Its crown has taken to the mud.'],
    [1, 'visitOssuaryCathedral', 'The Ossuary Cathedral', 'One candle burns in a cathedral with skulls for bricks and thighbones for arches.'],
    [1, 'visitSaltSaint', 'The Salt Saint', 'A miner of pink salt holds his pick aloft. Someone has left him a smaller one.'],
    [1, 'visitMotherCap', 'The Mother Cap', 'Violet light and pale spores fall from the gills of a mushroom the size of a tower.'],
    [1, 'visitSilentBell', 'The Silent Bell', 'A great bronze bell hangs between pillars covered in fungus. It has no clapper. The dust stirs anyway.'],
    [1, 'visitHushedStair', 'The Hushed Stair', 'Turquoise steps descend beyond a stone door. Someone left a chalk mark and a candle stub.'],
  ]);
  onMap('Moments in the Depths', [
    [2, 'threeNotes', 'Three Notes', 'Three chalk notes on a mine wall, corrected several times. There is very little candle left.'],
    [3, 'hushedCarving', 'A Carving in the Rock', 'Water runs over a carving of tall figures around a coil. The chalk mark beside them is newer.'],
    coldMachine,
    [3, 'lastNote', 'The Last Note', 'A bronze mask lies face up in the dust. Its eyes are closed. There is no mouth.'],
    [3, 'shedCarapace', 'A Shed Shell', 'The split edges of a Cinderkin shell still glow. Its owner has left.'],
    [4, 'risingDraught', 'The Draught Upwards', 'A red ribbon tied to a stake at the brink of a shaft points straight up.'],
  ]);
  sceneGroup('From the Book of Lineages', 'The lair after a mother dies.', lineages);
  onMap('Other Events', [
    [1, 'discordantOutskirts', 'The Edge of a Camp', 'A lantern lights a cluster of robed figures among tents.'],
    [2, 'overzealousCamp', 'The Overzealous', 'The Ninefold greet their guest with offerings and a many-headed banner.'],
    [2, 'oneCoilCheckpoint', 'The One Coil', 'Men with coiled ropes guard a barricade of salt blocks.'],
    [2, 'deafBrother', 'Brother Wax', 'A lone Brother sits with his eyes shut and a key around his neck.'],
    [3, 'lonelyCinderkin', 'A Cinderkin Alone', 'A Cinderkin feeds on a glowing seam in the rock.'],
    [3, 'cinderEggs', 'A Warm Clutch', 'Five eggs glow through dark shells in a hollow of grey ash.'],
    [3, 'meltedTunnel', 'A Melted Road', 'Orange light glints off the glass walls of a perfectly round tunnel.'],
    [3, 'hushedFootnote', 'A Door at the Wrong Height', 'A square door sits high in the cave wall.'],
    [4, 'channelEdge', 'The Edge', 'Steps descend into a vast shaft above rows of distant lights.'],
    [4, 'hushedBalcony', 'A Balcony Over Nothing', 'A tuning fork lies on a stone bench overlooking a chasm.'],
    [5, 'streetOfInstruments', 'A Street of Instruments', 'A half-filed tuning fork still stands in the vice of an abandoned workshop.'],
    [6, 'firstHushedCity', 'The Hushed City', 'Bridges and towers rise over the empty streets of the Hushed.'],
    [7, 'firstHiveCity', 'The Hive', 'Countless Cinderkin cross the glowing vaults of their city.'],
    [7, 'hiveBuilders', 'Builders', 'Each worker carries a drop of molten rock up the wall in its jaws.'],
  ]);
}

function section(title, pictures, columns, layout = '') {
  const heading = document.createElement('h3');
  heading.textContent = title;
  const group = document.createElement('div');
  group.className = 'grid';
  group.style.setProperty('--columns', columns);
  for (const [key, name] of Object.entries(pictures)) group.append(plate(key, name, layout));
  main.append(heading, group);
}

// TODO(design): surface raid captions.
function showRaids() {
  const intro = document.createElement('div');
  intro.className = 'intro';
  intro.innerHTML = `<div><h2>After the Hydra</h2><p>The surveyor has asked for a shorter ladder.</p></div>
    <div class="map-links"><a class="play" href="../?scene=map&surface=1&seed=123&near=village&zoom=2">Raid a village ↗</a>
    <a href="../?scene=map&surface=1&seed=123&near=mill&zoom=2">Visit the mill ↗</a>
    <a href="../?scene=map&surface=1&seed=123&near=watchtower&zoom=2">Visit the watchtower ↗</a></div>`;
  main.append(intro);
  for (const [id, title] of [['village', 'Village'], ['mill', 'Mill'], ['watchtower', 'Watchtower']]) {
    const key = 'map_settlement_' + id;
    const images = { [key]: 'Standing', [key + '_damaged']: 'Damaged', [key + '_ruin']: 'Trampled', [key + '_drowned']: 'Drowned' };
    if (id === 'village') images[key + '_emptied'] = 'Abandoned';
    section(title, images, Object.keys(images).length, 'raid-stage');
  }
  section('In motion', { map_raid_debris: 'Flying debris', map_raid_dust: 'Dust settling', map_villager_flee: 'A head start' }, 1, 'wide');
}

function showQuests() {
  section('In the quest journal', {
    map_quest_precentor: 'The Precentor', map_quest_osgar: 'Brother Osgar', map_quest_hild: 'Sister Hild',
    map_quest_ledgeBrother: 'The Brother on the Ledge', map_quest_surveyors: 'The Surveyors', map_quest_toad: 'Old Mother Toad',
  }, 6, 'quest-giver');

  // The marker on the opening map previews the surface scenes as well.
  function surfaceCards(label, rows) {
    return rows.map(row => ({ ...eventCard([1, ...row]), label }));
  }
  sceneGroup('Before the raid', 'Open a map and step onto the event marker.', surfaceCards('Surface raid', [
    ['raidVillage', 'Village', 'A slit of candlelight shines through the shutters by the well.'],
    ['raidEmptyVillage', 'Empty Village', 'The doors stand open. A goat waits by three loaves and a slate.'],
    ['raidDoubtingVillage', 'Doubting Village', 'A man turns his back on the marsh to explain it to his neighbours.'],
    ['raidVillageBlows', 'Village', 'The villagers shut the gate and the henhouse. A hen is still outside.'],
    ['raidVillageWatch', 'Guarded Village', 'A boy holds a torch behind two crossed pikes. Faces watch from the windows.'],
    ['raidWatchtowerManned', 'Manned Watchtower', 'A crossbowman calls down to a guard at the foot of the ladder.'],
    ['raidMill', 'Watermill', 'The current turns the wheel while the miller sleeps against the sacks.'],
    ['raidWatchtower', 'Watchtower', 'A notice keeps watch at the foot of an empty tower.'],
  ]));
  sceneGroup('Beyond the village', 'The Order has left instructions at the well.', surfaceCards('Surface', [
    ['scarecrowOfTheOrder', 'A Scarecrow in a Tabard', 'Two crows perch on a scarecrow in the Order’s colours.'],
    ['villageWell', 'The Village Well', 'A wooden bucket hangs beside a notice on the well.'],
    ['pilgrimsOnTheRoad', 'Pilgrims on the Road', 'Three lanterns light the road to a Flame Shrine.'],
    ['emptyField', 'A Field', 'Furrows run all the way to the horizon.'],
  ]));
  sceneGroup('The Subterranean Survey', 'The map is upside down. The measurements stand.', [
    [1, 'surveyStake', 'A Surveyor’s Stake', 'A measuring chain leads from a red stake into the dark.'],
    [1, 'surveyors', 'The Surveyors', 'Two surveyors dispute the map by lantern light. A third looks up from his notes.'],
    [1, 'surveyOffice', 'The Survey Office', 'A candle burns beside a seal and a stack of forms on an unattended table.'],
  ].map(eventCard));
}

function showPlaytest() {
  sceneGroup('The Workings', 'Walk down to the pit or follow the drip into the ruins.', [
    { key: 'discovery_cultMines', title: 'The Coil Pit', label: 'Level −2', action: 'Explore',
      description: 'A barrow lies on its side beside the plank path to the pit.',
      query: 'scene=map&seed=123&depth=2&vista=cultMines&zoom=1.6' },
    eventCard(coldMachine),
  ]);
  section('The mine entrance', {
    map_threshold_oldWorkings_open: 'Old Workings', map_clump_cultMines_headframe: 'The hoist',
    texture_ground_cultMines_mud: 'Trampled mud', texture_ground_cultMines_water: 'Standing water',
    texture_ground_cultMines_salt: 'Salt crust',
  }, 5);
  section('At ground level', {
    map_props_cultMines: 'Tools and sledge', map_patches_cultMines: 'Walkway and wheel ruts',
    map_patches_saltMines: 'Salt and rubble',
  }, 1, 'wide');
  sceneGroup('The Last Clutch', 'Two views across the water.', lineages.slice(0, 2));
  section('Faction seals', {
    codex_seal_order: 'Order of the Eternal Flame', codex_seal_wakers: 'Wakers',
    codex_seal_ninefold: 'Ninefold', codex_seal_oneCoil: 'One Coil',
    codex_seal_discordant: 'Discordant', codex_seal_hushed: 'Hushed', codex_seal_cinderkin: 'Cinderkin',
  }, 7, 'seal');
  showMist();
  section('Mist over the fields', {
    texture_mist_surface: 'Mist bank', map_mist_edge: 'Trailing wisp',
  }, 2, 'mist');
}

function showMist() {
  section('Sources of mist', {
    map_mist_source_oxbowPond: 'Oxbow Pond', map_mist_source_millDam: 'Mill Dam',
    map_mist_source_oldWell: 'Old Well', map_mist_source_sunkenMeadow: 'Sunken Meadow',
    map_mist_source_woodlandSpring: 'Woodland Spring',
  }, 5);
  section('Through the mist', {
    map_bog: 'Bog', map_spore_bed: 'Spore Bed', map_fungal_chimney: 'Fungal Chimney',
    map_bellows: 'Bellows Brothers',
  }, 4);
}

function landMap(land) {
  const map = `../?scene=map&seed=${land.seed ?? 123}&depth=${land.level}`;
  return land.near ? map + '&near=' + land.near : map;
}

function showLand(id, land) {
  const vista = plate('discovery_' + id, land.name, 'vista');
  main.append(vista);
  const intro = document.createElement('div');
  intro.className = 'intro';
  const map = landMap(land);
  intro.innerHTML = `<div><h2>${land.name}</h2><p>${land.line}</p></div>
    <div class="map-links">
      <a class="play" href="${map}&zoom=1.6&vista=${id}">Explore this map ↗</a>
      ${land.plans ? '<a href="#instruments">Instruments and ruins →</a>' : `<a href="${map}&zoom=1&reveal=1">View the whole map ↗</a>`}
    </div>`;
  main.append(intro);
  if (land.plans) {
    const plans = document.createElement('div');
    plans.className = 'city-plans';
    for (const [plan, name] of Object.entries(land.plans)) {
      const link = document.createElement('a');
      link.href = `${map}&city=${plan}&reveal=1&zoom=0.45`;
      link.textContent = name + ' ↗';
      plans.append(link);
    }
    main.append(plans);
  }
  const clumps = group => Object.fromEntries(Object.entries(group).map(([key, title]) => ['map_clump_' + id + '_' + key, title]));
  const buildings = { ['map_landmark_' + id]: land.landmark, ...clumps(land.clumps) };
  section(land.plans ? 'Grand buildings' : 'Landmarks & scenery', buildings, Object.keys(buildings).length);
  if (land.houses) section('Along the street', clumps(land.houses), 3);
  if (land.ruins) section('Remains of the Hushed', clumps(land.ruins), 3);
  if (land.finds) section('In the depths', land.finds, Object.keys(land.finds).length);
  const tiles = {};
  for (const [key, title] of Object.entries(land.terrain)) tiles['texture_ground_' + id + '_' + key] = title;
  tiles['texture_rock_' + id] = land.plans ? 'Rooftops' : 'Bedrock';
  tiles['texture_wall_' + id] = land.plans ? 'Street fronts' : 'Rock face';
  section(land.plans ? 'Street and stone' : 'Terrain', tiles, Object.keys(tiles).length);
  section('Small details', { ['map_props_' + id]: 'Objects', ['map_patches_' + id]: 'Ground details' }, 1, 'wide');
}

// TODO(design): acoustic notes and damage descriptions.
function showInstruments() {
  const intro = document.createElement('div');
  intro.className = 'intro';
  intro.innerHTML = `<div><h2>Instruments of the Hushed</h2><p>The city kept listening long after the last listener left.</p></div>
    <div class="map-links">
      <a class="play" href="${landMap(lands.hushedCity)}&city=spokes&zoom=1.1&reveal=1">Walk the streets ↗</a>
      <a href="../city-editor/?template=spokes&seed=123">Open the city editor ↗</a>
    </div>`;
  const pairs = document.createElement('div');
  pairs.className = 'instrument-pairs';
  for (const [id, name, principle, damage] of [
    ['listeningMirror', 'Listening Mirror', 'The dish gathers distant sounds at the ear rest.', 'Fallen slabs have buried the seat.'],
    ['jarWall', 'Jar Wall', 'Each bronze jar answers a different note.', 'The broken jars have lost their pitch.'],
    ['singingFurnace', 'Singing Furnace', 'Air rises through hot mesh and sets each pipe singing.', 'Ash has sealed the vent.'],
    ['speakingExchange', 'Speaking Exchange', 'Bronze pipes carry a voice from street to street.', 'The pipes end in dust.'],
    ['sandTable', 'Sand Table', 'A horn vibrates the plate. Sand settles along the lines that stay still.', 'The sand has slipped off the tilted plate.'],
    ['whisperingVault', 'Whispering Vault', 'The curve of the vault reflects a whisper from seat to seat.', 'The seats remain. The curve is gone.'],
    ['windHarpGate', 'Wind Harp Gate', 'A draught sets the strings humming above the wooden soundbox.', 'Slack wires curl beneath the broken frame.'],
    ['grooveArchive', 'Groove Archive', 'Sound entering the horn moves a needle that cuts a spiral into a turning disc.', 'A crack interrupts every turn.'],
  ]) {
    const key = 'map_clump_hushedCity_' + id;
    const pair = document.createElement('section');
    pair.innerHTML = `<h3>${name}</h3><p>${principle} ${damage}</p>`;
    const row = document.createElement('div');
    row.className = 'grid';
    row.style.setProperty('--columns', 2);
    row.append(plate(key, name, 'instrument', principle), plate(key + 'Ruin', name + ' in ruins', 'instrument', damage));
    pair.append(row);
    pairs.append(pair);
  }
  main.append(intro, pairs);
}

// TODO(design): the Order below the mines. Event titles follow events.json.
function showLost() {
  sceneGroup('The Lost Order', 'Step onto a marker to meet the people who stayed below the mines.', [
    [3, 'oasisLastLamp', 'The Last Lamp', 'A little camp shares a single lamp in a very large cave.'],
    [5, 'lostPatrolQuarters', 'Outpost Nine', 'A candle burns beside a stack of reports in a borrowed doorway.'],
    [7, 'lastKnight', 'The Last Knight', 'A knight rests with his helmet in his lap above a field of lava.'],
  ].map(eventCard));
  section('On the map', {
    map_order_refuge: 'The Last Lamp', map_order_outpostNine: 'Outpost Nine', map_order_lastKnight: 'The Last Knight',
  }, 3);
  sceneGroup('Further down the road', 'The map was wrong. The rope has been more useful.', [
    [3, 'lostPatrolAsh', 'A Patrol, Slightly Lost', 'Four men consult the same map for the ninth day.', 'lostPatrol'],
    [4, 'lostPatrolChannels', 'Men on a Ledge', 'Three men share a rope and the end of a candle.', 'ropedPatrol'],
    [5, 'oasisQuietChapel', 'A Chapel in a Round House', 'A brother kneels beside a borrowed bell.', 'refugeChapel'],
    [6, 'lostPatrolCity', 'A Knight with a Measuring Rope', 'A thin knight measures streets for a thick book.', 'measuringKnight'],
  ].map(row => ({ ...eventCard(row), key: 'map_order_' + row[4] })));
}

function showSurface() {
  const intro = document.createElement('div');
  intro.className = 'intro';
  intro.innerHTML = `<div><span class="depth">Level 0</span><h2>The Surface</h2><p>The sky. Very large, and full of the Order.</p></div>
    <div class="map-links surface-links">
      <a class="play" href="../?scene=map&surface=1&vista=surface&seed=123">Explore the surface ↗</a>
      <a href="../?scene=map&surface=1&near=castle&night=1&seed=123">Castle at night ↗</a>
      <a href="../?scene=battle&castle=2&seed=123&heads=biter,acidSpitter,mistBreather,screamer">Cathedral battle ↗</a>
    </div>`;
  main.append(plate('discovery_surface', 'The Surface', 'vista', 'A castle overlooks the valley beyond the cave mouth.'), intro);
  showMist();
  section('Landmarks & scenery', {
    map_landmark_surface: 'The Charred Oak', map_clump_surface_orchard: 'Walled orchard',
    map_clump_surface_burnedFarm: 'Burned farm', map_clump_surface_standingStones: 'Standing stones',
  }, 4);
  section('The castle', { map_castle: 'The closed gate', map_castle_open: 'The breached gate' }, 2);
  section('In the cathedral', {
    dialogue_grandMaster: 'Grand Master Ignatius Vell', battle_enemy_grandMaster: 'Ignatius in battle',
    battle_eternal_flame: 'The Eternal Flame',
  }, 3, 'surface-order');
  section('Terrain & masonry', {
    texture_rock_surface: 'Limestone', texture_ground_castleYard_ground: 'Courtyard paving',
    texture_ground_cathedral_ground: 'Cathedral floor', texture_wall_surface: 'Limestone scarp',
    texture_rock_castleYard: 'Castle wall', texture_rock_cathedral: 'Cathedral wall',
  }, 3);
  section('Small details', { map_props_surface: 'Wayside objects', map_patches_surface: 'Ground details' }, 1, 'wide');
}

// Each stage has a fixed ground line. A tunnel and its maker share the same scale,
// even though their strips have very different frame sizes.
function showLife() {
  const intro = document.createElement('div');
  intro.className = 'intro life-intro';
  intro.innerHTML = `<div><h2>Life below</h2><p>Open a map preview and end the turn to see a Cinderkin move.</p></div>
    <button type="button" class="play"></button>`;
  main.append(intro);

  const players = [];
  function group(name, columns) {
    const heading = document.createElement('h3');
    heading.textContent = name;
    const row = document.createElement('div');
    row.className = 'grid life-row';
    row.style.setProperty('--columns', columns);
    main.append(heading, row);
    return row;
  }
  function stage(row, name, size, strips, offset = 0, preview) {
    const figure = document.createElement('figure');
    const label = document.createElement('figcaption');
    label.textContent = name;
    if (preview) {
      const link = document.createElement('a');
      link.href = '../?scene=map&depth=4&near=' + preview;
      link.textContent = 'Map preview ↗';
      link.setAttribute('aria-label', name + ' map preview');
      label.append(link);
    }
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = size;
    canvas.setAttribute('aria-hidden', 'true');
    figure.append(canvas, label);
    row.append(figure);
    const context = canvas.getContext('2d');
    const frames = [];
    let duration = 0;
    for (const [key, count, ms] of strips) {
      const image = new Image();
      for (let frame = 0; frame < count; frame++) {
        duration += ms;
        frames.push({ image, count, frame, end: duration });
      }
      image.onload = draw;
      image.onerror = () => { label.textContent = name + ' · Picture unavailable'; };
      image.src = '../images/map_' + key + '.png';
    }
    let previous;
    function draw() {
      const time = (elapsed + offset) % duration;
      const next = frames.find(f => time < f.end);
      if (next === previous || !next.image.complete || !next.image.naturalWidth) return;
      previous = next;
      const { image, frame, count } = next;
      const w = image.naturalWidth / count, h = image.naturalHeight;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, w * frame, 0, w, h, (canvas.width - w) / 2, canvas.height - h, w, h);
    }
    players.push(draw);
  }

  const walking = group('On the move', 2);
  stage(walking, 'The hydra', [384, 384], [['hydra_walk', 8, 125]]);
  stage(walking, 'Cinderkin drone', [256, 256], [['cinderkin_walk', 6, 70]], 0, 'cinderkin&seed=4&zoom=3');
  const rock = group('Through the rock', 2);
  for (const great of [false, true]) {
    const ms = 1000 / (great ? 6 : 8);
    const prefix = great ? 'cinderkin_great_' : 'cinderkin_';
    const strips = ['surface', 'melt', 'dive'].map(phase => [prefix + phase, 6, ms]);
    strips.push([great ? 'cinder_hole_large' : 'cinder_hole_small', 2, 1300]);
    const preview = great ? 'greatCinderkin&seed=123&zoom=1.3' : 'cinderBreakthrough&seed=123&zoom=1.5';
    stage(rock, great ? 'Great Cinderkin' : 'Cinderkin', [512, 448], strips, 5 * ms, preview);
  }
  const camps = group('The Discordant', 4);
  const groups = [['The Wakers', '_wakers'], ['The Ninefold', '_ninefold'], ['The One Coil', '_oneCoil'], ['At the fire', '']];
  groups.forEach(([name, suffix], i) => stage(camps, name, [208, 256], [['cultists' + suffix + '_idle', 4, 250]], i * 250));

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = intro.querySelector('button');
  let playing, timer, start, elapsed = 0;
  function update(now) {
    elapsed = now - start;
    for (const draw of players) draw();
    timer = requestAnimationFrame(update);
  }
  function play(active) {
    playing = active;
    toggle.textContent = playing ? 'Pause motion' : 'Play motion';
    cancelAnimationFrame(timer);
    if (playing) {
      start = performance.now() - elapsed;
      timer = requestAnimationFrame(update);
    }
  }
  const preference = () => play(!reduced.matches);
  toggle.onclick = () => play(!playing);
  reduced.addEventListener('change', preference);
  preference();
  stopMotion = () => {
    cancelAnimationFrame(timer);
    reduced.removeEventListener('change', preference);
  };
}

function showTalents() {
  // Use the names and order from talents.json and mutations.json. The gallery
  // also works offline, without loading the game data or starting a run.
  const trees = {
    song: {
      Stillness: { stillWater: 'Still Water', deepBreath: 'Deep Breath', coiledSleep: 'Coiled Sleep', bliss: 'Bliss' },
      Hearing: { earToTheStone: 'Ear to the Stone', songLines: 'Song Lines', seeingSound: 'Seeing Sound', hushedMeasure: 'The Hushed Measure' },
      Voice: { hum: 'Hum', lullaby: 'Lullaby', counterMelody: 'Counter-melody', serpentAnswers: 'The Serpent Answers' },
      Dissonance: { otherHum: 'The Other Hum', manyChoirs: 'Many Choirs', openEar: 'Open Ear' },
    },
    flesh: {
      Body: {
        longBodied: 'Long-bodied', eelSpined: 'Eel-Spined', rootSlither: 'Root-Slither',
        saltCrustedBelly: 'Salt-Crusted Belly', burrower: 'Burrower', coiledSpring: 'Coiled Spring',
      },
      Hide: {
        thickHide: 'Thick Hide', slowBlood: 'Slow Blood', bogScented: 'Bog-scented',
        mudMimic: 'Mud-Mimic', chrysalis: 'Chrysalis', scarTissue: 'Scar Tissue',
      },
      Maw: {
        manyMouthed: 'Many-mouthed', thickNecked: 'Thick-necked', quickRegrowth: 'Quick Regrowth',
        grafting: 'Grafting', devourer: 'Devourer', adaptiveStrain: 'Adaptive Strain',
      },
    },
  };
  for (const [page, name] of [['song', 'The Song'], ['flesh', 'The Flesh']]) {
    const intro = document.createElement('div');
    intro.className = 'intro';
    intro.innerHTML = `<h2>${name}</h2><a class="play" href="../?scene=map&seed=123&talents=${page}" aria-label="Open ${name} in game">Open in game ↗</a>`;
    const relief = plate('ui_talents_' + page, name, 'vista');
    relief.querySelector('img').style.aspectRatio = '608/326';
    main.append(intro, relief);
    for (const [branch, talents] of Object.entries(trees[page])) {
      const heading = document.createElement('h3');
      heading.textContent = branch;
      const row = document.createElement('div');
      row.className = 'talent-branch';
      const icons = document.createElement('div');
      icons.className = 'talent-icons';
      icons.style.setProperty('--columns', Object.keys(talents).length);
      for (const [id, label] of Object.entries(talents)) {
        icons.append(plate('talent_' + id, label, 'talent-icon'));
      }
      row.append(plate('talent_branch_' + branch.toLowerCase(), branch + ' branch', 'vista'), icons);
      main.append(heading, row);
    }
  }
  section('Seals & growths', {
    ui_talent_node_song: 'Verse', ui_talent_node_dissonance: 'Dissonance',
    ui_talent_node_flesh: 'Form', ui_seal_talents: 'Talents',
  }, 4);
}

function render() {
  const hash = location.hash.slice(1);
  const id = ids.includes(hash) ? hash : ids[0];
  const next = ids[(ids.indexOf(id) + 1) % ids.length];
  if (dialog.open) dialog.close();
  stopMotion?.();
  stopMotion = undefined;
  main.replaceChildren();
  document.title = chapters[id].name + ' · The Depths · Hydra';
  for (const link of nav.children) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const link = document.querySelector('#next');
  link.href = '#' + next;
  link.textContent = chapters[next].name + ' →';
  if (lands[id]) showLand(id, lands[id]);
  if (id === 'instruments') showInstruments();
  if (id === 'lost') showLost();
  if (id === 'life') showLife();
  if (id === 'surface') showSurface();
  if (id === 'events') showEvents();
  if (id === 'song') showCount();
  if (id === 'world') showWorld();
  if (id === 'playtest') showPlaytest();
  if (id === 'raids') showRaids();
  if (id === 'quests') showQuests();
  if (id === 'talents') showTalents();
  if (id === 'discordant') {
    section('Voices of the Discordant', { dialogue_waker: 'Brother Aldous', dialogue_ninefold: 'Sister Maud', dialogue_oneCoil: 'Warden Thessaly' }, 3, 'portrait');
    section('Cults', { map_cultists_wakers: 'The Wakers', map_cultists_ninefold: 'The Ninefold', map_cultists_oneCoil: 'The One Coil' }, 3);
    section('Rites', { map_place_wakersPit: 'The Wakers’ pit', map_place_oneCoilShrine: 'The One Coil shrine', map_place_discordantChoir: 'The Discordant choir' }, 3);
  }
  if (id === 'passages') {
    section('Between levels', { map_stairs_down: 'Descent', map_stairs_up: 'Return' }, 2);
    section('The Cinder Scar', { map_passage_cinderShaft: 'Molten shaft', map_passage_cinderShaft_cold: 'Cooled shaft', map_cinder_shaft: 'Cinder shaft' }, 3);
    section('Above the channels', { map_clump_rift_upper: 'The rift', map_clump_canyon_upper: 'The canyon', map_place_humStone: 'Humming stone' }, 3);
  }
  if (id === 'encounters') {
    section('Signs of an event', {
      map_event_people: 'Travellers', map_event_find: 'A find', map_event_omen: 'An omen',
      map_event_wild: 'Wild growth', map_event_old: 'Old machinery', map_event_heat: 'Heat from below',
    }, 3);
    section('On the map', { map_cultists: 'The Discordant', map_cinderkin: 'A lone Cinderkin' }, 2);
    section('In battle', {
      battle_enemy_discordantBrother: 'Discordant brother', battle_enemy_oneCoilZealot: 'One Coil zealot',
      battle_enemy_cinderMite: 'Cinder mite', battle_enemy_cinderDrone: 'Cinder drone',
    }, 4);
  }
  if (id === 'codex') {
    section('Leaves from the codex', {
      codex_songChannelSection: 'A song channel in section', codex_tuningForks: 'Tuning forks of the Hushed',
      codex_hushedCityPlan: 'Plan of a Hushed quarter', codex_cinderkinLifecycle: 'Life cycle of a Cinderkin',
      codex_hiveVault: 'The hive vault', codex_orderSurveyMap: 'The Order’s survey',
      codex_depthsMap: 'The depths, as far as anyone knows', codex_discordantScrawl: 'A miner’s scrawl', codex_oneCoilTract: 'One Coil tract',
      codex_ninefoldProphecy: 'The Ninefold prophecy', codex_cinderTunnel: 'Through the rock',
      codex_cinderkinAnatomy: 'Anatomy of a Cinderkin', codex_hushedMask: 'The mask',
    }, 2, 'page');
  }
  window.scrollTo(0, 0);
}

function step(delta) {
  const plates = [...main.querySelectorAll('.plate')];
  plates[(plates.indexOf(selected) + delta + plates.length) % plates.length].click();
}
for (const id of ids) {
  const link = document.createElement('a');
  link.href = '#' + id;
  link.textContent = chapters[id].name;
  nav.append(link);
}
document.querySelector('#prevImage').onclick = () => step(-1);
document.querySelector('#nextImage').onclick = () => step(1);
document.querySelector('#close').onclick = () => dialog.close();
dialog.onkeydown = event => {
  if (event.target === viewport) return;
  if (event.key === 'ArrowLeft') step(-1);
  if (event.key === 'ArrowRight') step(1);
};
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
window.addEventListener('hashchange', render);
render();
