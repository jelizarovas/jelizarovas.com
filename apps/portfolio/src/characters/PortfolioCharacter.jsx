import React, {useEffect, useRef, useState} from 'react';
import {characterUsage} from './usage';
import './portfolio-character.css';
import {isRouteTransitionActive, onRouteTransitionFinish, registerIllustration} from './transport';
import {handleThemeEvent} from '../theme';
import {bindContactKeyboard} from './contact-keyboard';

const scenes={
  stories:()=>import('./wwwzard-stories.scene.json'),
  projects:()=>import('./wwwzard-projects.scene.json'),
  contact:()=>import('./wwwzard-contact.scene.json'),
};

const prewarmCache=new Map();
let runtimePromise=null;
let featuresPromise=null;

function loadRuntime(){
  runtimePromise??=import('@posecraft/runtime');
  return runtimePromise;
}

function loadFeatures(){
  featuresPromise??=import('@posecraft/runtime/features');
  return featuresPromise;
}

export function prewarmCharacter(scene){
  if(!scenes[scene])return null;
  let pending=prewarmCache.get(scene);
  if(!pending){
    pending=Promise.all([loadRuntime(),scenes[scene]()]).then(async([runtime,{default:document}])=>{
      const features=document.motionLayers?.length?await loadFeatures():null;
      return{runtime,document,features};
    }).catch(error=>{
      prewarmCache.delete(scene);
      throw error;
    });
    prewarmCache.set(scene,pending);
  }
  return pending;
}

// Page intent is translated into exported scene events here. Form values never
// enter the animation runtime, and each route loads only its own scene.
export default function PortfolioCharacter({scene,activity,variant='section'}){
  const host=useRef(null),player=useRef(null),intent=useRef(activity),sent=useRef(null),lastVisitor=useRef(0);
  const [ready,setReady]=useState(false);
  intent.current=activity;
  useEffect(()=>{
    let canceled=false,started=false,unregister=()=>{},releaseKeyboard=()=>{},cancelDeferred=()=>{};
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
        const loaded=await prewarmCharacter(scene);
        if(canceled||!loaded)return;
        const {runtime:{mountIllustration,ActorBehaviorRuntime},document,features:motionFeatures}=loaded;
        const mount=()=>{
          if(canceled)return;
          try{
            const features={...(motionFeatures?{motionLayerSolver:motionFeatures.applyMotionLayers}:{}),...(scene==='contact'?{actorBehaviorFactory:ActorBehaviorRuntime}:{})};
            player.current=mountIllustration(element,document,{...features,stepRate:240,label:`Wwwzard ${scene} illustration`,reducedMotion:'system',hostMotion:false,onEvent:handleThemeEvent,onError:fail});
            element.querySelector('svg')?.setAttribute('preserveAspectRatio','xMidYMid meet');
            if(scene==='contact'&&intent.current){player.current.dispatch(intent.current);sent.current=intent.current;}
            unregister=registerIllustration(element,player.current,document);
            if(scene==='contact')releaseKeyboard=bindContactKeyboard(element.closest('.contact-page')?.querySelector('form'),player.current);
            setReady(true);
          }catch{fail();}
        };
        // Never compile a cold rig mid-slide; glide with the fallback image and mount on settle.
        if(isRouteTransitionActive())cancelDeferred=onRouteTransitionFinish(mount);
        else mount();
      }catch{fail();}
    }
    void load();
    return()=>{canceled=true;cancelDeferred();contactPage?.removeEventListener('posecraft:compose',compose);releaseKeyboard();unregister();player.current=null;};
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
