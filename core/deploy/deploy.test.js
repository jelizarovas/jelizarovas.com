import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildPages } from './build-pages.js';
import { verifyLiveRelease } from './release.js';

const REQUEST_ID = '11111111-2222-4333-8444-555555555555';
const COMMIT = '0123456789abcdef0123456789abcdef01234567';

test('buildPages generates route shells, 404.html, and per-request marker', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pages-build-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));

  await fs.writeFile(
    path.join(dir, 'index.html'),
    '<!doctype html><html><head><title>Base</title><meta name="description" content="Base desc" /></head><body><div id="root"></div></body></html>'
  );
  const fixturePath = new URL('../ukis/portfolio.fixture.json', import.meta.url);

  const marker = await buildPages({
    distDir: dir,
    portfolioPath: fixturePath,
    sourceCommit: COMMIT,
    runId: '98765432101',
    runAttempt: '2',
    requestId: REQUEST_ID,
    builtAt: '2026-11-29T12:00:00Z',
  });

  assert.equal(marker.requestId, REQUEST_ID);
  assert.equal(marker.runId, '98765432101');
  assert.equal(marker.runAttempt, 2);
  assert.match(marker.snapshotSha256, /^[a-f0-9]{64}$/);

  const homeHtml = await fs.readFile(path.join(dir, 'index.html'), 'utf8');
  assert.match(homeHtml, /<title>Fixture Engineer<\/title>/);
  assert.match(homeHtml, /property="og:title" content="Fixture Engineer"/);
  assert.match(homeHtml, /property="og:image:alt" content="Fixture Engineer — Building reliable web software"/);

  const projectHtml = await fs.readFile(path.join(dir, 'projects/public-app.html'), 'utf8');
  assert.match(projectHtml, /<title>Public App \| Fixture Engineer<\/title>/);

  const storyHtml = await fs.readFile(path.join(dir, 'stories/shipping-static.html'), 'utf8');
  assert.ok(storyHtml.includes('rel="canonical" href="https://jelizarovas.com/stories/shipping-static"'));
  assert.ok(storyHtml.includes('property="og:type" content="article"'));
  assert.ok(storyHtml.includes('property="og:image"'));
  assert.ok(storyHtml.includes('Content-Security-Policy'));
  assert.ok(storyHtml.includes("base-uri 'none'"));
  const sitemap = await fs.readFile(path.join(dir, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('https://jelizarovas.com/projects/public-app'));
  assert.ok(sitemap.includes('https://jelizarovas.com/stories/shipping-static'));
  assert.doesNotMatch(sitemap, /\/lab\/|\/blog|\/404/);
  assert.match(await fs.readFile(path.join(dir, 'robots.txt'), 'utf8'), /sitemap\.xml/);
  assert.match(storyHtml, /<title>Shipping Static \| Fixture Engineer<\/title>/);

  for (const removed of ['resume.html', 'resume/index.html', 'request-resume.html']) {
    await assert.rejects(fs.access(path.join(dir, removed)), { code: 'ENOENT' });
  }
  assert.doesNotMatch(sitemap, /resume/);

  for (const required of ['404.html', 'blog.html', 'lab/wwwzard.html', 'deployment.json', `deployment/${REQUEST_ID}.json`]) {
    await fs.access(path.join(dir, required));
  }

  const live = await verifyLiveRelease({
    distDir: dir,
    targetUrl: 'https://next.jelizarovas.com',
    attempts: 2,
    delayMs: 0,
    fetchImpl: async url => {
      assert.match(url, new RegExp(`^https://next\\.jelizarovas\\.com/deployment/${REQUEST_ID}\\.json\\?v=`));
      return new Response(JSON.stringify(marker), { status: 200 });
    },
  });
  assert.equal(live.snapshotSha256, marker.snapshotSha256);
});
