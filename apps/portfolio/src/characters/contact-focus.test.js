import test from 'node:test';
import assert from 'node:assert/strict';
import {contactFocusTarget} from './contact-focus.js';
test('focus targets field geometry without pointer coordinates or text',()=>{
 const head={left:200,top:400,width:40,height:35};
 const name={left:600,top:120,width:400,height:48};
 const message={...name,top:470,height:350};
 const a=contactFocusTarget(name,head),b=contactFocusTarget(message,head);
 assert(a.y<-.4);assert(b.y>0);assert.equal(a.x,b.x);
 assert.deepEqual(contactFocusTarget({...message,height:650},head),b,'textarea gaze stays on its first line');
 const narrow=contactFocusTarget({...name,left:0,top:700},head);assert(narrow.x<0);assert(narrow.y>0);
 for(const target of [a,b,narrow])for(const value of Object.values(target))assert(value>=-1&&value<=1);
});
