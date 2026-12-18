#!/usr/bin/env node
// Verify the Guild repository layout: every professional top-level folder
// must exist and contain real files (never a README-only placeholder).
//
// Usage: node scripts/check-repo.mjs
// Exit code 0 = layout OK, 1 = something is missing or empty.
//
// Website:  https://palmyflask.github.io/discord/
// Releases: https://github.com/palmyflask/discord/releases
// Owner:    Jayden Imel <palmyflask@outlook.com>

import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// test/ is the project's existing test folder (npm test runs test/*.test.js),
// so it is checked instead of a separate tests/ folder.
const requiredFolders = [
  '.github',
  'assets',
  'config',
  'desktop',
  'docs',
  'public',
  'scripts',
  'src',
  'test',
  'website',
];

const requiredFiles = [
  'README.md',
  'package.json',
  'src/server.js',
  'public/index.html',
  'desktop/main.cjs',
  'website/index.html',
  'docs/architecture.md',
  'assets/logo.svg',
  'config/.env.example',
  'test/server.test.js',
];

const ignored = new Set(['node_modules', '.git', 'data', 'dist']);

async function countFiles(dir) {
  let total = 0;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return -1; // folder does not exist
  }
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    if (entry.isDirectory()) total += Math.max(0, await countFiles(path.join(dir, entry.name)));
    else if (entry.isFile()) total += 1;
  }
  return total;
}

async function nonReadmeFiles(dir) {
  let total = 0;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    if (entry.isDirectory()) total += await nonReadmeFiles(path.join(dir, entry.name));
    else if (entry.isFile() && entry.name.toLowerCase() !== 'readme.md') total += 1;
  }
  return total;
}

let failures = 0;

console.log('Guild repository layout');
console.log('Website:  https://palmyflask.github.io/discord/');
console.log('Releases: https://github.com/palmyflask/discord/releases');
console.log('');

for (const folder of requiredFolders) {
  const dir = path.join(root, folder);
  const count = await countFiles(dir);
  const real = await nonReadmeFiles(dir);
  if (count < 0) {
    console.log('MISSING  ' + folder + '/');
    failures += 1;
  } else if (real === 0) {
    console.log('EMPTY    ' + folder + '/ (' + count + ' file(s), README-only)');
    failures += 1;
  } else {
    console.log('OK       ' + folder + '/ (' + count + ' file(s))');
  }
}

console.log('');

for (const file of requiredFiles) {
  try {
    const info = await stat(path.join(root, file));
    if (!info.isFile() || info.size === 0) throw new Error('empty');
    console.log('OK       ' + file + ' (' + info.size + ' bytes)');
  } catch {
    console.log('MISSING  ' + file);
    failures += 1;
  }
}

console.log('');
if (failures > 0) {
  console.error(failures + ' layout problem(s) found.');
  process.exit(1);
}
console.log('Repository layout is complete.');
