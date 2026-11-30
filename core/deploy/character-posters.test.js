import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

// The first-frame posters must be redrawn whenever a scene changes, or the swap
// to the live rig jumps. Regenerate with `npm --prefix apps/portfolio run posters`.
const characters = fileURLToPath(new URL('../../apps/portfolio/src/characters/', import.meta.url));
const posters = path.join(characters, 'posters');
const manifest = JSON.parse(fs.readFileSync(path.join(posters, 'manifest.json'), 'utf8'));
const sceneHash = file => createHash('sha256').update(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).digest('hex');

test('every Wwwzard scene has a poster drawn from its current bytes', () => {
  const scenes = fs.readdirSync(characters).filter(file => file.endsWith('.scene.json')).sort();
  assert.deepEqual(Object.values(manifest).map(entry => entry.scene).sort(), scenes);
  for (const [poster, {scene, sha256}] of Object.entries(manifest)) {
    assert.ok(fs.existsSync(path.join(posters, poster)), `${poster} is missing`);
    assert.equal(sceneHash(path.join(characters, scene)), sha256, `${scene} changed; regenerate ${poster}`);
  }
});

test('posters are inert, themed and within budget', () => {
  for (const [poster, {gzipBytes}] of Object.entries(manifest)) {
    const svg = fs.readFileSync(path.join(posters, poster), 'utf8');
    assert.doesNotMatch(svg, /<script|<foreignObject|\son[a-z]+=|javascript:/i, poster);
    assert.match(svg, /\[data-theme=dark\]/, `${poster} must follow the page theme`);
    assert.ok(gzipBytes <= 12 * 1024, `${poster} is ${gzipBytes} B gzip (budget 12 KB)`);
  }
});
