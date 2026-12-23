// Copies the official Phaser 4 agent skills from the installed Phaser package
// (node_modules/phaser/skills/) into .claude/skills/, so Claude Code and Codex
// (which reads .agents/skills/, a link to the same folder) know the Phaser 4 API
// of the exact version this game uses.
//
// Run it again after every Phaser upgrade:  npm run skills
//
// SKIP lists the skills the game has no use for. Take a name out to install it.

import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SKIP = [
  'physics-arcade', // the battle runs its own simulation in src/sim/battle
  'physics-matter',
  'tilemaps', // the hex map is drawn by our own code, not Tiled
  'data-manager', // game state lives in src/sim, not on game objects
  'world3d', // the game is 2D
];

const source = 'node_modules/phaser/skills';
const target = '.claude/skills';
if (!existsSync(source)) {
  console.error(`No ${source}. Run npm install first.`);
  process.exit(1);
}
const version = JSON.parse(readFileSync('node_modules/phaser/package.json', 'utf8')).version;

// Remove the Phaser skills from the last run; keep any skill of our own.
const listFile = join(target, '.phaser-skills.json');
if (existsSync(listFile)) {
  for (const name of JSON.parse(readFileSync(listFile, 'utf8')).skills) {
    rmSync(join(target, name), { recursive: true, force: true });
  }
}

const installed = [];
for (const name of readdirSync(source).sort()) {
  if (SKIP.includes(name) || !existsSync(join(source, name, 'SKILL.md'))) continue;
  cpSync(join(source, name), join(target, name), { recursive: true });
  installed.push(name);
}
writeFileSync(listFile, JSON.stringify({ phaser: version, skills: installed }, null, 2) + '\n');
console.log(`Phaser ${version}: ${installed.length} skills in ${target} (skipped: ${SKIP.join(', ')})`);
