import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ALLOWED_HOSTS = new Set(['https://jelizarovas.com', 'https://next.jelizarovas.com']);

export async function verifyLiveRelease({
  distDir = path.join(root, 'apps/portfolio/dist'),
  targetUrl = process.env.PORTFOLIO_TARGET_URL || 'https://jelizarovas.com',
  attempts = 8,
  delayMs = 5000,
  fetchImpl = fetch,
} = {}) {
  const base = String(targetUrl || '').replace(/\/+$/, '');
  if (!ALLOWED_HOSTS.has(base)) {
    throw new Error(`Unsupported target URL for release verification: ${base}`);
  }
  const expected = JSON.parse(await fs.readFile(path.join(distDir, 'deployment.json'), 'utf8'));
  const markerPath = expected.requestId
    ? `/deployment/${encodeURIComponent(expected.requestId)}.json`
    : '/deployment.json';

  let lastError = 'Live marker did not match expected build.';
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const url = `${base}${markerPath}?v=${encodeURIComponent(expected.runId || String(attempt))}-${attempt}`;
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok) {
        const live = await response.json();
        const matches = live.snapshotSha256 === expected.snapshotSha256
          && live.sourceCommit === expected.sourceCommit
          && live.requestId === expected.requestId
          && String(live.runId || '') === String(expected.runId || '')
          && Number(live.runAttempt || 1) === Number(expected.runAttempt || 1);
        if (matches) return live;
        lastError = `Live marker mismatch at ${base}${markerPath}.`;
      } else {
        lastError = `HTTP ${response.status} from ${base}${markerPath}.`;
      }
    } catch (error) {
      lastError = error.message;
    }
    if (attempt < attempts && delayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  throw new Error(lastError);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] !== 'verify') {
    throw new Error('Usage: node core/deploy/release.js verify');
  }
  const live = await verifyLiveRelease();
  console.log(JSON.stringify({ verified: true, requestId: live.requestId, snapshotSha256: live.snapshotSha256 }, null, 2));
}
