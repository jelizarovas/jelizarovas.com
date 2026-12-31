import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageInfo, shareImage } from '../domain/page-info.js';
import { splitRichContent, decodeBase64Utf8 } from '../../apps/portfolio/src/content/rich-segments.js';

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

const origin = 'https://jelizarovas.com';

function contentPolicy(portfolio) {
  // srcdoc embeds inherit the parent's policy. Allow only the inline scripts in
  // already-reviewed sandbox blocks. The sandbox itself blocks network access.
  const hashes = new Set();
  const bodies = [
    ...portfolio.stories.map(story => story.contentHtml),
    ...portfolio.projects.map(project => project.caseStudy?.contentHtml)
  ];
  for (const html of bodies) {
    for (const segment of splitRichContent(html || '')) {
      if (segment.type !== 'sandbox') continue;
      const body = decodeBase64Utf8(segment.code).replace(/\r\n?/g, '\n');
      for (const match of body.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
        hashes.add("'sha256-" + createHash('sha256').update(match[1]).digest('base64') + "'");
      }
    }
  }
  const api = portfolio.delivery?.functionsBase ? new URL(portfolio.delivery.functionsBase).origin : '';
  return [
    "default-src 'self'", "base-uri 'none'", "object-src 'none'", "form-action 'self'",
    ["script-src 'self'", ...hashes].join(' '), "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self' data:", "media-src 'self' data:",
    "frame-src 'self' https://www.youtube-nocookie.com", "connect-src 'self' " + api
  ].join('; ');
}

function withMeta(shell, info, policy, profile) {
  const title = escapeHtml(info.title);
  const description = escapeHtml(info.description);
  const url = escapeHtml(origin + info.canonical);
  const metadata = [
    '<title>' + title + '</title>',
    '<meta name="description" content="' + description + '" />',
    '<link rel="canonical" href="' + url + '" />',
    '<meta property="og:type" content="' + info.type + '" />',
    '<meta property="og:url" content="' + url + '" />',
    '<meta property="og:title" content="' + title + '" />',
    '<meta property="og:description" content="' + description + '" />',
    '<meta property="og:image" content="' + origin + shareImage + '" />',
    '<meta property="og:image:alt" content="' + escapeHtml(profile.displayName + ' — ' + profile.homeHeadline) + '" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="robots" content="' + (info.noindex ? 'noindex' : 'index') + '" />'
  ];
  return shell
    .replace(/<title>[^<]*<\/title>/, '')
    .replace(/<meta\s+name="description"[^>]*>/, '')
    .replace(/<head>/, () => '<head>\n    <meta http-equiv="Content-Security-Policy" content="' + escapeHtml(policy) + '" />')
    .replace('</head>', () => '  ' + metadata.join('\n    ') + '\n  </head>');
}

async function writeRouteHtml(distDir, relativeHtmlPath, content) {
  const fullPath = path.join(distDir, relativeHtmlPath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, content, 'utf8');
}

export async function buildPages({
  distDir = path.join(root, 'apps/portfolio/dist'),
  portfolioPath,
  sourceCommit = process.env.PORTFOLIO_SOURCE_COMMIT || process.env.GITHUB_SHA || '',
  runId = process.env.PORTFOLIO_RUN_ID || process.env.GITHUB_RUN_ID || '',
  runAttempt = process.env.PORTFOLIO_RUN_ATTEMPT || process.env.GITHUB_RUN_ATTEMPT || '1',
  requestId = process.env.PORTFOLIO_REQUEST_ID || '',
  builtAt = new Date().toISOString(),
} = {}) {
  const indexPath = path.join(distDir, 'index.html');
  const shellHtml = await fs.readFile(indexPath, 'utf8');
  const api = path.join(root, 'apps/portfolio/src/api');
  const portfolioRaw = portfolioPath ? await fs.readFile(portfolioPath, 'utf8')
    : await fs.readFile(path.join(api, 'portfolio.local.json'), 'utf8').catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return fs.readFile(path.join(api, 'portfolio.json'), 'utf8');
    });
  const portfolio = JSON.parse(portfolioRaw);
  const policy = contentPolicy(portfolio);
  const routes = [
    '/', '/projects', '/stories', '/blog', '/contact', '/lab/wwwzard', '/404',
    ...portfolio.projects.map(project => '/projects/' + project.slug),
    ...portfolio.stories.map(story => '/stories/' + story.slug)
  ];
  const urls = [];
  for (const route of routes) {
    const info = pageInfo(route, portfolio);
    const file = route === '/' ? 'index.html' : route.slice(1) + '.html';
    await writeRouteHtml(distDir, file, withMeta(shellHtml, info, policy, portfolio.profile));
    if (!info.noindex) urls.push('  <url><loc>' + escapeHtml(origin + route) + '</loc></url>');
  }
  await writeRouteHtml(distDir, 'sitemap.xml', [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''
  ].join('\n'));
  await writeRouteHtml(distDir, 'robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');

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
