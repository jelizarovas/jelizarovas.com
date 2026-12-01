import React, {useEffect, useRef, useState} from 'react';
import './portfolio-character.css';
import {isRouteTransitionActive, onRouteTransitionFinish, registerIllustration} from './transport';
import {handleThemeEvent} from '../theme';
import {bindContactKeyboard} from './contact-keyboard';
import {concealLive, loadPoster, posterMarkup, revealWhenSettled} from './posters';
import ScenePoster from './ScenePoster';

const scenes={
  stories:()=>import('./wwwzard-stories.scene.json'),
  projects:()=>import('./wwwzard-projects.scene.json'),
  contact:()=>import('./wwwzard-contact.scene.json'),
};

const prewarmCache=new Map();
// One fresh controller per scene, built in idle time: mounting with it skips validating and
// compiling the rig, so the arriving page can mount while it waits to slide in.
const controllers=new Map();
const STEP_RATE=240;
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

// The providers a scene mounts with; the prebuilt controller must use the same ones.
function sceneProviders(scene,{runtime,features}){
  return {...(features?{motionLayerSolver:features.applyMotionLayers}:{}),...(scene==='contact'?{actorBehaviorFactory:runtime.ActorBehaviorRuntime}:{})};
}

function buildController(scene,loaded){
  const schedule=window.requestIdleCallback||(fn=>setTimeout(fn,200));
  schedule(()=>{
    if(controllers.has(scene))return;
    try{controllers.set(scene,loaded.runtime.createIllustrationController(loaded.document,{...sceneProviders(scene,loaded),stepRate:STEP_RATE}));}
    catch{controllers.delete(scene);}
  });
}

export function prewarmCharacter(scene){
  if(!scenes[scene])return null;
  void loadPoster(scene);
  let pending=prewarmCache.get(scene);
  if(!pending){
    pending=Promise.all([loadRuntime(),scenes[scene]()]).then(async([runtime,{default:document}])=>{
      const features=document.motionLayers?.length?await loadFeatures():null;
      const loaded={runtime,document,features};
      buildController(scene,loaded);
      return loaded;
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
// The scene's first-frame poster holds the box until the live rig takes over
// (see posters.js); if the rig fails, the poster stays.
export default function PortfolioCharacter({scene,activity}){
  const stage=useRef(null),host=useRef(null),player=useRef(null),intent=useRef(activity),sent=useRef(null),lastVisitor=useRef(0);
  const [ready,setReady]=useState(false),[poster,setPoster]=useState(()=>posterMarkup(scene));
  intent.current=activity;
  useEffect(()=>{
    let canceled=false,started=false,unregister=()=>{},releaseKeyboard=()=>{},cancelDeferred=()=>{},cancelReveal=()=>{};
    const element=host.current,box=stage.current;
    const contactPage=scene==='contact'?element.closest('.contact-page'):null;
    const compose=()=>player.current?.dispatch('compose');
    contactPage?.addEventListener('posecraft:compose',compose);
    setReady(false);sent.current=null;
    setPoster(posterMarkup(scene));
    if(!posterMarkup(scene))void loadPoster(scene).then(markup=>{if(!canceled)setPoster(markup);});
    const fail=()=>{
      if(canceled)return;
      cancelReveal();concealLive(box);
      releaseKeyboard();unregister();player.current?.dispose();player.current=null;setReady(false);
    };
    async function load(){
      if(started)return;started=true;
      try{
        const loaded=await prewarmCharacter(scene);
        if(canceled||!loaded)return;
        const {runtime:{mountIllustration},document}=loaded;
        const mount=()=>{
          if(canceled)return;
          try{
            const options={...sceneProviders(scene,loaded),stepRate:STEP_RATE,label:`Wwwzard ${scene} illustration`,reducedMotion:'system',hostMotion:false,onEvent:handleThemeEvent,onError:fail};
            const controller=controllers.get(scene);controllers.delete(scene);
            try{player.current=mountIllustration(element,document,controller?{...options,controller}:options);}
            catch(error){if(!controller)throw error;controller.dispose?.();player.current=mountIllustration(element,document,options);}
            buildController(scene,loaded); // ready for the next visit
            element.querySelector('svg')?.setAttribute('preserveAspectRatio','xMidYMid meet');
            if(scene==='contact'&&intent.current){player.current.dispatch(intent.current);sent.current=intent.current;}
            unregister=registerIllustration(element,player.current,document);
            if(scene==='contact')releaseKeyboard=bindContactKeyboard(element.closest('.contact-page')?.querySelector('form'),player.current);
            // Same task as the mount: the rig's DOM equals the poster until its first frame.
            cancelReveal=revealWhenSettled(box,()=>setReady(true));
          }catch{fail();}
        };
        // Mount now, so the arriving Wwwzard takes his travel pose while the page waits to slide in.
        // Only a cold rig (no prebuilt controller yet) waits for the slide to end: compiling
        // it mid-slide would drop frames, so the poster glides in instead.
        if(isRouteTransitionActive()&&!controllers.has(scene))cancelDeferred=onRouteTransitionFinish(mount);
        else mount();
      }catch{fail();}
    }
    void load();
    return()=>{canceled=true;cancelReveal();concealLive(box);cancelDeferred();contactPage?.removeEventListener('posecraft:compose',compose);releaseKeyboard();unregister();player.current=null;};
  },[scene]);
  useEffect(()=>{
    if(scene!=='contact'||!player.current||!activity||sent.current===activity)return;
    player.current.dispatch(activity);sent.current=activity;
  },[activity,scene,ready]);
  return <div ref={stage} className="portfolio-character" data-scene={scene} data-activity={activity}
    onPointerEnter={()=>{const now=performance.now();if(scene!=='contact'&&now-lastVisitor.current>5000){lastVisitor.current=now;player.current?.dispatch('visitor');}}}>
    {!ready&&<ScenePoster markup={poster}/>}
    <div ref={host} className="portfolio-character-runtime" role="group" tabIndex={ready?0:-1} aria-label={scene==="stories"?"Wwwzard reading. Click the book or press Enter to turn a page.":scene==="projects"?"Wwwzard drawing. Click his model or press Enter to inspect it.":"Wwwzard at his desk. Press Enter to wake him."} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();player.current?.dispatch(scene==="stories"?"turn-page":scene==="projects"?"inspect-project":"wake");}}}/>
  </div>;
}
