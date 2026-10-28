import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { isBuildSource, packageSource } from './package-source.js';
import { writeRelease, verifyRelease } from './release.js';

async function temporary(t, prefix) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

async function write(root, file, content = '{}') {
  await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await fs.writeFile(path.join(root, file), content);
}

test('source archive contains only committed runtime inputs, not private records, credentials or stale builds', async t => {
  const root = await temporary(t, 'portfolio-source-test-');
  const git = args => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  git(['init', '--quiet', '--initial-branch=main']);
  git(['config', 'user.name', 'Build verification']);
  git(['config', 'user.email', 'build@example.invalid']);
  const allowed = ['package.json', 'package-lock.json', '.firebaserc', 'cloudbuild.portfolio.json', 'apps/portfolio/package.json', 'apps/resume/package.json', 'apps/portfolio/src/App.jsx', 'apps/portfolio/vendor/posecraft-runtime.tgz', 'apps/resume/src/pages/ResumePage.jsx', 'core/firebase/client.js'];
  const excluded = ['.env.local', 'brain/data/achievements.json', 'applications/private/materials/resume.pdf', 'functions/index.js', 'apps/resume/functions/index.js', 'apps/resume/src/api/person.json', 'apps/resume/src/components/Header.jsx', 'apps/resume/public/pdf/resume.pdf', 'apps/resume/dist/index.html', 'apps/portfolio/.env.production', 'apps/portfolio/dist/index.html', 'apps/portfolio/node_modules/secret.js'];
  for (const file of [...allowed, ...excluded]) await write(root, file);
  await write(root, 'firebase.json', JSON.stringify({ functions: { source: 'functions' }, hosting: [{ target: 'jelizarovascom', public: 'dist/firebase-public' }, { target: 'jelizarovascom-career', public: 'hosting/career-retired' }] }));
  git(['add', '.']);
  git(['commit', '--quiet', '-m', 'Build fixture']);
  await write(root, 'apps/portfolio/src/UncommittedSecret.js', 'untracked');
  const output = path.join(root, 'candidate.tar.gz');
  const result = await packageSource({ root, output });
  const unpacked = path.join(root, 'unpacked');
  await fs.mkdir(unpacked);
  execFileSync('tar', ['-xf', output, '-C', unpacked]);
  for (const file of allowed) assert.equal(await fs.readFile(path.join(unpacked, file), 'utf8'), '{}', file);
  for (const file of [...excluded, '.git/config', 'apps/portfolio/src/UncommittedSecret.js']) await assert.rejects(fs.access(path.join(unpacked, file)), { code: 'ENOENT' }, file);
  assert.equal(result.sourceCommit, git(['rev-parse', 'HEAD']));
  assert.equal(result.sha256, createHash('sha256').update(await fs.readFile(output)).digest('hex'));
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(unpacked, 'build-source.json'), 'utf8')), { schemaVersion: 1, sourceCommit: result.sourceCommit });
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(unpacked, 'firebase.portfolio.json'), 'utf8')), { hosting: [{ target: 'jelizarovascom', public: 'dist/firebase-public' }] });
  await assert.rejects(packageSource({ root, output }), { code: 'EEXIST' });
  await write(root, 'apps/portfolio/src/App.jsx', 'changed');
  await assert.rejects(packageSource({ root, output: path.join(root, 'dirty.tar.gz') }), /Commit or restore/);
});

test('source paths cannot escape the archive or import an environment file', () => {
  for (const file of ['../package.json', '/package.json', 'apps/portfolio/src/../../private', 'apps\\portfolio\\src\\file.js', 'apps/portfolio/src/.env', 'apps/portfolio/src/.env.local', 'apps/portfolio/src/.ENV.PRODUCTION', 'apps/portfolio/src/.npmrc']) assert.equal(isBuildSource(file), false, file);
});

test('release marker binds the source and exact built content; live verification rejects the prior release', async t => {
  const root = await temporary(t, 'portfolio-release-test-');
  const sourceCommit = 'a'.repeat(40), buildId = '12345678-1234-1234-1234-123456789012', requestId = 'deployment_fixture_1';
  const snapshot = '{"profile":{"displayName":"Public fixture"}}\n';
  await write(root, 'build-source.json', JSON.stringify({ schemaVersion: 1, sourceCommit }));
  await write(root, 'apps/portfolio/src/api/portfolio.json', snapshot);
  await write(root, 'dist/firebase-public/index.html', '<html>Portfolio</html>');
  await write(root, 'dist/firebase-public/resume/index.html', '<html>Private gate</html>');
  const options = { root, sourceCommit, buildId, requestId, now: new Date('2026-10-28T12:00:00Z') };
  await assert.rejects(writeRelease({ ...options, sourceCommit: 'b'.repeat(40) }), /does not match/);
  const release = await writeRelease(options);
  assert.equal(release.snapshotSha256, createHash('sha256').update(snapshot).digest('hex'));
  assert.equal(release.builtAt, '2026-10-28T12:00:00.000Z');
  let calls = 0;
  const fetchImpl = async (url, options) => {
    assert.equal(url.origin, 'https://jelizarovas.com');
    assert.equal(url.searchParams.get('build'), buildId);
    assert.equal(options.redirect, 'error');
    return new Response(JSON.stringify(++calls === 1 ? { ...release, buildId: 'previous-build' } : release));
  };
  assert.deepEqual(await verifyRelease({ root, fetchImpl, wait: async () => {} }), release);
  assert.equal(calls, 2);
  await assert.rejects(verifyRelease({ root, fetchImpl: async () => new Response('<html>Fallback</html>'), attempts: 1 }), /did not serve/);
});
