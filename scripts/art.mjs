// Imports pictures from art/raw/ into the game (the steps themselves are in scripts/artImport.ts).
// Usage: npm run art                      (every picture in art/raw/)
//        npm run art -- battle_body ...   (only these keys)
// A picture is named after its manifest key: art/raw/battle_body.png. Frames of an animation: <key>_frame1.png,
// <key>_frame2.png, ... The originals in art/raw/ are only read, never changed. Results go to public/images/
// and the manifest gets their paths. The manifest gives sizes in screen units; the game is in HD (GAME_DESIGN.md §13),
// so the importer and loader share the zoom-aware densities in src/assets/density.ts. With art/palette.json
// ({"colors": ["#rrggbb", ...]}) colours are matched to it.
// A picture uploaded under another name is listed in art/aliases.json ({"file name": "manifest key"}).
// For a grid of icons the alias is an array of rows of keys. Pass one icon key or the whole sheet's name.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, parse, relative, resolve, sep } from 'node:path';
import sharp from 'sharp';
import { runnerImport } from 'vite';

const RAW = 'art/raw';
const OUT = 'public/images';
const { module: { artDensity } } = await runnerImport(resolve('src/assets/density.ts'), { logLevel: 'warn' });
const MANIFEST = 'src/assets/manifest.json';
const PALETTE = 'art/palette.json';
const ALIASES = 'art/aliases.json';
const PICTURE = /\.(png|jpe?g|webp)$/i;
const notebookPage = key => key.startsWith('codex_') && !key.startsWith('codex_seal_');

const { module: art } = await runnerImport(resolve('scripts/artImport.ts'), { logLevel: 'warn' });
const wanted = process.argv.slice(2);
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const palette = existsSync(PALETTE) ? JSON.parse(readFileSync(PALETTE, 'utf8')).colors.map(art.parseHexColor) : null;
const aliases = existsSync(ALIASES) ? JSON.parse(readFileSync(ALIASES, 'utf8')) : {};

/** Every picture under a folder, as paths relative to RAW: Piotr sometimes uploads into a subfolder of art/raw/. */
function listPictures(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) found.push(...listPictures(join(dir, entry.name)));
    else found.push(relative(RAW, join(dir, entry.name)));
  }
  return found.sort();
}

// Pictures grouped by key; frames of one animation go together, in order.
const groups = new Map();
function addSource(key, source) {
  const list = groups.get(key) ?? [];
  list.push(source);
  groups.set(key, list);
}
for (const name of existsSync(RAW) ? listPictures(RAW) : []) {
  if (!PICTURE.test(name)) continue;
  const base = parse(name).name;
  const frame = /^(.+)_frame(\d+)$/.exec(base);
  const own = frame ? frame[1] : base;
  // null in aliases.json marks a spare picture (a second attempt Piotr kept): left where it is, not imported.
  const alias = aliases[own];
  if (alias === null) continue;
  if (Array.isArray(alias)) {
    alias.forEach((row, y) => row.forEach((key, x) => {
      addSource(key, { name, order: 0, sheet: own, cell: { x, y, cols: row.length, rows: alias.length } });
    }));
  } else addSource(alias ?? own, { name, order: frame ? Number(frame[2]) : 0 });
}

let failed = 0;
const done = [];
mkdirSync(OUT, { recursive: true });
// The same manifest entries expressed in physical pixels instead of layout units.
const hdEntries = Object.fromEntries(
  Object.entries(manifest.images).map(([key, entry]) => [key, { ...entry, width: entry.width * artDensity(key), height: entry.height * artDensity(key) }]),
);
for (const [key, sources] of groups) {
  if (wanted.length > 0 && !wanted.includes(key) && !sources.some((f) => wanted.includes(f.sheet))) continue;
  // A single icon redrawn as <key>.png takes the place of its original cell,
  // even when rebuilding the entire sheet. Keep checking for duplicate files.
  const files = sources.some(f => !f.sheet && parse(f.name).name === key)
    ? sources.filter(f => !f.sheet)
    : sources;
  if (key.startsWith('key_art')) {
    console.log(`- ${key}: the cover, used for the palette, not imported`);
    continue;
  }
  if (!manifest.images[key]) {
    console.log(`✗ ${files.map((f) => f.name).join(', ')}: no image "${key}" in ${MANIFEST}. Is the file name a manifest key (or listed in ${ALIASES})?`);
    failed++;
    continue;
  }
  // An intact set plus numbered replacement pieces keeps the scale of its untouched neighbours.
  const replacePieces = art.ruleFor(key).set && files.filter(f => f.order === 0).length === 1;
  if (!replacePieces && files.length > 1 && files.some((f) => f.order === 0)) {
    console.log(`✗ ${key}: ${files.map((f) => f.name).join(', ')} are all pictures of it. Keep one, or name animation frames <key>_frame1.png, ...`);
    failed++;
    continue;
  }
  // Whole notebook pages go through the ink-preserving import below.
  if (notebookPage(key)) continue;
  try {
    files.sort((a, b) => a.order - b.order);
    const sources = await Promise.all(files.map((f) => read(join(RAW, f.name), f.cell)));
    const replacements = replacePieces ? files.slice(1).map((f, i) => ({ frame: f.order, source: sources[i + 1] })) : [];
    const result = art.importArt(replacePieces ? [sources[0]] : sources, key, hdEntries, palette, replacements);
    for (const { key: outKey, picture, frames } of result.images) {
      if (files[0].name.startsWith(join('v2', 'materials') + sep)) {
        art.wrapTile(picture, !outKey.startsWith('texture_wall_'));
      }
      const file = `images/${outKey}.png`;
      await save(picture, join(OUT, `${outKey}.png`));
      const entry = manifest.images[outKey];
      entry.file = file;
      if (frames !== undefined) entry.frames = frames;
      done.push(`✓ ${outKey}: ${files.map((f) => f.name).join(', ')} → public/${file} (${entry.width}×${entry.height}${frames ? `, ${frames} frames` : ''})`);
    }
    for (const note of result.notes) done.push(`  ! ${note}`);
  } catch (error) {
    console.log(`✗ ${key}: ${error instanceof art.ImportError ? error.message : error}`);
    failed++;
  }
}

// The first pages live with the concept sketches, later leaves in art/raw/.
// Only import a published page again by explicit key.
for (const [key, entry] of Object.entries(manifest.images)) {
  if (!notebookPage(key) || (wanted.length ? !wanted.includes(key) : entry.file)) continue;
  const raw = groups.get(key)?.[0];
  const source = raw ? join(RAW, raw.name) : join('art/concept/codex', key + '.png');
  if (!existsSync(source)) continue;
  const { width, height } = hdEntries[key];
  await sharp(source).resize(width, height, { fit: 'fill' })
    .png({ palette: true, colours: 256, dither: 0.65, effort: 7, compressionLevel: 9 })
    .toFile(join(OUT, key + '.png'));
  entry.file = 'images/' + key + '.png';
  done.push(`✓ ${key}: ${source} → public/${entry.file} (${width}×${height})`);
}

writeFileSync(MANIFEST, art.formatManifest(manifest));
for (const line of done) console.log(line);
if (groups.size === 0) console.log(`Nothing in ${RAW}/ yet.`);
if (!palette) console.log(`(No ${PALETTE} yet: colours kept as drawn.)`);
if (failed > 0) process.exit(1);

async function save(picture, path) {
  await sharp(Buffer.from(picture.data.buffer), { raw: { width: picture.width, height: picture.height, channels: 4 } })
    .png()
    .toFile(path);
}

async function read(path, cell) {
  const source = sharp(path);
  if (cell) {
    // Cut through the magenta gutters. Round the boundaries, so odd sizes never lose a pixel.
    const { width, height } = await source.metadata();
    const { x, y, cols, rows } = cell;
    const left = Math.round(x * width / cols);
    const top = Math.round(y * height / rows);
    source.extract({ left, top, width: Math.round((x + 1) * width / cols) - left, height: Math.round((y + 1) * height / rows) - top });
  }
  const { data, info } = await source.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) };
}
