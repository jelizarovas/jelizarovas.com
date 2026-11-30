import React, {useEffect, useRef, useState} from 'react';
import {characterUsage} from './usage';
import './portfolio-character.css';
import {registerIllustration} from './transport';
import {handleThemeEvent} from '../theme';
import {bindContactKeyboard} from './contact-keyboard';

const scenes={
  stories:()=>import('./wwwzard-stories.scene.json'),
  projects:()=>import('./wwwzard-projects.scene.json'),
  contact:()=>import('./wwwzard-contact.scene.json'),
};

// Page intent is translated into exported scene events here. Form values never
// enter the animation runtime, and each route loads only its own scene.
export default function PortfolioCharacter({scene,activity,variant='section'}){
  const host=useRef(null),player=useRef(null),intent=useRef(activity),sent=useRef(null),lastVisitor=useRef(0);
  const [ready,setReady]=useState(false);
  intent.current=activity;
  useEffect(()=>{
    let canceled=false,started=false,unregister=()=>{},releaseKeyboard=()=>{};
    const element=host.current;
    const contactPage=scene==='contact'?element.closest('.contact-page'):null;
    const compose=()=>player.current?.dispatch('compose');
    contactPage?.addEventListener('posecraft:compose',compose);
    setReady(false);sent.current=null;
    const fail=()=>{
      if(canceled)return;
      releaseKeyboard();unregister();player.current?.dispose();player.current=null;setReady(false);
    };
    async function load(){
      if(started)return;started=true;
      try{
        const [{mountIllustration,ActorBehaviorRuntime},{default:document}]=await Promise.all([import('@posecraft/runtime'),scenes[scene]()]);
        if(canceled)return;
        const features={...(document.motionLayers?.length?{motionLayerSolver:(await import('@posecraft/runtime/features')).applyMotionLayers}:{}),...(scene==='contact'?{actorBehaviorFactory:ActorBehaviorRuntime}:{})};
        if(canceled)return;
        player.current=mountIllustration(element,document,{...features,stepRate:240,label:`Wwwzard ${scene} illustration`,reducedMotion:'system',hostMotion:false,onEvent:handleThemeEvent,onError:fail});
        element.querySelector('svg')?.setAttribute('preserveAspectRatio','xMidYMid meet');
        if(scene==='contact'&&intent.current){player.current.dispatch(intent.current);sent.current=intent.current;}
        unregister=registerIllustration(element,player.current,document);
        if(scene==='contact')releaseKeyboard=bindContactKeyboard(element.closest('.contact-page')?.querySelector('form'),player.current);
        setReady(true);
      }catch{fail();}
    }
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))void load();});
    observer.observe(element);
    return()=>{canceled=true;contactPage?.removeEventListener('posecraft:compose',compose);observer.disconnect();releaseKeyboard();unregister();player.current=null;};
  },[scene]);
  useEffect(()=>{
    if(scene!=='contact'||!player.current||!activity||sent.current===activity)return;
    player.current.dispatch(activity);sent.current=activity;
  },[activity,scene,ready]);
  const source=characterUsage[scene],prefix=variant==='studio'?'studio-character':'section-wwwzard';
  return <div className="portfolio-character" data-scene={scene} data-posecraft-ready={ready} data-activity={activity}
    onPointerEnter={()=>{const now=performance.now();if(scene!=='contact'&&now-lastVisitor.current>5000){lastVisitor.current=now;player.current?.dispatch('visitor');}}}>
    {!ready&&<><img className={`${prefix}-motion`} src={source.motion} alt="" aria-hidden="true"/><img className={`${prefix}-still`} src={source.still} alt="" aria-hidden="true"/></>}
    <div ref={host} className="portfolio-character-runtime" role="group" tabIndex={ready?0:-1} aria-label={scene==="stories"?"Wwwzard reading. Click the book or press Enter to turn a page.":scene==="projects"?"Wwwzard drawing. Click his model or press Enter to inspect it.":"Wwwzard at his desk. Press Enter to wake him."} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();player.current?.dispatch(scene==="stories"?"turn-page":scene==="projects"?"inspect-project":"wake");}}}/>
  </div>;
}
