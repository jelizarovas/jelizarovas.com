// Builds the four Wwwzard scenes from Posecraft's shared source (one character library,
// one desk library, per-scene overlays) and writes them whole into src/characters/.
// The site ships complete scenes, so no page pays for composing them in the browser.
// Usage: npm run scenes   (POSECRAFT_DIR defaults to ../posecraft next to this repo),
// then npm run posters.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveScene } from '@posecraft/runtime/compose';

const characters = fileURLToPath(new URL('../src/characters/', import.meta.url));
const posecraft = path.resolve(process.env.POSECRAFT_DIR || fileURLToPath(new URL('../../../../posecraft/', import.meta.url)));
const shared = path.join(posecraft, 'releases/shared');
if (!fs.existsSync(shared)) throw new Error(`Posecraft shared scenes not found at ${shared}. Set POSECRAFT_DIR.`);
const read = file => JSON.parse(fs.readFileSync(path.join(shared, file), 'utf8'));

const libraries = Object.fromEntries(
  fs.readdirSync(shared).filter(file => file.endsWith('.library.json')).map(file => {
    const library = read(file);
    return [library.id, library];
  })
);

// Site scene file  <-  Posecraft shared file (an overlay to resolve, or an already resolved scene).
const SCENES = {
  'wwwzard.scene.json': 'wwwzard.overlay.json',
  'wwwzard-contact.scene.json': 'wwwzard-contact.overlay.json',
  'wwwzard-stories.scene.json': 'wwwzard-stories.scene.json',
  'wwwzard-projects.scene.json': 'wwwzard-projects.scene.json'
};

for (const [target, source] of Object.entries(SCENES)) {
  const input = read(source);
  const scene = input.format === 'posecraft-scene-overlay'
    ? resolveScene(input, Object.fromEntries(Object.keys(input.libraries).map(id => [id, libraries[id]])))
    : input;
  fs.writeFileSync(path.join(characters, target), `${JSON.stringify(scene)}\n`);
  console.log(`${target}: ${source.endsWith('.overlay.json') ? 'resolved from overlay' : 'copied'} (${fs.statSync(path.join(characters, target)).size} B)`);
}
