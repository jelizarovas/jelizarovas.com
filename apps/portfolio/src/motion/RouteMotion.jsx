import {useLayoutEffect, useRef} from 'react';
import {useLocation, useRouter} from '@tanstack/react-router';
import {routeDirection} from './route-direction';
import {cloneIllustrations, clearIllustrations, pageIllustrationsReady, setRouteTransitionActive, updateIllustrations} from '../characters/transport';
import './route-motion.css';

// One 600 ms sequence: the page travels for the first 360 ms (travelEnd), and the
// characters brace, overshoot and settle over the rest (scene-authored).
const duration = 600, travelEnd = .6, maxReadyWait = 150;
const travelEasing = 'cubic-bezier(0.32, 0.72, 0, 1)';
let current = null;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function finish() {
  const motion = current; current = null;
  if (!motion) return;
  cancelAnimationFrame(motion.raf); clearTimeout(motion.timeout);
  motion.layerAnim?.cancel(); motion.pageAnim?.cancel();
  motion.illustrations?.dispose(); motion.layer.remove();
  motion.page.style.transform = ''; motion.page.style.opacity = ''; motion.page.style.willChange = '';
  motion.page.removeAttribute('data-route-moving');
  clearIllustrations();
  setRouteTransitionActive(false);
}
function capture(from, to) {
  finish();
  const direction = routeDirection(from, to);
  if (!direction || reduced()) return;
  const page = document.querySelector('[data-page-motion]'), viewport = document.querySelector('.site-scroll');
  if (!page || !viewport) return;
  const box = viewport.getBoundingClientRect(), clone = page.cloneNode(true), layer = document.createElement('div');
  layer.className = 'route-outgoing'; layer.setAttribute('aria-hidden','true'); layer.inert = true;
  Object.assign(layer.style,{top:box.top+'px',left:box.left+'px',width:box.width+'px',height:box.height+'px'});
  clone.removeAttribute('data-page-motion'); clone.setAttribute('data-departing-page','');
  Object.assign(clone.style,{transform:'none',visibility:'visible',position:'relative',top:-viewport.scrollTop+'px',height:page.offsetHeight+'px',minHeight:'100%'});
  layer.append(clone); document.body.append(layer);
  const motion = {page, layer, direction, raf:0, timeout:0, started:false, illustrations:null, layerAnim:null, pageAnim:null}; current = motion;
  try { motion.illustrations = cloneIllustrations(page, clone); }
  catch (error) { finish(); console.error('Page motion failed',error); return; }
  // opacity, not visibility: rig and poster parts carry visibility="visible" and would show through.
  page.style.opacity = '0';
  motion.timeout = setTimeout(finish,1500);
}
function enter() {
  const motion = current;
  if (!motion || motion.started) return;
  motion.started = true;
  // Arrival starts braced: renderers that mount while the page waits (offscreen) pick up
  // this progress-0 sample on registration, so no neutral frame is ever shown.
  motion.illustrations?.update({phase:'depart',direction:motion.direction,progress:0});
  updateIllustrations(motion.page,{phase:'arrive',direction:motion.direction,progress:0});
  const waitingSince = performance.now();
  function wait(now) {
    if (current !== motion) return;
    if (!pageIllustrationsReady(motion.page) && now-waitingSince < maxReadyWait) {motion.raf=requestAnimationFrame(wait);return;}
    clearTimeout(motion.timeout);
    // Backstop: if frames stop arriving (a throttled tab), still clean up the departing copy.
    motion.timeout = setTimeout(finish, duration + 400);
    setRouteTransitionActive(true);
    motion.page.style.opacity = ''; motion.page.style.willChange = 'transform';
    motion.page.dataset.routeMoving = String(motion.direction);
    const start = now, width = motion.layer.getBoundingClientRect().width;
    const travelMs = Math.round(duration * travelEnd);
    const useWaapi = typeof motion.layer.animate === 'function' && typeof motion.page.animate === 'function';
    if (useWaapi) {
      motion.layerAnim = motion.layer.animate(
        [{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${motion.direction * width}px,0,0)` }],
        { duration: travelMs, easing: travelEasing, fill: 'forwards' }
      );
      motion.pageAnim = motion.page.animate(
        [{ transform: `translate3d(${-motion.direction * width}px,0,0)` }, { transform: 'translate3d(0,0,0)' }],
        { duration: travelMs, easing: travelEasing, fill: 'forwards' }
      );
    }
    function tick(time) {
      if (current !== motion) return;
      if (reduced() || document.hidden) {finish();return;}
      // The sequence clock, not the page animation's: that one ends (and its currentTime
      // stops) at travelEnd, which would hold progress there and never finish.
      const progress = Math.min(1, Math.max(0, time - start) / duration);
      if (!useWaapi) {
        const p = Math.min(1, progress / travelEnd);
        const travel = p * p * (3 - 2 * p);
        motion.layer.style.transform = `translate3d(${motion.direction * width * travel}px,0,0)`;
        motion.page.style.transform = `translate3d(${-motion.direction * width * (1 - travel)}px,0,0)`;
      }
      motion.illustrations?.update({phase:'depart',direction:motion.direction,progress});
      updateIllustrations(motion.page,{phase:'arrive',direction:motion.direction,progress});
      if (progress < 1) motion.raf = requestAnimationFrame(tick); else finish();
    }
    tick(start);
  }
  motion.raf=requestAnimationFrame(wait);
}
export default function RouteMotion() {
  const router=useRouter(), pathname=useLocation({select:location=>location.pathname}), previous=useRef(pathname);
  useLayoutEffect(()=>{
    const off=router.subscribe('onBeforeLoad',({fromLocation,toLocation})=>capture(fromLocation?.pathname,toLocation.pathname));
    const cancel=()=>finish(); const media=matchMedia('(prefers-reduced-motion: reduce)');
    window.addEventListener('resize',cancel);document.addEventListener('visibilitychange',cancel);media.addEventListener('change',cancel);
    return()=>{off();finish();window.removeEventListener('resize',cancel);document.removeEventListener('visibilitychange',cancel);media.removeEventListener('change',cancel);};
  },[router]);
  useLayoutEffect(()=>{if(previous.current!==pathname){previous.current=pathname;enter();}},[pathname]);
  return null;
}