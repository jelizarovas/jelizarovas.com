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

test('query, hash and trailing slash changes leave the current scene mounted', () => {
  assert.equal(routeDirection('/stories', '/stories?sort=oldest'), 0);
  assert.equal(routeDirection('/projects/example/', '/projects/example#details'), 0);
  assert.equal(routeDirection('/projects/', '/projects/example'), -1);
  assert.equal(routeDirection('/projects/example', '/projects/'), 1);
});

test('pages outside the dock travel forward and return home in reverse', () => {
  assert.equal(routeDirection('/', '/request-resume'), -1);
  assert.equal(routeDirection('/request-resume', '/'), 1);
  assert.equal(routeDirection('/lab/wwwzard', '/'), 1);
});
