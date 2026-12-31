import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createIllustrationController} from '@posecraft/runtime';
import {applyMotionLayers} from '@posecraft/runtime/features';

test('the shipped laptop reaction keeps both wrists moving smoothly through reversals', () => {
  const scene = JSON.parse(readFileSync(new URL('./wwwzard.scene.json', import.meta.url)));
  const player = createIllustrationController(scene, {motionLayerSolver: applyMotionLayers, stepRate: 240});
  const wizard = frame => frame.actors.find(actor => actor.id === 'wwzard');
  // Reverse during automatic reopening, interrupt the reactions, then let
  // the final click run through breathing and recovery.
  const clicks = new Set([6, 219, 336, 434, 480, 720]);
  const seen = new Set();
  let previous = wizard(player.frame()).world;
  try {
    for (let i = 0; i < 28 * 60; i++) {
      if (clicks.has(i)) player.dispatch('laptop-click');
      const frame = player.step(1 / 60), {world} = wizard(frame);
      seen.add(frame.behavior.state);
      for (const hand of ['leftHand', 'rightHand']) {
        const step = Math.hypot(world[hand].x - previous[hand].x, world[hand].y - previous[hand].y);
        // A jump of half a palm width in one 60 Hz frame reads as a snap.
        assert.ok(step < 12, `${hand} moved ${step} scene units at frame ${i}`);
      }
      previous = world;
    }
    for (const state of ['visitorClosing', 'puzzled', 'openingLaptop', 'annoyed', 'breathing'])
      assert.ok(seen.has(state), 'expected to exercise ' + state);
    assert.equal(player.frame().behavior.state, 'working');
    assert.equal(player.frame().actors.find(actor => actor.id === 'screen').pose['hinge.bend'], 0);
  } finally { player.dispose(); }
});
