import {bindContactFocus} from './contact-focus';
// Physical QWERTY positions projected onto the compact isometric keyboard.
// Only bounded offsets leave this adapter; typed text is never recorded.
const rows=[['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal','Backspace'],['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','BracketLeft','BracketRight'],['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon','Quote','Enter'],['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma','Period','Slash']];
export function contactKeyTarget(code){
  if(code==='Space')return {side:'right',x:-.25,y:-.1};
  for(let row=0;row<rows.length;row++){
    const col=rows[row].indexOf(code);if(col<0)continue;
    const left=col<5,local=left?(col-2)/3:(col-8)/5;
    return {side:left?'left':'right',x:Math.max(-1,Math.min(1,local*.65+(3-row)*.12)),y:Math.max(-1,Math.min(1,-.24-(3-row)*.13-local*.16))};
  }return null;
}
export function bindContactKeyboard(form,player){
  if(!form)return()=>{};
  const releaseFocus=bindContactFocus(form,form.closest('.contact-page')?.querySelector('.portfolio-character-runtime'),player);
  const held=new Map(),keyReleases=new Map(),current={keyLeftX:0,keyLeftY:0,keyRightX:0,keyRightY:0,keySoloX:0,keySoloY:0};
  let target={...current},raf=0,releaseTimer=0,disposed=false,pulseSide=0,previous=0;
  const field=event=>event.target?.matches('input:not([tabindex="-1"]),textarea');
  function write(){
    const values={};for(const [key,value]of Object.entries(current)){values[key]=value;values[key.replace(/([XY])$/,'N$1')]=-value;}
    let last;for(const [key,value]of Object.entries(values)){if(player.controller.behaviors.variables?.[key]===value)continue;player.controller.setVariable(key,value);last=[key,value];}
    if(last&&player.controller.reducedMotion)player.setVariable(...last);
  }
  function frame(now){
    raf=0;if(disposed)return;const step=previous?Math.min(1,(now-previous)/55):.4;previous=now;let moving=false;
    for(const key in current){current[key]+=(target[key]-current[key])*step;if(Math.abs(target[key]-current[key])<.008)current[key]=target[key];else moving=true;}
    write();if(moving)raf=requestAnimationFrame(frame);else previous=0;
  }
  function update(){
    target={keyLeftX:0,keyLeftY:0,keyRightX:0,keyRightY:0,keySoloX:0,keySoloY:0};
    for(const value of held.values()){const prefix=value.side==='left'?'keyLeft':'keyRight';target[prefix+'X']=value.x;target[prefix+'Y']=value.y;target.keySoloX=value.side==='left'?.65+value.x*.35:value.x;target.keySoloY=value.y;}
    if(!raf)raf=requestAnimationFrame(frame);
  }
  function focus(event){if(field(event))player.dispatch('field-focus');}
  function blur(){release();}
  function release(){clearTimeout(releaseTimer);for(const timer of keyReleases.values())clearTimeout(timer);keyReleases.clear();held.clear();update();}
  function down(event){
    if(!field(event)||event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return;
    const value=contactKeyTarget(event.code);if(!value)return;
    if(keyReleases.has(event.code)){clearTimeout(keyReleases.get(event.code));keyReleases.delete(event.code);held.delete(event.code);}
    if(held.has(event.code))return;
    clearTimeout(releaseTimer);held.delete('virtual');held.set(event.code,{...value,since:performance.now()});player.dispatch('typing');update();
  }
  function up(event){const value=held.get(event.code);if(!value)return;clearTimeout(keyReleases.get(event.code));keyReleases.set(event.code,setTimeout(()=>{keyReleases.delete(event.code);held.delete(event.code);update();},Math.max(0,100-(performance.now()-value.since))));}
  function input(event){
    if(!field(event)||[...held.keys()].some(key=>key!=='virtual'))return;
    // Software keyboards, paste, speech input and IME have no reliable keyup.
    const value=event.inputType?.startsWith('delete')?contactKeyTarget('Backspace'):{side:(pulseSide++%2)?'right':'left',x:0,y:-.55};
    held.set('virtual',value);update();clearTimeout(releaseTimer);releaseTimer=setTimeout(()=>{held.delete('virtual');update();},140);
  }
  const hidden=()=>{if(document.hidden){release();cancelAnimationFrame(raf);raf=0;Object.keys(current).forEach(key=>current[key]=0);write();}};
  form.addEventListener('keydown',down);form.addEventListener('input',input);form.addEventListener('focusout',blur);form.addEventListener('submit',release);form.addEventListener('invalid',release,true);
  window.addEventListener('keyup',up);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',hidden);
  if(form.contains(document.activeElement)&&document.activeElement.matches('input,textarea'))player.dispatch('field-focus');
  return()=>{releaseFocus();disposed=true;for(const timer of keyReleases.values())clearTimeout(timer);cancelAnimationFrame(raf);clearTimeout(releaseTimer);form.removeEventListener('keydown',down);form.removeEventListener('input',input);form.removeEventListener('focusout',blur);form.removeEventListener('submit',release);form.removeEventListener('invalid',release,true);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',hidden);};
}
