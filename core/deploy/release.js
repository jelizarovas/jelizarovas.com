import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../../', import.meta.url));

export async function writeRelease({ root = repository, sourceCommit, buildId, requestId, now = new Date() }) {
  if (!/^[a-f0-9]{40}$/.test(sourceCommit || '')) throw new Error('A full source commit is required.');
  if (!/^[a-f0-9-]{16,64}$/.test(buildId || '')) throw new Error('A Cloud Build ID is required.');
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(requestId || '')) throw new Error('A deployment request ID is required.');
  const source = JSON.parse(await fs.readFile(path.join(root, 'build-source.json'), 'utf8'));
  if (source.schemaVersion !== 1 || source.sourceCommit !== sourceCommit) throw new Error('The source archive does not match this deployment.');
  const snapshot = await fs.readFile(path.join(root, 'apps/portfolio/src/api/portfolio.json'));
  const publicPath = path.join(root, 'dist/firebase-public');
  await fs.access(path.join(publicPath, 'index.html'));
  await fs.access(path.join(publicPath, 'resume/index.html'));
  const release = {
    schemaVersion: 1,
    sourceCommit,
    buildId,
    requestId,
    snapshotSha256: createHash('sha256').update(snapshot).digest('hex'),
    builtAt: now.toISOString(),
  };
  await fs.writeFile(path.join(publicPath, 'deployment.json'), `${JSON.stringify(release, null, 2)}\n`);
  return release;
}

export async function verifyRelease({ root = repository, fetchImpl = fetch, attempts = 20, delayMs = 3000, wait = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
  const expected = JSON.parse(await fs.readFile(path.join(root, 'dist/firebase-public/deployment.json'), 'utf8'));
  const url = new URL('https://jelizarovas.com/deployment.json');
  url.searchParams.set('build', expected.buildId);
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetchImpl(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (response.ok) {
        const actual = await response.json();
        if (Object.keys(expected).every(key => actual[key] === expected[key])) return actual;
      }
    } catch { /* Allow a bounded interval for Hosting propagation. */ }
    if (attempt < attempts - 1) await wait(delayMs);
  }
  throw new Error('Hosting did not serve the expected deployment marker. Check the release before retrying.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'write') {
    console.log(JSON.stringify(await writeRelease({ sourceCommit: process.env.PORTFOLIO_SOURCE_COMMIT, buildId: process.env.PORTFOLIO_BUILD_ID, requestId: process.env.PORTFOLIO_REQUEST_ID }), null, 2));
  } else if (process.argv[2] === 'verify') {
    console.log(JSON.stringify(await verifyRelease(), null, 2));
  } else throw new Error('Usage: node core/deploy/release.js write|verify');
}
