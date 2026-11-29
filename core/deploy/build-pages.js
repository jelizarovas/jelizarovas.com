import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA = /^[a-f0-9]{40}$/i;
const RUN_ID = /^[1-9][0-9]{0,19}$/;

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function withMeta(shellHtml, { title, description } = {}) {
  let html = shellHtml;
  if (title) {
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`);
  }
  if (description) {
    html = html.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(description)}" />`
    );
  }
  return html;
}

const RESUME_REDIRECT_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="referrer" content="no-referrer" />
    <meta http-equiv="refresh" content="0;url=/request-resume" />
    <link rel="canonical" href="/request-resume" />
    <title>Request Résumé | Arnas Jelizarovas</title>
  </head>
  <body>
    <p>Redirecting to <a href="/request-resume">/request-resume</a>…</p>
    <script>window.location.replace('/request-resume');</script>
  </body>
</html>
`;

async function writeRouteHtml(distDir, relativeHtmlPath, content) {
  const fullPath = path.join(distDir, relativeHtmlPath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, content, 'utf8');
}

export async function buildPages({
  distDir = path.join(root, 'apps/portfolio/dist'),
  portfolioPath = path.join(root, 'apps/portfolio/src/api/portfolio.json'),
  sourceCommit = process.env.PORTFOLIO_SOURCE_COMMIT || process.env.GITHUB_SHA || '',
  runId = process.env.PORTFOLIO_RUN_ID || process.env.GITHUB_RUN_ID || '',
  runAttempt = process.env.PORTFOLIO_RUN_ATTEMPT || process.env.GITHUB_RUN_ATTEMPT || '1',
  requestId = process.env.PORTFOLIO_REQUEST_ID || '',
  builtAt = new Date().toISOString(),
} = {}) {
  const indexPath = path.join(distDir, 'index.html');
  const shellHtml = await fs.readFile(indexPath, 'utf8');
  const portfolioRaw = await fs.readFile(portfolioPath, 'utf8');
  const portfolio = JSON.parse(portfolioRaw);
  const displayName = portfolio?.profile?.displayName || 'Arnas Jelizarovas';

  const staticRoutes = [
    { file: 'projects.html', title: `Projects | ${displayName}`, description: portfolio?.profile?.summary },
    { file: 'stories.html', title: `Stories | ${displayName}`, description: portfolio?.profile?.summary },
    { file: 'blog.html', title: `Stories | ${displayName}`, description: portfolio?.profile?.summary },
    { file: 'contact.html', title: `Contact | ${displayName}`, description: `Contact ${displayName}.` },
    { file: 'request-resume.html', title: `Request Résumé | ${displayName}`, description: `Request a copy of ${displayName}'s résumé.` },
    { file: 'lab/wwwzard.html', title: `Wwwzard Lab | ${displayName}`, description: 'Interactive character animation lab.' },
    { file: '404.html', title: `${displayName}`, description: portfolio?.profile?.summary },
  ];

  for (const route of staticRoutes) {
    await writeRouteHtml(distDir, route.file, withMeta(shellHtml, route));
  }

  for (const project of portfolio.projects || []) {
    if (!project?.slug) continue;
    await writeRouteHtml(
      distDir,
      `projects/${project.slug}.html`,
      withMeta(shellHtml, {
        title: `${project.name} | ${displayName}`,
        description: project.tagline || project.shortDescription || portfolio?.profile?.summary,
      })
    );
  }

  for (const story of portfolio.stories || []) {
    if (!story?.slug) continue;
    await writeRouteHtml(
      distDir,
      `stories/${story.slug}.html`,
      withMeta(shellHtml, {
        title: `${story.title} | ${displayName}`,
        description: story.summary || portfolio?.profile?.summary,
      })
    );
  }

  // Forward legacy /resume visits to /request-resume.
  await writeRouteHtml(distDir, 'resume.html', RESUME_REDIRECT_HTML);
  await writeRouteHtml(distDir, 'resume/index.html', RESUME_REDIRECT_HTML);

  const snapshotSha256 = createHash('sha256').update(portfolioRaw, 'utf8').digest('hex');
  const normalizedRequestId = String(requestId || '').trim().toLowerCase();
  const marker = {
    schemaVersion: 1,
    sourceCommit: SHA.test(sourceCommit) ? sourceCommit.toLowerCase() : null,
    runId: RUN_ID.test(String(runId || '')) ? String(runId) : null,
    runAttempt: Math.max(1, Number(runAttempt) || 1),
    requestId: UUID.test(normalizedRequestId) ? normalizedRequestId : null,
    snapshotSha256,
    builtAt,
  };

  const markerJson = `${JSON.stringify(marker, null, 2)}\n`;
  await fs.writeFile(path.join(distDir, 'deployment.json'), markerJson, 'utf8');
  if (marker.requestId) {
    const perRequestPath = path.join(distDir, 'deployment', `${marker.requestId}.json`);
    await fs.mkdir(path.dirname(perRequestPath), { recursive: true });
    await fs.writeFile(perRequestPath, markerJson, 'utf8');
  }

  return marker;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const marker = await buildPages();
  console.log(JSON.stringify({
    snapshotSha256: marker.snapshotSha256,
    requestId: marker.requestId,
    runId: marker.runId,
    runAttempt: marker.runAttempt,
  }, null, 2));
}
