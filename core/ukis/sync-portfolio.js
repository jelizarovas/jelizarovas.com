import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { callCareer } from './call.js';
import { normalizeSite } from './portfolio-snapshot.js';
import { bundleMedia, highlightSnapshot } from './rich-content.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
async function writeAtomic(file, value) {
  const temporary = `${file}.tmp`;
  await fs.writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`);
  await fs.rename(temporary, file);
}
export async function syncPortfolio({ handle, functionsBase, output = path.join(root, 'apps/portfolio/src/api/portfolio.json'), mediaDir = path.join(root, 'apps/portfolio/public/media'), fetchImpl } = {}) {
  if (!/^[a-z0-9][a-z0-9-]{2,59}$/.test(handle || '')) throw new Error('Set UKIS_CAREER_HANDLE to your saved public Career handle.');
  if (!functionsBase) throw new Error('Set UKIS_CAREER_FUNCTIONS_BASE to the Ukis callable endpoint base.');
  const response = await callCareer(functionsBase, 'careerPublicHandle', { handle }, { fetchImpl });
  if (response.handle !== handle) throw new Error('Ukis returned a different public handle.');
  const snapshot = normalizeSite(response.portfolio?.site);
  // Ukis-hosted images and videos are copied into the build (a fresh folder each sync, swapped in
  // only on success), and code blocks are highlighted, so the site serves static files only.
  const staging = `${mediaDir}.tmp`;
  await fs.rm(staging, { recursive: true, force: true });
  await bundleMedia(snapshot, { mediaDir: staging, fetchImpl });
  await highlightSnapshot(snapshot);
  snapshot.delivery = { handle, functionsBase };
  // The repository is public: the tracked snapshot never holds the phone number.
  // It goes to a gitignored sidecar that the app merges in at build time.
  const contact = { phone: snapshot.profile.phone || '' };
  snapshot.profile.phone = '';
  await fs.mkdir(path.dirname(output), { recursive: true });
  await writeAtomic(output, snapshot);
  await writeAtomic(path.join(path.dirname(output), 'contact.local.json'), contact);
  await fs.rm(mediaDir, { recursive: true, force: true });
  await fs.mkdir(staging, { recursive: true });
  await fs.rename(staging, mediaDir);
  console.log(`Bundled ${snapshot.projects.length} projects and ${snapshot.stories.length} stories from Ukis.`);
  return snapshot;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Only the build reads configuration; no credentials are put into client env vars.
  const envFile = path.join(root, '.env.local');
  if (process.loadEnvFile) { try { process.loadEnvFile(envFile); } catch (error) { if (error.code !== 'ENOENT') throw error; } }
  const handle = process.env.UKIS_CAREER_HANDLE || 'arnas-jelizarovas';
  const functionsBase = process.env.UKIS_CAREER_FUNCTIONS_BASE || 'https://us-central1-ukisapp.cloudfunctions.net';
  try {
    await syncPortfolio({ handle, functionsBase });
  } catch (error) {
    // `--optional` (used by `npm run dev`) keeps working offline with the last snapshot.
    if (!process.argv.includes('--optional')) throw error;
    console.warn(`Ukis sync skipped (${error.message}); using the existing snapshot.`);
  }
}
