import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeBase64Utf8, sandboxDocument, splitRichContent } from './rich-segments.js';

test('embed markers split the HTML; malformed markers render nothing', () => {
  const html = '<p>Intro</p><pf-embed data-type="youtube" data-id="dQw4w9WgXcQ" data-title="A&quot;B" data-start="42"></pf-embed><p>Outro</p>';
  assert.deepEqual(splitRichContent(html), [
    { type: 'html', html: '<p>Intro</p>' },
    { type: 'youtube', id: 'dQw4w9WgXcQ', title: 'A"B', start: '42', poster: '' },
    { type: 'html', html: '<p>Outro</p>' }
  ]);
  assert.deepEqual(splitRichContent('<pf-embed data-type="youtube" data-id="bad"></pf-embed>'), []);
  assert.deepEqual(splitRichContent('<pf-embed data-type="widget" data-widget="tabs" data-props="{&quot;tabs&quot;:[]}"></pf-embed>'),
    [{ type: 'widget', widget: 'tabs', title: '', props: { tabs: [] } }]);
  assert.deepEqual(splitRichContent('<pf-embed data-type="widget" data-widget="eval" data-props="{}"></pf-embed>'), []);
  assert.deepEqual(splitRichContent('<pf-embed data-type="sandbox" data-height="5000" data-code="PGI+"></pf-embed>'),
    [{ type: 'sandbox', code: 'PGI+', title: '', height: 900 }]);
});

test('sandbox documents decode UTF-8 and block the network', () => {
  assert.equal(decodeBase64Utf8(Buffer.from('Hi ✓').toString('base64')), 'Hi ✓');
  assert.equal(decodeBase64Utf8('%%%'), '');
  const doc = sandboxDocument('<p>x</p>', { title: '<T>', theme: 'dark' });
  assert.match(doc, /default-src 'none'/);
  assert.match(doc, /color-scheme:dark/);
  assert.doesNotMatch(doc, /<T>/);
});
