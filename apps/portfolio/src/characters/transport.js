import {subscribeNight} from '../theme';
// The website supplies page progress; artwork and response poses remain in scenes.
const illustrations = new Map();
let activeMotion = null;
let transitionActive = false;
const finishListeners = new Set();
export function setRouteTransitionActive(active) {
  transitionActive = Boolean(active);
  if (!transitionActive && finishListeners.size) {
    const callbacks = [...finishListeners];
    finishListeners.clear();
    for (const callback of callbacks) callback();
  }
}
export function isRouteTransitionActive() {
  return transitionActive;
}
export function onRouteTransitionFinish(callback) {
  if (!transitionActive) {
    callback();
    return () => {};
  }
  finishListeners.add(callback);
  return () => finishListeners.delete(callback);
}
export function registerIllustration(element, player, scene) {
  const entry = {element, player, leased:false, released:false};
  const nightActors = (scene?.actors || []).filter(actor => scene.packs[actor.pack]?.inputs?.night?.type === 'number');
  entry.releaseTheme = nightActors.length ? subscribeNight(value => {
    for (const actor of nightActors) player.setInput(actor.id, 'night', value);
  }) : () => {};
  illustrations.set(element, entry);
  if (activeMotion && activeMotion.page.contains(element)) player.setHostTransition(activeMotion.sample);
  return () => {
    if(entry.released)return;
    entry.released=true;
    if(illustrations.get(element)===entry)illustrations.delete(element);
    // The departing renderer has one short-lived owner after its route unmounts.
    if(!entry.leased){entry.releaseTheme();player.dispose();}
  };
}
export function updateIllustrations(page, sample) {
  activeMotion = {page, sample};
  for (const {element, player} of illustrations.values()) if (page.contains(element)) player.setHostTransition(sample);
}
export function clearIllustrations() {
  activeMotion = null;
  for (const {player} of illustrations.values()) player.clearHostTransition();
}
export function pageIllustrationsReady(page) {
  return [...page.querySelectorAll('.wwwzard-runtime,.portfolio-character-runtime')]
    // Measure the stage: the runtime host is display:none until its poster swap.
    .filter(element => { const r = (element.parentElement || element).getBoundingClientRect(); return r.width > 0 && r.height > 0; })
    .every(element => illustrations.has(element));
}
// Transfer the already mounted renderer into the inert departing page. Keeping
// the mount element preserves renderer bindings and avoids validation, rig
// compilation and repeated full-scene preview renders on every navigation.
export function cloneIllustrations(page, clone) {
  const selector = '.wwwzard-runtime,.portfolio-character-runtime';
  const originals = [...page.querySelectorAll(selector)], copies = [...clone.querySelectorAll(selector)];
  const leases = [];
  originals.forEach((element, index) => {
    const entry=illustrations.get(element), target=copies[index];
    if(!entry||!target)return;
    const anchor=document.createComment('illustration mount'),playing=entry.player.controller.playing;
    element.before(anchor);entry.leased=true;entry.player.pause();target.replaceWith(element);
    leases.push({entry,anchor,playing});
  });
  let disposed=false;
  return {
    update(sample) {if(!disposed)for(const {entry} of leases)entry.player.setHostTransition(sample);},
    dispose() {
      if(disposed)return;disposed=true;
      for(const {entry,anchor,playing}of leases){
        entry.leased=false;
        if(entry.released){entry.releaseTheme();entry.player.dispose();anchor.remove();}
        else if(anchor.isConnected){anchor.replaceWith(entry.element);entry.player.clearHostTransition();if(playing)entry.player.play();}
        else{entry.releaseTheme();entry.player.dispose();illustrations.delete(entry.element);}
      }
    }
  };
}