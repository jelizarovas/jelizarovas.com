import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { normalizeSite } from './portfolio-snapshot.js';
import { syncPortfolio } from './sync-portfolio.js';
import { callCareer } from './call.js';

const source = JSON.parse(await fs.readFile(new URL('./portfolio.fixture.json', import.meta.url)));
const site = () => ({ ...structuredClone(source), schemaVersion: 1 });

test('unpublished rows and standalone proof never leak into the public snapshot', () => {
  const input = site();
  input.proof = [{ title: 'Unlisted result' }];
  for (const row of [...input.projects, ...input.stories]) row.hidden = true;
  const empty = normalizeSite(input);
  assert.deepEqual(empty.projects, []);
  assert.deepEqual(empty.stories, []);
  assert.equal(empty.proof, undefined);
  for (const kind of ['stories', 'projects']) {
    input[kind][0].hidden = false;
    const result = normalizeSite(input);
    assert.deepEqual(result[kind].map(row => row.id), [input[kind][0].id]);
    input[kind][0].hidden = true;
  }
});

test('published content strips private metadata and active HTML', () => {
  const input = site();
  input.ownerId = 'private';
  input.profile.homeAddress = 'private';
  input.projects[0].sourceEvidence = ['private'];
  input.projects[0].repo = 'https://example.com/private';
  input.stories[0].contentHtml = '<h2>Keep</h2><script>alert(1)</script><a href="javascript:alert(1)">Link</a><p onclick="bad()">Text</p>';
  const result = normalizeSite(input);
  assert.equal(result.ownerId, undefined);
  assert.equal(result.profile.homeAddress, undefined);
  assert.equal(result.projects[0].sourceEvidence, undefined);
  assert.equal(result.projects[0].repo, null);
  assert.equal(result.stories[0].contentHtml, '<h2>Keep</h2><a>Link</a><p>Text</p>');
});

test('invalid versions, unsafe links and duplicate routes stop publication', () => {
  assert.throws(() => normalizeSite({ ...site(), schemaVersion: 2 }), /version 1/);
  const bad = site(); bad.projects[0].url = 'javascript:alert(1)';
  assert.throws(() => normalizeSite(bad), /HTTPS/);
  const duplicate = site(); duplicate.stories.push(duplicate.stories[0]);
  assert.throws(() => normalizeSite(duplicate), /unique/);
});

test('HTTP build import writes reviewed snapshot; revoked publication preserves last artifact and fails', async t => {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'portfolio-ukis-'));
  t.after(() => fs.rm(folder, { recursive: true, force: true }));
  let published = true;
  const calls = [];
  const server = http.createServer(async (request, response) => {
    let body = ''; for await (const chunk of request) body += chunk;
    calls.push({ path: request.url, body: JSON.parse(body) });
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify({ result: { handle: 'fixture', portfolio: published ? { site: site() } : null } }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const options = { handle: 'fixture', functionsBase: `http://127.0.0.1:${server.address().port}`, output: path.join(folder, 'portfolio.json'), mediaDir: path.join(folder, 'media') };
  await syncPortfolio(options);
  const saved = await fs.readFile(options.output, 'utf8');
  assert.equal(JSON.parse(saved).stories.length, source.stories.length);
  assert.equal(JSON.parse(saved).profile.phone, '');
  assert.equal(JSON.parse(await fs.readFile(path.join(folder, 'contact.local.json'), 'utf8')).phone, source.profile?.phone || '');
  assert.deepEqual(calls[0], { path: '/careerPublicHandle', body: { data: { handle: 'fixture' } } });
  published = false;
  await assert.rejects(syncPortfolio(options), /published version 1/);
  assert.equal(await fs.readFile(options.output, 'utf8'), saved);
});

test('callable errors never report successful delivery or echo server internals', async () => {
  await assert.rejects(callCareer('https://example.com', 'careerSubmitContact', {}, {
    fetchImpl: async () => new Response(JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'private internal detail' } }), { status: 429 }),
  }), /Too many attempts/);
  await assert.rejects(callCareer('http://example.com', 'careerSubmitContact', {}), /HTTPS/);
});
