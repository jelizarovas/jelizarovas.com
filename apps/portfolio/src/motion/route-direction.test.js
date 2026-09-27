import test from 'node:test';
import assert from 'node:assert/strict';
import {routeDirection} from './route-direction.js';
test('menu order sets physical travel direction, including nested pages',()=>{
  assert.equal(routeDirection('/','/projects'),-1);
  assert.equal(routeDirection('/contact','/stories'),1);
  assert.equal(routeDirection('/projects/car','/stories/story'),-1);
  assert.equal(routeDirection('/stories','/stories/story'),-1);
  assert.equal(routeDirection('/stories/story','/stories'),1);
  assert.equal(routeDirection('/stories','/stories'),0);
  assert.equal(routeDirection(undefined,'/'),0);
});