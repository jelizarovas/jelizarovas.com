// Regenerates the first-frame posters in src/characters/posters/ with Posecraft's
// exporter and records which scene bytes each one was drawn from.
// Usage: npm run posters   (POSECRAFT_DIR defaults to ../posecraft next to this repo)
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const characters = fileURLToPath(new URL('../src/characters/', import.meta.url));
const out = path.join(characters, 'posters');
const posecraft = path.resolve(process.env.POSECRAFT_DIR || fileURLToPath(new URL('../../../../posecraft/', import.meta.url)));
const exporter = path.join(posecraft, 'tools/export-scene-poster.mjs');
if (!fs.existsSync(exporter)) throw new Error(`Posecraft exporter not found at ${exporter}. Set POSECRAFT_DIR.`);

const POSTERS = {
  home: {scene: 'wwwzard.scene.json', label: 'Wwwzard working at his laptop'},
  projects: {scene: 'wwwzard-projects.scene.json', label: 'Wwwzard drawing'},
  stories: {scene: 'wwwzard-stories.scene.json', label: 'Wwwzard reading'},
  contact: {scene: 'wwwzard-contact.scene.json', label: 'Wwwzard at his desk'}
};

// Line endings normalized so Windows and CI checkouts agree (see core/deploy/character-posters.test.js).
const sceneHash = file => createHash('sha256').update(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).digest('hex');

const manifest = {};
for (const [name, {scene, label}] of Object.entries(POSTERS)) {
  const file = path.join(characters, scene);
  const result = JSON.parse(execFileSync(process.execPath, [exporter, file, '--out', out, '--name', `wwwzard-${name}`, '--prefix', `wwz-${name}`, '--label', label], {cwd: posecraft, encoding: 'utf8'}));
  if (result.mode !== 'css') throw new Error(`${scene} exported as "${result.mode}"; the portfolio expects one themed SVG.`);
  manifest[`wwwzard-${name}.poster.svg`] = {scene, sha256: sceneHash(file), gzipBytes: result.files[0].gzipBytes};
  console.log(`${name}: ${result.files[0].gzipBytes} B gzip`);
}
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
