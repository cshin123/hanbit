#!/usr/bin/env node
/**
 * export-content.mjs — converts the original app's course content into JSON for the Spring backend.
 *
 * The vanilla app keeps its content in `data/*.js`: plain scripts that assign to `window.KDATA`.
 * Rather than re-typing ~250 words, 17 lessons, 8 stories and 8 dialogues, this script runs those
 * files in an isolated Node `vm` context with a fake `window`, then writes each collection as a
 * JSON file into `backend/src/main/resources/content/`. The backend serves them from the classpath.
 *
 * Run it again whenever you edit the original `data/*.js` files:
 *
 *     node tools/export-content.mjs            (from the hanbit-react-spring folder)
 *
 * Optional arguments: `--src <folder with data/>` and `--out <target folder>`.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));

/** Reads `--name value` from the command line, or returns the fallback. */
function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

// By default the original app sits one folder above hanbit-react-spring.
const srcRoot = resolve(arg('src', join(here, '..', '..')));
const outDir = resolve(arg('out', join(here, '..', 'backend', 'src', 'main', 'resources', 'content')));

// Load order matters only in that each file adds to the same KDATA object.
const FILES = ['vocab.js', 'hangul.js', 'grammar.js', 'stories.js', 'dialogues.js'];

// A sandbox with just enough of a browser for the data files: they only touch `window`.
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of FILES) {
  const path = join(srcRoot, 'data', f);
  vm.runInContext(readFileSync(path, 'utf8'), sandbox, { filename: path });
}
const K = sandbox.window.KDATA;
if (!K || !K.vocab) throw new Error(`No KDATA found: is ${srcRoot} the original Hanbit folder?`);

// Round-trip through JSON so values created inside the vm become plain objects.
const plain = (v) => JSON.parse(JSON.stringify(v));

const outputs = {
  'units.json': K.units, // [{ id, title, ko, icon, wordIds[] }]
  'vocab.json': K.vocab, // [{ id, unit, ko, en, exKo, exEn }]
  'hangul.json': K.hangul, // { groups[], batchim[], reading[] }
  'grammar.json': K.grammar, // [{ id, unit, title, pattern, explain, examples, quiz }]
  'stories.json': K.stories, // [{ id, unit, level, emoji, title, titleEn, sentences, gloss, questions }]
  'dialogues.json': K.dialogues // [{ id, unit, emoji, title, titleEn, npc, setting, nodes }]
};

mkdirSync(outDir, { recursive: true });
for (const [name, value] of Object.entries(outputs)) {
  writeFileSync(join(outDir, name), JSON.stringify(plain(value), null, 1) + '\n', 'utf8');
}

console.log(
  `Exported to ${outDir}: ${K.units.length} units, ${K.vocab.length} words, ${K.grammar.length} grammar lessons, ` +
    `${K.stories.length} stories, ${K.dialogues.length} dialogues.`
);
