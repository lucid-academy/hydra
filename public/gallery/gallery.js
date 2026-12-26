// The art catalogue is independent of the run. Only the map links load Phaser.
const lands = {
  cultMines: {
    name: 'Discordant Workings', level: 2, seed: 9, near: 'markedStones',
    line: 'Someone dug here for salt, then kept digging for a sound only they could hear.',
    landmark: 'The Coil Pit',
    clumps: { headframe: 'Mine headframe', scrawlwall: 'Scrawled wall', dormitory: 'Sleeping quarters' },
    terrain: { mud: 'Cart tracks', salt: 'Salt and slag', water: 'Flooded workings' },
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
    terrain: { mud: 'Grooved stone', salt: 'Scree', water: 'Shallow current' },
    finds: { map_place_overlook: 'The overlook', map_place_songMouth: 'Song mouth' },
  },
  hushedRuins: {
    name: 'Hushed Ruins', level: 5, seed: 9, near: 'larvaClutch',
    line: 'Streets. Doors at the wrong height. Nobody home for a very long time.',
    landmark: 'The silent engine',
    clumps: { organ: 'Organ pipes', aqueduct: 'Broken aqueduct', houses: 'Empty houses' },
    terrain: { mud: 'Bronze inlay', salt: 'Fallen masonry', water: 'Condensation' },
    finds: { map_place_hushedMask: 'Mask of the Hushed', map_place_quietRoom: 'The quiet room' },
  },
  hiveCathedrals: {
    name: 'Hive Cathedrals', level: 6, seed: 2026, near: 'sealedDoor',
    line: 'Vaults of cooled lava, built by something that has never seen a cathedral and got it right anyway.',
    landmark: 'Heart of the hive',
    clumps: { spires: 'Black glass spires', nursery: 'Nursery', melted: 'Devoured engine' },
    terrain: { mud: 'Folded lava', water: 'Black pool' },
    finds: { map_cinderkin_drone: 'Cinderkin drone', map_cinderkin_swarm: 'Cinderkin swarm', dialogue_cinderkinQueen: 'The Cinderkin Queen' },
  },
};

const chapters = {
  ...lands, discordant: { name: 'The Discordant' }, passages: { name: 'Passages' },
  encounters: { name: 'Encounters' }, codex: { name: 'Codex' }, talents: { name: 'Talents' },
  life: { name: 'Life' },
};
const ids = Object.keys(chapters);
const main = document.querySelector('main');
const nav = document.querySelector('nav');
const dialog = document.querySelector('dialog');
const large = document.querySelector('#large');
const caption = document.querySelector('#caption');
let selected;
let stopMotion;

function plate(key, name, layout = '') {
  const button = document.createElement('button');
  button.className = 'plate ' + layout;
  const image = new Image();
  image.src = key.startsWith('dialogue_') ? '../portraits/' + key.slice(9) + '.png' : '../images/' + key + '.png';
  image.alt = layout === 'vista' ? name : '';
  if (!/^(dialogue|codex)_/.test(key)) image.className = 'pixel';
  button.append(image);
  if (layout !== 'vista') button.append(name);
  button.onclick = () => {
    selected = button;
    large.src = caption.href = image.src;
    large.className = image.className;
    caption.textContent = name + ' ↗';
    if (!dialog.open) dialog.showModal();
  };
  return button;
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

function showLand(id, land) {
  const vista = plate('discovery_' + id, land.name, 'vista');
  main.append(vista);
  const intro = document.createElement('div');
  intro.className = 'intro';
  const map = `../?scene=map&seed=${land.seed ?? 123}&depth=${land.level}&near=${land.near}`;
  intro.innerHTML = `<div><span class="depth">Level −${land.level}</span><h2>${land.name}</h2><p>${land.line}</p></div>
    <div class="map-links">
      <a class="play" href="${map}&zoom=1.6&vista=${id}">Explore this map ↗</a>
      <a href="${map}&zoom=1&reveal=1">View the whole map ↗</a>
    </div>`;
  main.append(intro);
  const buildings = { ['map_landmark_' + id]: land.landmark };
  for (const [key, title] of Object.entries(land.clumps)) buildings['map_clump_' + id + '_' + key] = title;
  section('Landmarks & scenery', buildings, 4);
  if (land.finds) section('In the depths', land.finds, Object.keys(land.finds).length);
  const tiles = {};
  for (const [key, title] of Object.entries(land.terrain)) tiles['texture_ground_' + id + '_' + key] = title;
  tiles['texture_rock_' + id] = 'Bedrock';
  tiles['texture_wall_' + id] = 'Rock face';
  section('Terrain', tiles, Object.keys(tiles).length);
  section('Small details', { ['map_props_' + id]: 'Objects', ['map_patches_' + id]: 'Ground details' }, 1, 'wide');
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
  if (id === 'life') showLife();
  if (id === 'talents') {
    for (const [page, name] of [['song', 'The Song'], ['flesh', 'The Flesh']]) {
      const intro = document.createElement('div');
      intro.className = 'intro';
      intro.innerHTML = `<h2>${name}</h2><a class="play" href="../?scene=map&seed=123&talents=${page}">Open in game ↗</a>`;
      const relief = plate('ui_talents_' + page, name, 'vista');
      relief.querySelector('img').style.aspectRatio = '608/326';
      main.append(intro, relief);
    }
    section('Seals & growths', {
      ui_talent_node_song: 'Verse', ui_talent_node_dissonance: 'Dissonance',
      ui_talent_node_flesh: 'Form', ui_seal_talents: 'Talents',
    }, 4);
  }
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
      codex_depthsMap: 'The six depths', codex_discordantScrawl: 'A miner’s scrawl', codex_oneCoilTract: 'One Coil tract',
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
  if (event.key === 'ArrowLeft') step(-1);
  if (event.key === 'ArrowRight') step(1);
};
dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
window.addEventListener('hashchange', render);
render();
