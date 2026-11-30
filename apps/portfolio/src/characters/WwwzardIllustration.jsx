import React, {useEffect, useRef, useState} from 'react';
import './wwwzard-illustration.css';
import {registerIllustration} from './transport';
import {handleThemeEvent} from '../theme';

// The portfolio owns its scene. Playback comes only from the installed archive.
export default function WwwzardIllustration({compact=false}){
 const host=useRef(null),player=useRef(null),[ready,setReady]=useState(false);
 useEffect(()=>{
  let canceled=false,started=false,unregister=()=>{};
  const element=host.current;
  async function load(){
   if(started)return;started=true;
   try{
    const [{mountIllustration},{default:scene}]=await Promise.all([import('@posecraft/runtime'),import('./wwwzard.scene.json')]);
    const motionLayerSolver=(await import('@posecraft/runtime/features')).applyMotionLayers;
    if(canceled)return;
    player.current=mountIllustration(element,scene,{motionLayerSolver,stepRate:240,label:'Wwwzard working at his laptop',reducedMotion:'system',hostMotion:false,onEvent:handleThemeEvent,onError:()=>{setReady(false);unregister();player.current?.dispose();player.current=null;}});
    unregister=registerIllustration(element,player.current,scene);
    setReady(true);
   }catch{if(!canceled)setReady(false);}
  }
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))void load();});
  observer.observe(element);
  return ()=>{canceled=true;observer.disconnect();unregister();player.current=null;};
 },[]);
 return <div className={`wwwzard-stage wwwzard-live${compact?' wwwzard-stage-compact':''}`} data-posecraft-ready={ready}>
  {!ready&&<div className="wwwzard-typing-sprite" role="img" aria-label="Wwwzard working at his laptop"/>}
  <div ref={host} className="wwwzard-runtime" aria-hidden={!ready} tabIndex={ready?0:-1} role="group" aria-label="Interactive Wwwzard. Click his laptop, or press Enter to open or close it. Move near the plant to stir its leaves." onPointerDownCapture={event=>{event.currentTarget.dataset.pointerFocus="true";}} onBlur={event=>{delete event.currentTarget.dataset.pointerFocus;}} onKeyDown={event=>{delete event.currentTarget.dataset.pointerFocus;if(event.key==="Enter"||event.key===" "){event.preventDefault();player.current?.dispatch("laptop-click");}}}/>
 </div>;
}
