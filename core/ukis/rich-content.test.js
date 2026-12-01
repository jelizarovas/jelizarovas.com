import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { bundleMedia, highlightCode, richHtml, youtubeId } from './rich-content.js';

const UKIS = 'https://firebasestorage.googleapis.com/v0/b/ukisapp.firebasestorage.app/o/career%2Fclip.webm?alt=media';

test('images, figures and tables survive; third-party images and active content do not', () => {
  const html = richHtml('<figure><img src="/images/a.webp" alt="A" onerror="x()"><figcaption>Cap</figcaption></figure>'
    + '<img src="https://evil.example/x.png"><table><tr><th scope="col">H</th></tr><tr><td colspan="2" style="background-color:#fee;color:red;position:fixed">1</td></tr></table>'
    + '<script>alert(1)</script><p style="text-align:center;color:red">Hi</p>');
  assert.match(html, /<img src="\/images\/a\.webp" alt="A" loading="lazy" decoding="async" \/>/);
  assert.doesNotMatch(html, /evil|onerror|script|position|color:red/);
  assert.match(html, /<td colspan="2" style="background-color:#fee">1<\/td>/);
  assert.match(html, /<p style="text-align:center">Hi<\/p>/);
});

test('LotPro wiki HTML renders: h1 becomes h2, plain divs unwrap, external links open safely', () => {
  const html = richHtml('<h1>Title</h1><div><span style="color:#000">Text</span></div><a href="https://x.dev" target="_self">L</a><a href="javascript:alert(1)">J</a>');
  assert.equal(html, '<h2>Title</h2>Text<a href="https://x.dev" target="_blank" rel="noopener noreferrer">L</a><a>J</a>');
});

test('YouTube embeds become click-to-load markers; other iframes are dropped', () => {
  assert.equal(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.match(richHtml('<div data-embed="youtube" data-url="https://youtu.be/dQw4w9WgXcQ?t=1m30s"></div>'), /data-start="90"/);
  assert.match(richHtml('<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ?t=75"></iframe>'), /data-start="75"/);
  assert.equal(youtubeId('https://evil.example/watch?v=dQw4w9WgXcQ'), '');
  assert.equal(richHtml('<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ?start=42" title="Demo"></iframe>'),
    '<pf-embed data-type="youtube" data-id="dQw4w9WgXcQ" data-title="Demo" data-start="42"></pf-embed>');
  assert.equal(richHtml('<div data-embed="youtube" data-url="https://youtu.be/dQw4w9WgXcQ" data-title="A&quot;B"></div>'),
    '<pf-embed data-type="youtube" data-id="dQw4w9WgXcQ" data-title="A&quot;B"></pf-embed>');
  assert.equal(richHtml('<iframe src="https://evil.example/frame">inner</iframe><p>After</p>'), '<p>After</p>');
  assert.equal(richHtml('<pf-embed data-type="youtube" data-id="x" onclick="y"></pf-embed><p>ok</p>'), '<p>ok</p>');
  assert.equal(richHtml('<pf-embed data-type="youtube" data-id="dQw4w9WgXcQ" onclick="y"></pf-embed>'), '<pf-embed data-type="youtube" data-id="dQw4w9WgXcQ"></pf-embed>');
});

test('videos: Ukis or site files only; autoplay clips are muted, inline and looping', () => {
  const clip = richHtml(`<video src="${UKIS}" autoplay></video>`);
  for (const attribute of ['autoplay', 'muted', 'playsinline', 'loop', 'preload="metadata"']) assert.ok(clip.includes(` ${attribute}`), attribute);
  assert.doesNotMatch(clip, /controls/);
  assert.equal(richHtml('<video src="/media/a.webm"></video>'), '<video src="/media/a.webm" preload="metadata" controls></video>');
  assert.equal(richHtml('<video src="https://evil.example/a.webm"></video>'), '');
  assert.equal(richHtml('<video><source src="https://evil.example/a.webm"></video>'), '');
  assert.match(richHtml('<video><source src="/media/a.webm" type="video/webm"></video>'), /<source src="\/media\/a\.webm"/);
});

test('code blocks are highlighted for both themes from their text, not their markup', async () => {
  const html = await highlightCode(richHtml('<pre><code class="language-js" onclick="x">const a = 1 &lt; 2;</code></pre><pre><code class="language-nope">plain</code></pre>'));
  assert.match(html, /<pre data-language="js" class="shiki/);
  assert.match(html, /--shiki-dark:/);
  assert.match(html, /&#x3C;|&lt;/);
  assert.match(html, /data-language="text"/);
  assert.doesNotMatch(html, /onclick/);
});

test('Ukis media is downloaded into the build and references are rewritten; bad media fails the build', async t => {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-media-'));
  t.after(() => fs.rm(folder, { recursive: true, force: true }));
  const fetched = [];
  const fetchImpl = async url => {
    fetched.push(url);
    return new Response(Buffer.from('webm-bytes'), { headers: { 'content-type': 'video/webm' } });
  };
  const snapshot = { stories: [{ contentHtml: richHtml(`<video src="${UKIS}"></video><video src="${UKIS}" autoplay></video>`) }], projects: [] };
  await bundleMedia(snapshot, { mediaDir: folder, fetchImpl });
  assert.deepEqual(fetched, [UKIS]);
  const [name] = await fs.readdir(folder);
  assert.match(name, /^[0-9a-f]{20}\.webm$/);
  assert.equal(snapshot.stories[0].contentHtml.match(/src="\/media\/[0-9a-f]{20}\.webm"/g).length, 2);
  const html = { stories: [{ contentHtml: richHtml(`<img src="${UKIS}">`) }], projects: [] };
  await assert.rejects(bundleMedia(html, { mediaDir: folder, fetchImpl: async () => new Response('<html>', { headers: { 'content-type': 'text/html' } }) }), /not allowed/);
});

test('Story Studio widgets: catalog types only, props rebuilt from known keys', () => {
  const props = JSON.stringify({ tabs: [{ label: 'One', body: 'Body <b>x</b>', evil: 'y' }], onload: 'z' });
  const html = richHtml(`<div data-embed="widget" data-widget="tabs" data-title="Walk" data-props='${props}'></div>`);
  const marker = html.match(/<pf-embed data-type="widget" data-widget="tabs" data-title="Walk" data-props="([^"]*)"><\/pf-embed>/);
  assert.ok(marker, html);
  assert.deepEqual(JSON.parse(marker[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')), { tabs: [{ label: 'One', body: 'Body <b>x</b>' }] });
  assert.equal(richHtml('<div data-embed="widget" data-widget="script" data-props="{}">inner</div><p>after</p>'), 'inner<p>after</p>');
  assert.equal(richHtml(`<div data-embed="widget" data-widget="tabs" data-props="not json"></div>`), '');
  const counter = richHtml(`<div data-embed="widget" data-widget="counter" data-props='{"min":5,"max":1,"initial":99,"step":-2}'></div>`);
  assert.match(counter, /&quot;initial&quot;:5/);
  assert.match(counter, /&quot;step&quot;:2/);
});

test('sandboxed sections: valid UTF-8 Base64 only, height clamped; hand-written markers are re-checked', () => {
  const code = Buffer.from('<button>Hi ✓</button><script>1</script>').toString('base64');
  assert.equal(richHtml(`<div data-embed="sandbox" data-title="Demo" data-height="5000" data-code="${code}"></div>`),
    `<pf-embed data-type="sandbox" data-title="Demo" data-height="900" data-code="${code}"></pf-embed>`);
  assert.equal(richHtml(`<pf-embed data-type="sandbox" data-code="${code}"></pf-embed>`), `<pf-embed data-type="sandbox" data-height="320" data-code="${code}"></pf-embed>`);
  assert.equal(richHtml('<div data-embed="sandbox" data-code="not base64!"></div><p>x</p>'), '<p>x</p>');
  assert.equal(richHtml(`<div data-embed="sandbox" data-code="${Buffer.from([0xff, 0xfe]).toString('base64')}"></div>`), '');
  assert.equal(richHtml(`<div data-embed="sandbox" data-code="${Buffer.alloc(33000, 65).toString('base64')}"></div>`), '');
  assert.equal(richHtml('<div data-placeholder="image" data-prompt="x"></div><p>y</p>'), '<p>y</p>');
});