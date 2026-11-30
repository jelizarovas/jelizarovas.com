import test from 'node:test';
import assert from 'node:assert/strict';
import { splitRichContent } from './rich-segments.js';

test('embed markers split the HTML; everything else stays HTML', () => {
  const html = '<p>Intro</p><pf-embed data-type="youtube" data-id="dQw4w9WgXcQ" data-title="A&quot;B" data-start="42"></pf-embed><p>Outro</p>';
  assert.deepEqual(splitRichContent(html), [
    { type: 'html', html: '<p>Intro</p>' },
    { type: 'youtube', id: 'dQw4w9WgXcQ', title: 'A"B', start: '42', poster: '' },
    { type: 'html', html: '<p>Outro</p>' }
  ]);
  assert.deepEqual(splitRichContent('<pf-embed data-type="youtube" data-id="bad"></pf-embed>'),
    [{ type: 'html', html: '<pf-embed data-type="youtube" data-id="bad"></pf-embed>' }]);
});
