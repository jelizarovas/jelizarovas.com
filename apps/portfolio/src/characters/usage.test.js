import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { characterUsage, contactActivity, contactCompletion } from './usage.js';

test('every portfolio scene has a first-frame poster', () => {
  for (const scene of Object.keys(characterUsage)) {
    const poster = new URL(`./posters/wwwzard-${scene}.poster.svg`, import.meta.url);
    assert.ok(fs.existsSync(poster), poster.pathname);
  }
});
test('contact results take priority over typing and focus has no typing state', () => {
  assert.equal(contactActivity('idle', false), 'ready');
  assert.equal(contactActivity('idle', true), 'typing');
  for (const state of ['sending', 'sent', 'error']) assert.equal(contactActivity(state, true), state);
});

test('near-complete intent uses required-field presence without exposing content', () => {
  const form = {name:'A',contactInfo:'B',subject:'C',message:'',company:'Optional'};
  assert.equal(contactCompletion(form),3);
  assert.equal(contactActivity('idle',false,3),'almost-done');
  assert.equal(contactActivity('idle',true,3),'typing');
  assert.equal(contactActivity('sending',true,4),'sending');
  assert.equal(contactActivity('error',false,4),'error');
  assert.equal(contactCompletion({...form,subject:'   '}),2);
});