import React, { useEffect, useRef, useState } from 'react';

export default function Timeline({controller,frame,selectedJoint,onSelectJoint,refresh,setRunning}) {
  const [draft,setDraft]=useState(frame.pose[selectedJoint+'.rotation']);
  const [error,setError]=useState('');
  const picker=useRef(null);
  const take=controller.take;
  const joint=controller.joints.find(j=>j.id===selectedJoint);
  useEffect(()=>setDraft(controller.frame.pose[selectedJoint+'.rotation']),[controller,selectedJoint]);
  const scrub=time=>{
    setRunning(false);controller.seek(time);setDraft(controller.frame.pose[selectedJoint+'.rotation']);refresh();
  };
  const save=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(controller.exportTake(),null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='wwwzard-take.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const load=async event=>{
    const file=event.target.files[0];event.target.value='';if(!file)return;
    try{
      if(file.size>100000)throw new Error('Take files must be smaller than 100 KB.');
      const data=JSON.parse(await file.text());controller.importTake(data);setRunning(false);setError('');refresh();
    }catch(reason){setError(reason.message);}
  };
  return <section className="rig-timeline" aria-label="Joint animation timeline">
    <div className="rig-timeline-title"><h2>Your take</h2><span>{take.time.toFixed(2)} / {take.duration.toFixed(2)} seconds</span></div>
    <p>Pose a joint, add a key, then move the playhead and add another. Your keyed joints mix over the state machine and IK.</p>
    <input className="rig-playhead" type="range" aria-label="Timeline playhead" min="0" max={take.duration} step=".05" value={take.time} onChange={e=>scrub(Number(e.target.value))} />
    <div className="rig-timeline-editor">
      <label>Joint<select aria-label="Timeline joint" value={selectedJoint} onChange={e=>onSelectJoint(e.target.value)}>{controller.joints.map(j=><option key={j.id}>{j.id}</option>)}</select></label>
      <label>Pose <output>{draft.toFixed(0)}°</output><input type="range" aria-label="Keyframe joint angle" min={joint.min} max={joint.max} step="1" value={draft} onChange={e=>{const value=Number(e.target.value);setRunning(false);setDraft(value);controller.previewJoint(selectedJoint,value);refresh();}} /></label>
      <button onClick={()=>{controller.setKeyframe(selectedJoint,take.time,draft);refresh();}}>Add key</button>
      <button onClick={()=>{controller.removeKeyframe(selectedJoint,take.time);refresh();}}>Delete key</button>
    </div>
    <div className="rig-timeline-tracks">{Object.entries(take.tracks).length===0?<p>No keys yet. Try the head at 0 and 2 seconds.</p>:Object.entries(take.tracks).map(([key,track])=><div key={key}><button onClick={()=>onSelectJoint(key.replace('.rotation',''))}>{key.replace('.rotation','')}</button><div>{track.map(([time,angle])=><button key={time} className="rig-key" style={{left:(time/take.duration*100)+'%'}} title={time+'s · '+angle+'°'} aria-label={key+' key at '+time+' seconds'} onClick={()=>{onSelectJoint(key.replace('.rotation',''));scrub(time);}}>◆</button>)}</div></div>)}</div>
    <div className="rig-timeline-actions">
      <button onClick={()=>{controller.preview=null;take.enabled=true;take.playing=!take.playing;if(take.playing)setRunning(true);refresh();}}>{take.playing?'Stop take':'Play take'}</button>
      <label><input type="checkbox" checked={take.enabled} onChange={e=>{take.enabled=e.target.checked;controller.preview=null;refresh();}} />Apply take</label>
      <label>Mix<input type="range" aria-label="Take mix" min="0" max="1" step=".01" value={take.weight} onChange={e=>{take.weight=Number(e.target.value);refresh();}} /></label>
      <button onClick={save}>Save take</button><button onClick={()=>picker.current.click()}>Load take</button>
      <input ref={picker} type="file" accept=".json,application/json" aria-label="Load animation take" onChange={load} hidden />
    </div>
    {error&&<p role="alert">{error}</p>}
  </section>;
}
