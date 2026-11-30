// One website-owned clock synchronizes exported numeric environment inputs.
// Scene playback and form state stay mounted while the light changes.
const key = 'portfolio-theme';
const browser = typeof window !== 'undefined';
const system = browser ? window.matchMedia('(prefers-color-scheme: dark)') : null;
const reduced = browser ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
let preference = null;
try { const saved = browser && localStorage.getItem(key); if (saved === 'dark' || saved === 'light') preference = saved; } catch {}
let theme = preference || (system?.matches ? 'dark' : 'light');
let progress = theme === 'dark' ? 1 : 0;
let target = progress, start = progress, began = 0, duration = 1600, raf = 0, last = -Infinity;
const themes = new Set(), frames = new Set();
let listening = false;
const paint = () => { if (browser) { document.documentElement.dataset.theme = theme; document.documentElement.style.colorScheme = theme; } };
const publish = () => { for (const callback of frames) callback(progress); };
const finish = () => { if (raf) cancelAnimationFrame(raf); raf = 0; progress = target; publish(); };
function tick(time) {
  raf = 0;
  const fraction = Math.min(1, (time - began) / duration);
  if (time - last >= 1000 / 30 || fraction === 1) {
    last = time;
    const eased = fraction * fraction * (3 - 2 * fraction);
    progress = start + (target - start) * eased;
    publish();
  }
  if (fraction < 1) raf = requestAnimationFrame(tick);
}
function change(next, persist = false) {
  if (persist) { preference = next; try { localStorage.setItem(key, next); } catch {} }
  if (next === theme) return;
  theme = next; target = next === 'dark' ? 1 : 0; paint();
  for (const callback of themes) callback();
  if (raf) cancelAnimationFrame(raf);
  if (reduced?.matches || document.hidden) { finish(); return; }
  start = progress; began = performance.now(); duration = Math.max(160, 1600 * Math.abs(target - start)); last = -Infinity;
  raf = requestAnimationFrame(tick);
}
const onSystem = () => { if (!preference) change(system.matches ? 'dark' : 'light'); };
const onReduced = () => { if (reduced.matches) finish(); };
const onVisibility = () => { if (document.hidden) finish(); };
const onStorage = event => {
  if (event.key !== key && event.key !== null) return;
  preference = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : null;
  change(preference || (system.matches ? 'dark' : 'light'));
};
function retain() {
  if (!browser || listening) return;
  listening = true; system.addEventListener('change', onSystem); reduced.addEventListener('change', onReduced);
  document.addEventListener('visibilitychange', onVisibility); window.addEventListener('storage', onStorage);
}
function release() {
  if (!listening || themes.size || frames.size) return;
  listening = false; system.removeEventListener('change', onSystem); reduced.removeEventListener('change', onReduced);
  document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('storage', onStorage);
  finish();
}
export const getTheme = () => theme;
export const toggleTheme = () => change(theme === 'dark' ? 'light' : 'dark', true);
export function subscribeTheme(callback) { themes.add(callback); retain(); return () => { themes.delete(callback); release(); }; }
export function subscribeNight(callback) { frames.add(callback); retain(); callback(progress); return () => { frames.delete(callback); release(); }; }
// Runs now if no theme fade is in flight, otherwise once it lands on its target.
const isSettled = () => Math.abs(progress - target) < 1e-6;
export function whenThemeSettled(callback) {
  if (isSettled()) { callback(); return () => {}; }
  const settled = () => { if (!isSettled()) return; frames.delete(settled); release(); callback(); };
  frames.add(settled); retain();
  return () => { if (frames.delete(settled)) release(); };
}
export const handleThemeEvent =event => { if (event.type === 'theme-toggle') toggleTheme(); };
paint();
