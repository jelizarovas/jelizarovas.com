import homePoster from './posters/wwwzard-home.poster.svg?raw';
import {whenThemeSettled} from '../theme';

// First-frame posters exported by Posecraft (`tools/export-scene-poster.mjs`, see
// posters/README.md). They paint exactly what the live rig paints at mount, in
// either theme, so the swap is invisible. Home ships in the main bundle because
// it is the landing page; the others load with their route.
const loaders = {
  projects: () => import('./posters/wwwzard-projects.poster.svg?raw'),
  stories: () => import('./posters/wwwzard-stories.poster.svg?raw'),
  contact: () => import('./posters/wwwzard-contact.poster.svg?raw')
};
const loaded = new Map([['home', homePoster]]);
const pending = new Map();

export const posterMarkup = scene => loaded.get(scene) ?? null;

export function loadPoster(scene) {
  if (loaded.has(scene)) return Promise.resolve(loaded.get(scene));
  if (!loaders[scene]) return Promise.resolve(null);
  let promise = pending.get(scene);
  if (!promise) {
    promise = loaders[scene]().then(({default: markup}) => { loaded.set(scene, markup); return markup; })
      .catch(() => null).finally(() => pending.delete(scene));
    pending.set(scene, promise);
  }
  return promise;
}

// Swap contract: call right after mountIllustration and registerIllustration, in
// the same task. The poster has only the settled light and dark paints, so wait
// out a theme fade before revealing the rig. Returns a cancel function.
export function revealWhenSettled(stage, onLive) {
  return whenThemeSettled(() => {
    stage.dataset.live = '';
    onLive?.();
  });
}

export function concealLive(stage) {
  if (stage) delete stage.dataset.live;
}
