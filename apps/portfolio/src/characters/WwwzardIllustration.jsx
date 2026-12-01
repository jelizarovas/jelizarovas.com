import React, {useEffect, useRef, useState} from 'react';
import './wwwzard-illustration.css';
import {registerIllustration} from './transport';
import {handleThemeEvent} from '../theme';
import {concealLive, posterMarkup, revealWhenSettled} from './posters';
import ScenePoster from './ScenePoster';

let homePromise=null,homeController=null;
const STEP_RATE=240;
// Built in idle time so the mount skips validating and compiling the rig (~11 ms -> ~4 ms).
// Same scene object and providers as the mount; single use, the player owns and disposes it.
function buildHomeController([{createIllustrationController},{default:scene},{applyMotionLayers}]){
 const schedule=window.requestIdleCallback||(fn=>setTimeout(fn,200));
 schedule(()=>{
  if(homeController)return;
  try{homeController=createIllustrationController(scene,{motionLayerSolver:applyMotionLayers,stepRate:STEP_RATE});}catch{homeController=null;}
 });
}
// Shared with the router so Home's rig is warm before a visitor travels back to it.
export function prewarmHome(){
 homePromise??=Promise.all([import('@posecraft/runtime'),import('./wwwzard.scene.json'),import('@posecraft/runtime/features')])
  .then(loaded=>{buildHomeController(loaded);return loaded;})
  .catch(error=>{homePromise=null;throw error;});
 return homePromise;
}

// The portfolio owns its scene. Playback comes only from the installed archive.
// The first-frame poster holds the box until the rig takes over (see posters.js).
export default function WwwzardIllustration({compact=false}){
 const stage=useRef(null),host=useRef(null),player=useRef(null),[ready,setReady]=useState(false);
 useEffect(()=>{
  let canceled=false,started=false,unregister=()=>{},cancelReveal=()=>{};
  const element=host.current,box=stage.current;
  const fail=()=>{if(canceled)return;cancelReveal();concealLive(box);setReady(false);};
  async function load(){
   if(started)return;started=true;
   try{
    const loaded=await prewarmHome();
    const [{mountIllustration},{default:scene},{applyMotionLayers:motionLayerSolver}]=loaded;
    if(canceled)return;
    const options={motionLayerSolver,stepRate:STEP_RATE,label:'Wwwzard working at his laptop',reducedMotion:'system',hostMotion:false,onEvent:handleThemeEvent,onError:()=>{unregister();player.current?.dispose();player.current=null;fail();}};
    const controller=homeController;homeController=null;
    try{player.current=mountIllustration(element,scene,controller?{...options,controller}:options);}
    catch(error){if(!controller)throw error;controller.dispose?.();player.current=mountIllustration(element,scene,options);}
    buildHomeController(loaded); // ready for the next visit to Home
    unregister=registerIllustration(element,player.current,scene);
    // Same task as the mount: the rig's DOM equals the poster until its first frame.
    cancelReveal=revealWhenSettled(box,()=>setReady(true));
   }catch{fail();}
  }
  // The runtime host is display:none until the swap, so watch the stage.
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))void load();});
  observer.observe(box);
  return ()=>{canceled=true;cancelReveal();concealLive(box);observer.disconnect();unregister();player.current=null;};
 },[]);
 return <div ref={stage} className={`wwwzard-stage wwwzard-live${compact?' wwwzard-stage-compact':''}`}>
  {!ready&&<ScenePoster markup={posterMarkup('home')}/>}
  <div ref={host} className="wwwzard-runtime" aria-hidden={!ready} tabIndex={ready?0:-1} role="group" aria-label="Interactive Wwwzard. Click his laptop, or press Enter to open or close it. Move near the plant to stir its leaves." onPointerDownCapture={event=>{event.currentTarget.dataset.pointerFocus="true";}} onBlur={event=>{delete event.currentTarget.dataset.pointerFocus;}} onKeyDown={event=>{delete event.currentTarget.dataset.pointerFocus;if(event.key==="Enter"||event.key===" "){event.preventDefault();player.current?.dispatch("laptop-click");}}}/>
 </div>;
}
