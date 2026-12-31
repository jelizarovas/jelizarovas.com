import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import {
  DOCK_BAR, InputControl, MenuList, MenuRadioGroup, MenuRadioItem, Pressable,
  TextareaControl, nextScrollHide, stepNav, tabKey
} from '../../apps/portfolio/vendor/jel-ui.js';

// Exercise the distributed module with the portfolio's React, without a JEL checkout.
test('JEL keeps native form constraints and only explicit submit buttons submit', () => {
  assert.match(render(h(Pressable, null, 'Copy')), /<button type="button"/);
  const submit = render(h(Pressable, { type: 'submit', disabled: true }, 'Sending'));
  assert.match(submit, /type="submit"/);
  assert.match(submit, / disabled=""/);
  assert.match(render(h(InputControl, { type: 'email', required: true })), /<input [^>]*required=""/);
  assert.match(render(h(TextareaControl, { maxLength: 3000 })), /<textarea [^>]*maxlength="3000"/i);
});

test('the native category popover exposes a single checked option', () => {
  const menu = render(h(MenuList, { popover: 'auto' },
    h(MenuRadioGroup, { value: 'featured' },
      h(MenuRadioItem, { value: 'featured' }, 'Featured'),
      h(MenuRadioItem, { value: 'all' }, 'All'))));
  assert.match(menu, /popover="auto"/);
  assert.match(menu, /role="menu"/);
  assert.equal(menu.match(/role="menuitemradio"/g).length, 2);
  assert.equal(menu.match(/aria-checked="true"/g).length, 1);
  assert.match(menu, /aria-checked="true"[^>]*>Featured</);
});

test('the dock hides after 3rem down and returns after 1rem up or near the end', () => {
  const rem = 16;
  const scroll = (state, y, maxScroll = 1000) => nextScrollHide(state, {
    y, maxScroll, down: DOCK_BAR.hideDownRem * rem, up: DOCK_BAR.showUpRem * rem,
    bottom: DOCK_BAR.showBottomRem * rem, minScroll: DOCK_BAR.minScrollRem * rem
  });
  const start = scroll({}, 0);
  assert.equal(scroll(start, 47).hidden, false);
  const hidden = scroll(start, 48);
  assert.equal(hidden.hidden, true);
  assert.equal(scroll(hidden, 33).hidden, true);
  assert.equal(scroll(hidden, 32).hidden, false);
  assert.equal(scroll(hidden, 976).hidden, false);
  assert.equal(scroll(start, 65, 140).hidden, false);
});

test('embedded tabs wrap, jump to either end and leave browser shortcuts alone', () => {
  const move = (key, current) => stepNav(tabKey({ key }).move, current, 3);
  assert.equal(move('ArrowLeft', 0), 2);
  assert.equal(move('ArrowRight', 2), 0);
  assert.equal(move('Home', 1), 0);
  assert.equal(move('End', 1), 2);
  assert.equal(tabKey({ key: 'ArrowLeft', altKey: true }), null);
});
