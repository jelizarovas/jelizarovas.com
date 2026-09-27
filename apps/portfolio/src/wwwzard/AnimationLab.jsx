import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { HiOutlineArrowLeft, HiOutlinePause, HiOutlinePlay, HiOutlineRefresh, HiOutlineAdjustments, HiOutlineCursorClick } from 'react-icons/hi';
import { AnimationController } from './engine';
import { wwwzardDefinition } from './definition';
import RigSvg from './RigSvg';
import Timeline from './Timeline';
import {keyTarget, heldHandTargets} from './keyboard';
import {LuSmile, LuLaugh, LuAnnoyed, LuMoon, LuScanFace} from 'react-icons/lu';
import './lab.css';

function Range({ label, value, onChange, min = 0, max = 1, step = .01, suffix = '' }) {
  return <label className="rig-range"><span>{label}<output>{Number(value).toFixed(step >= 1 ? 0 : 2)}{suffix}</output></span><input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} /></label>;
}

export default function AnimationLab() {
  const [controller] = useState(() => new AnimationController(wwwzardDefinition));
  const [frame, setFrame] = useState(controller.frame);
  const [running, setRunning] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [showBones, setShowBones] = useState(false);
  const [showLimits, setShowLimits] = useState(true);
  const [handsInFront, setHandsInFront] = useState(false);
  const [selectedJoint, setSelectedJoint] = useState('rightUpper');
  const [log, setLog] = useState([]);
  const [message, setMessage] = useState('');
  const pressedKeys = useRef(new Set());
  const [accessories,setAccessories]=useState({book:true,flask:true,glasses:true,phone:true,laptop:true});
  const releasePoint = useRef(null);
  const nextGlance = useRef(12);
  const refresh = useCallback(() => setFrame(controller.step(0)), [controller]);

  useEffect(() => {
    const release = () => {
      pressedKeys.current.clear();
      if (!controller.inputs.keyboardDriven) return;
      controller.setInput('keyboardDriven',false);controller.setInput('typing',false);
      controller.setLayerWeight('Keyboard',0);refresh();
    };
    window.addEventListener('blur',release);
    return () => window.removeEventListener('blur',release);
  },[controller,refresh]);

  useEffect(() => controller.subscribe(event => {
    if (event.type === 'marker' && event.name === 'envelope:release') {
      const hand = controller.frame.world.rightHand;
      releasePoint.current = { x: hand.x, y: hand.y };
    }
    if (event.type === 'transition' && event.to === 'sending') releasePoint.current = null;
    if (event.type !== 'input') setLog(current => [event, ...current].slice(0, 30));
  }), [controller]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => { if (media.matches) setRunning(false); };
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    if (!running) return undefined;
    let request, previous;
    const tick = timestamp => {
      if (!document.hidden) {
        const dt = previous === undefined ? 0 : Math.min((timestamp - previous) / 1000, .05);
        setFrame(controller.step(dt));
        if (controller.time >= nextGlance.current) {
          controller.send('LOOK_AWAY');
          nextGlance.current = controller.time + 17;
        }
        previous = timestamp;
      } else previous = undefined;
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [running, controller]);

  const input = (key, value) => { controller.setInput(key, value); refresh(); };
  const trigger = event => {
    pressedKeys.current.clear();
    controller.setInput('keyboardDriven',false);
    controller.setLayerWeight('Keyboard',0);
    if (['REST', 'WORK', 'READ', 'SEND','STAND','WALK','RUN','POUR','CLEAN','PHONE'].includes(event)) {
      controller.setInput('manualIK', false);
      controller.setInput('typing', event === 'WORK');
      controller.take.enabled=false;controller.take.playing=false;controller.preview=null;
    }
    const prop={READ:'book',POUR:'flask',CLEAN:'glasses',PHONE:'phone',WORK:'laptop'}[event];
    if(prop)setAccessories(current=>({...current,[prop]:true}));
    controller.send(event); refresh();
  };
  const reset = () => {
    Object.entries(wwwzardDefinition.inputs).forEach(([key, spec]) => controller.setInput(key, spec.default));
    wwwzardDefinition.joints.forEach(joint => controller.setJointLimit(joint.id, joint.min, joint.max));
    controller.layers.forEach(layer => controller.setLayerWeight(layer.name, layer.name==='Keyboard'?0:1));
    controller.setInterpolation('smooth'); setHandsInFront(false); trigger('REST');
  };
  const joint = controller.joints.find(item => item.id === selectedJoint);
  const syncKeys = () => {
    const hands=heldHandTargets(pressedKeys.current);
    for (const side of ['left','right']) {
      const prefix=side==='left'?'keyLeft':'keyRight';
      controller.setInput(prefix+'X',hands[side].x);
      controller.setInput(prefix+'Y',hands[side].y);
    }
    controller.setInput('typing',pressedKeys.current.size>0);
    refresh();
  };
  const releaseKeys = () => {
    pressedKeys.current.clear();
    controller.setInput('keyboardDriven',false);
    controller.setInput('typing',false);
    controller.setLayerWeight('Keyboard',0);
    refresh();
  };
  const keyDown = event => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !keyTarget(event.code) || event.repeat) return;
    if (!controller.inputs.keyboardDriven) {
      trigger('WORK');
      controller.setInput('keyboardDriven',true);
      controller.setInput('leftArmBehind',false);controller.setInput('rightArmBehind',false);
      controller.setLayerWeight('Keyboard',1);
    }
    pressedKeys.current.add(event.code);syncKeys();
  };
  const action = frame.layers.find(layer => layer.name === 'Action');
  return <main className="rig-lab">
    <header className="rig-lab-heading">
      <div><Link to="/contact"><HiOutlineArrowLeft />Contact</Link><h1>wwwzard <span>Motion lab</span></h1><p>A live 2D rig. Move near him, type a note, or inspect the joints.</p></div>
      <div className="rig-playback"><button onClick={() => setRunning(value => !value)}>{running ? <HiOutlinePause /> : <HiOutlinePlay />}{running ? 'Pause' : 'Play'}</button><button onClick={() => { setRunning(false); setFrame(controller.step(1 / 30)); }}>Step</button><button onClick={reset}><HiOutlineRefresh />Reset rig</button></div>
    </header>
    <div className="rig-lab-grid">
      <section className="rig-preview" aria-label="Character preview">
        <div className="rig-stage-status"><span><i className={running ? 'is-running' : ''} />{running ? 'Live SVG' : 'Paused'}</span><span>{action.state}{action.mixing ? ' · blending' : ''}</span></div>
        <RigSvg frame={frame} controller={controller} showBones={showBones} showLimits={showLimits} handsInFront={handsInFront} releasePoint={releasePoint.current} selectedJoint={selectedJoint} onSelectJoint={setSelectedJoint} onChange={refresh} accessories={accessories} onPropAction={trigger} />
        <div className="rig-action-bar" aria-label="Animation triggers">{[['REST','Idle'],['STAND','Stand'],['WALK','Walk'],['RUN','Run'],['WORK','Type'],['READ','Read'],['POUR','Pour flask'],['CLEAN','Clean glasses'],['PHONE','Use phone'],['SEND','Send envelope'],['BLINK','Blink'],['LOOK_AWAY','Look away']].map(([event,label]) => <button key={event} aria-pressed={action.state === ({REST:'idle',STAND:'standing',WALK:'walking',RUN:'running',WORK:'working',READ:'reading',POUR:'pouring',CLEAN:'cleaning',PHONE:'phone',SEND:'sending'})[event]} onClick={() => trigger(event)}>{label}</button>)}</div>
        <Timeline controller={controller} frame={frame} selectedJoint={selectedJoint} onSelectJoint={setSelectedJoint} refresh={refresh} setRunning={setRunning} />
        <label className="rig-demo-message"><span><HiOutlineCursorClick />Try the interaction</span><input placeholder="Type here and watch his hands..." value={message} onKeyDown={keyDown} onKeyUp={event=>{pressedKeys.current.delete(event.code);if(controller.inputs.keyboardDriven)syncKeys();}} onChange={event=>setMessage(event.target.value)} onBlur={releaseKeys} /><small>Press keys to move his hands. Hold a key to hold the press. Physical QWERTY layout; nothing is submitted.</small></label>
      </section>
      <aside className="rig-inspector" aria-label="Animation inspector">
        <h2><HiOutlineAdjustments />Rig controls</h2>
        <details open><summary>Character &amp; scene</summary>
          <div className="rig-emotions" role="group" aria-label="Emotion">
            {[['calm',LuSmile],['happy',LuLaugh],['curious',LuScanFace],['pouting',LuAnnoyed],['tired',LuMoon]].map(([name,Icon])=><button type="button" key={name} aria-label={name+' emotion'} title={name} aria-pressed={controller.inputs.emotion===name} onClick={()=>input('emotion',name)}><Icon aria-hidden="true" /><span>{name}</span></button>)}
          </div>
          <label className="rig-check"><input type="checkbox" checked={controller.inputs.clothEnabled} onChange={e=>input('clothEnabled',e.target.checked)} />Simulate robe hem</label>
          <p className="rig-hint">Spring motion with approximate leg contacts. Walk and run are stationary gait previews.</p>
          <div className="rig-inventory">{Object.entries(accessories).map(([name,enabled])=><label className="rig-check" key={name}><input type="checkbox" checked={enabled} onChange={e=>setAccessories(current=>({...current,[name]:e.target.checked}))} />{name}</label>)}</div>
          <Range label="Walk → run blend" value={controller.inputs.stride} onChange={value=>input('stride',value)} />
          <Range label="Gait speed" value={controller.inputs.gaitSpeed} min={.25} max={3} step={.05} onChange={value=>input('gaitSpeed',value)} />
          <Range label="Transition duration" value={controller.transitionDuration} min={0} max={2} step={.05} suffix="s" onChange={value=>{controller.setTransitionDuration(value);refresh();}} />
        </details>
        <details open><summary>Skeleton &amp; constraints</summary>
          <div className="rig-options"><label><input type="checkbox" checked={showBones} onChange={event => setShowBones(event.target.checked)} />Show skeleton &amp; IK handles</label><label><input type="checkbox" checked={showLimits} onChange={event => setShowLimits(event.target.checked)} />Show allowed joint arcs</label></div>
          <label className="rig-select">Joint<select value={selectedJoint} onChange={event => setSelectedJoint(event.target.value)}>{controller.joints.map(item => <option key={item.id}>{item.id}</option>)}</select></label>
          <Range label="Minimum angle" value={joint.min} min={-180} max={joint.max} step={1} suffix="°" onChange={value => { controller.setJointLimit(joint.id, value, joint.max); refresh(); }} />
          <Range label="Maximum angle" value={joint.max} min={joint.min} max={180} step={1} suffix="°" onChange={value => { controller.setJointLimit(joint.id, joint.min, value); refresh(); }} />
          <p className="rig-measure">Current angle <output data-testid="joint-angle">{frame.pose[joint.id + '.rotation'].toFixed(1)}°</output></p>
        </details>
        <details open><summary>Inverse kinematics</summary>
          <label className="rig-check"><input type="checkbox" checked={controller.inputs.manualIK} onChange={event => { input('manualIK', event.target.checked); if (event.target.checked) setShowBones(true); }} />Pin hands to manual targets</label>
          <Range label="IK influence" value={controller.inputs.ikWeight} onChange={value => input('ikWeight', value)} />
          <p className="rig-hint">Drag the pink targets, or focus one and use arrow keys. Limits stay enforced even when a target is out of reach.</p>
          {Object.entries(frame.targets).map(([key, target]) => <p className="rig-measure" key={key}>{key} hand error<output>{target.error.toFixed(1)} px</output></p>)}
        </details>
        <details open><summary>Mixing &amp; layers</summary>
          <Range label="Thinking → typing blend" value={controller.inputs.activity} onChange={value => input('activity', value)} />
          <Range label="Playback tempo" value={controller.inputs.tempo} min={.25} max={2} step={.05} suffix="×" onChange={value => input('tempo', value)} />
          <label className="rig-select">Interpolation<select value={controller.interpolation} onChange={event => { controller.setInterpolation(event.target.value); refresh(); }}><option value="smooth">Smooth</option><option value="linear">Linear</option><option value="step">Stepped</option></select></label>
          {frame.layers.map(layer => <div className="rig-layer" key={layer.name}><span>{layer.name}<em>{layer.state}{layer.mixing ? ' · mixing' : ''}</em></span><Range label={layer.name + ' weight'} value={layer.weight} onChange={value => { controller.setLayerWeight(layer.name, value); refresh(); }} /></div>)}
        </details>
        <details><summary>Inputs &amp; draw order</summary>
          <label className="rig-check"><input type="checkbox" checked={controller.inputs.followPointer} onChange={event => input('followPointer', event.target.checked)} />Follow pointer with eyes and head</label>
          <label className="rig-check"><input type="checkbox" checked={handsInFront} onChange={event => setHandsInFront(event.target.checked)} />Draw forearms &amp; hands over laptop</label>
            <p className="rig-hint">Artwork slots are sorted independently of the bone hierarchy.</p>
            {['left','right'].map(side => <label className="rig-select" key={side}>{side} arm, hand &amp; prop<select aria-label={side + ' arm depth'} value={controller.inputs[side+'ArmBehind'] ? 'back' : 'front'} onChange={event=>input(side+'ArmBehind',event.target.value==='back')}><option value="front">In front of body</option><option value="back">Behind body</option></select></label>)}
            <p className="rig-hint">Each arm has its own depth layer. Change depth while moving an IK target around the body edge. Play or step to advance the transition.</p>
        </details>
        <details open><summary>Event listeners <span>{log.length}</span></summary>
          <div className="rig-event-log" aria-label="Animation event history">{log.length === 0 ? <p>Trigger an action to see transitions and clip events.</p> : log.map((event, index) => <div key={index}><time>{event.time.toFixed(2)}s</time><span>{event.name || (event.from ? event.from + ' → ' + event.to : event.state || event.joint)}<small>{event.type}{event.layer ? ' · ' + event.layer : ''}</small></span></div>)}</div>
        </details>
      </aside>
    </div>
  </main>;
}
