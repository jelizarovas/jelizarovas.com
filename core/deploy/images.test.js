import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// Enforces the image rules in AGENTS.md: WebP (or SVG) only, sized for display,
// every shipped image referenced, every referenced image present.
const root = fileURLToPath(new URL('../../', import.meta.url));
const publicDir = path.join(root, 'apps/portfolio/public');
const imagesDir = path.join(publicDir, 'images');

const BUDGET_KB = { dock: 12, default: 80 };

// Temporary exceptions. Remove each entry when its follow-up lands.
const PENDING = new Map([
  // Ukis story records still point at these PNGs (shrunk to 480px meanwhile). Switch the two
  // coverImage paths in Ukis to /images/stories/{quoting,warehouse}-wwwzard-v1.webp, sync, delete.
  ['images/story-quoting-wwwzard-v1.png', 'ukis-cover'],
  ['images/story-warehouse-wwwzard-v1.png', 'ukis-cover'],
  ['images/stories/quoting-wwwzard-v1.webp', 'ukis-cover'],
  ['images/stories/warehouse-wwwzard-v1.webp', 'ukis-cover'],
  // Character loading fallbacks, pending the live-rig-first loading work.
  ['images/wwwzard-home-sprite-v2.png', 'character-fallback'],
  ['images/wwwzard-projects-action-v7.webp', 'character-fallback'],
  ['images/wwwzard-stories-action-v7.webp', 'character-fallback'],
  ['images/wwwzard-contact-action-v7.webp', 'character-fallback']
]);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const shipped = walk(imagesDir)
  .filter(file => !file.endsWith('.gitkeep'))
  .map(file => path.relative(publicDir, file).split(path.sep).join('/'));

function referencedImages() {
  const sources = [
    ...walk(path.join(root, 'apps/portfolio/src')),
    ...walk(path.join(root, 'core')).filter(file => !/(\.test\.js|fixture\.json)$/.test(file))
  ].filter(file => /\.(jsx?|css|json)$/.test(file));
  const refs = new Set();
  for (const file of sources) {
    for (const match of fs.readFileSync(file, 'utf8').matchAll(/\/(images\/[A-Za-z0-9_./-]+\.(?:webp|png|jpe?g|gif|svg|avif))/g)) {
      refs.add(match[1]);
    }
  }
  return refs;
}

test('shipped images are WebP or SVG', () => {
  const offenders = shipped.filter(file => !/\.(webp|svg)$/.test(file) && !PENDING.has(file));
  assert.deepEqual(offenders, [], 'Convert these to WebP (see AGENTS.md "Images").');
});

test('shipped images fit their size budget', () => {
  const offenders = shipped.filter(file => !PENDING.has(file)).flatMap(file => {
    const kb = fs.statSync(path.join(publicDir, file)).size / 1024;
    const budget = file.startsWith('images/dock/') ? BUDGET_KB.dock : BUDGET_KB.default;
    return kb > budget ? [`${file} is ${Math.round(kb)} KB (budget ${budget} KB)`] : [];
  });
  assert.deepEqual(offenders, [], 'Resize/re-encode these (see AGENTS.md "Images").');
});

test('every referenced image exists and every shipped image is referenced', () => {
  const refs = referencedImages();
  const missing = [...refs].filter(ref => !fs.existsSync(path.join(publicDir, ref)));
  assert.deepEqual(missing, [], 'Referenced images are missing from apps/portfolio/public.');
  // Dock icons are referenced through a template path in dock-icons.jsx.
  const orphans = shipped.filter(file => !refs.has(file) && !file.startsWith('images/dock/') && !PENDING.has(file));
  assert.deepEqual(orphans, [], 'Delete unreferenced images, or reference them.');
});
