import {useLayoutEffect, useRef} from 'react';
import {useLocation, useRouter} from '@tanstack/react-router';
import {routeDirection} from './route-direction';
import {cloneIllustrations, clearIllustrations, pageIllustrationsReady, updateIllustrations} from '../characters/transport';
import './route-motion.css';

const duration = 850, travelEnd = .75;
let current = null;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function finish() {
  const motion = current; current = null;
  if (!motion) return;
  cancelAnimationFrame(motion.raf); clearTimeout(motion.timeout);
  motion.illustrations?.dispose(); motion.layer.remove();
  motion.page.style.transform = ''; motion.page.style.visibility = ''; motion.page.style.willChange = '';
  motion.page.removeAttribute('data-route-moving');
  clearIllustrations();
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
  const motion = {page, layer, direction, raf:0, timeout:0, started:false, illustrations:null}; current = motion;
  try { motion.illustrations = cloneIllustrations(page, clone); }
  catch (error) { finish(); console.error('Page motion failed',error); return; }
  page.style.visibility = 'hidden';
  motion.timeout = setTimeout(finish,2000);
}
function enter() {
  const motion = current;
  if (!motion || motion.started) return;
  motion.started = true;
  const waitingSince = performance.now();
  function wait(now) {
    if (current !== motion) return;
    if (!pageIllustrationsReady(motion.page) && now-waitingSince < 700) {motion.raf=requestAnimationFrame(wait);return;}
    clearTimeout(motion.timeout);
    motion.page.style.visibility = ''; motion.page.style.willChange = 'transform';
    motion.page.dataset.routeMoving = String(motion.direction);
    const start = now, width = motion.layer.getBoundingClientRect().width;
    function tick(time) {
      if (current !== motion) return;
      if (reduced() || document.hidden) {finish();return;}
      const progress=Math.min(1,(time-start)/duration), p=Math.min(1,progress/travelEnd);
      // Smooth acceleration and braking. The last quarter is stationary settle.
      const travel=p*p*(3-2*p);
      motion.layer.style.transform=`translateX(${motion.direction*width*travel}px)`;
      motion.page.style.transform=`translateX(${-motion.direction*width*(1-travel)}px)`;
      motion.illustrations?.update({phase:'depart',direction:motion.direction,progress});
      updateIllustrations(motion.page,{phase:'arrive',direction:motion.direction,progress});
      if(progress<1)motion.raf=requestAnimationFrame(tick);else finish();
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