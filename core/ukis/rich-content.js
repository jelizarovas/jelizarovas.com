import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sanitizeHtml from 'sanitize-html';

// Rich story and case-study bodies from Ukis. Everything here runs at build time:
// the public site receives static HTML plus `<pf-embed>` markers that it swaps for
// allowlisted React components. No author-supplied script, style or third-party
// asset survives, except YouTube, which loads only after a visitor presses play.

// Ukis-hosted uploads. They are downloaded into the build (see bundleMedia), so
// visitors never fetch from these hosts.
export const UKIS_MEDIA_PREFIXES = [
  'https://firebasestorage.googleapis.com/v0/b/ukisapp.firebasestorage.app/o/',
  'https://storage.googleapis.com/ukisapp.firebasestorage.app/'
];
const LOCAL_MEDIA = /^\/(?:images|media)\/[A-Za-z0-9/_.-]+$/;
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function isAllowedMedia(src) {
  if (!src || typeof src !== 'string') return false;
  if (LOCAL_MEDIA.test(src)) return !src.split('/').includes('..');
  return UKIS_MEDIA_PREFIXES.some(prefix => src.startsWith(prefix));
}

export function youtubeId(value) {
  if (!value) return '';
  if (YOUTUBE_ID.test(value)) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\.|^m\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.slice(1);
    else if (['youtube.com', 'youtube-nocookie.com'].includes(host)) {
      id = url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/)?.[1] || '';
    }
    return YOUTUBE_ID.test(id) ? id : '';
  } catch {
    return '';
  }
}

// "90", "90s" or "1h2m30s" (YouTube's ?t= forms) as whole seconds.
function startSeconds(value) {
  const text = String(value || '').trim().toLowerCase();
  const parts = text.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!text || !parts) return '';
  const seconds = (Number(parts[1]) || 0) * 3600 + (Number(parts[2]) || 0) * 60 + (Number(parts[3]) || 0);
  return seconds > 0 && seconds < 86400 ? String(seconds) : '';
}

function startFromUrl(value) {
  try {
    const params = new URL(value).searchParams;
    return startSeconds(params.get('start') || params.get('t'));
  } catch {
    return '';
  }
}

// One canonical marker, attributes in a fixed order, so the site can split on it.
function youtubeMarker({ id, title = '', start = '', poster = '' }) {
  const attribs = { 'data-type': 'youtube', 'data-id': id };
  if (title) attribs['data-title'] = title.slice(0, 200);
  if (start) attribs['data-start'] = start;
  if (poster && isAllowedMedia(poster)) attribs['data-poster'] = poster;
  return { tagName: 'pf-embed', attribs };
}

// ---- Ukis Story Studio blocks -------------------------------------------------------
// Widgets: a fixed catalog rendered by the site's own React components. Props are parsed
// and rebuilt here from known keys only (plain text and numbers), so nothing else passes.
const WIDGET_TYPES = new Set(['counter', 'comparison', 'tabs', 'contact-form']);
const clip = (value, max) => (typeof value === 'string' || typeof value === 'number' ? String(value).slice(0, max) : '');
const num = (value, fallback) => (Number.isFinite(Number(value)) && value !== '' && value !== null ? Number(value) : fallback);
const FIELD_TYPES = new Set(['text', 'email', 'tel', 'textarea']);
function widgetProps(type, props) {
  if (!props || typeof props !== 'object' || Array.isArray(props)) return null;
  if (type === 'counter') {
    const min = num(props.min, 0), max = Math.max(min, num(props.max, 100));
    return { label: clip(props.label, 120), unit: clip(props.unit, 24), initial: Math.min(max, Math.max(min, num(props.initial, min))), step: Math.max(0.001, Math.abs(num(props.step, 1))), min, max };
  }
  if (type === 'comparison') {
    const items = (Array.isArray(props.items) ? props.items : []).slice(0, 12)
      .map(item => ({ label: clip(item?.label, 120), before: clip(item?.before, 60), after: clip(item?.after, 60), delta: clip(item?.delta, 40) }))
      .filter(item => item.label);
    return items.length ? { beforeLabel: clip(props.beforeLabel, 40) || 'Before', afterLabel: clip(props.afterLabel, 40) || 'After', items } : null;
  }
  if (type === 'tabs') {
    const tabs = (Array.isArray(props.tabs) ? props.tabs : []).slice(0, 8)
      .map(tab => ({ label: clip(tab?.label, 60), body: clip(tab?.body, 2000) }))
      .filter(tab => tab.label);
    return tabs.length ? { tabs } : null;
  }
  if (type === 'contact-form') {
    const seen = new Set();
    const fields = (Array.isArray(props.fields) ? props.fields : []).slice(0, 8)
      .map(field => ({
        name: clip(field?.name, 40).replace(/[^A-Za-z0-9_-]/g, ''), label: clip(field?.label, 80),
        type: FIELD_TYPES.has(field?.type) ? field.type : 'text', placeholder: clip(field?.placeholder, 120), required: field?.required === true
      }))
      .filter(field => field.name && field.label && !seen.has(field.name) && seen.add(field.name));
    return fields.length ? { description: clip(props.description, 400), submitLabel: clip(props.submitLabel, 40) || 'Send', successMessage: clip(props.successMessage, 200), fields } : null;
  }
  return null;
}

function widgetMarker(attribs) {
  const type = attribs['data-widget'];
  if (!WIDGET_TYPES.has(type) || (attribs['data-props'] || '').length > 16000) return null;
  let props;
  try { props = widgetProps(type, JSON.parse(attribs['data-props'] || '{}')); } catch { return null; }
  if (!props) return null;
  const out = { 'data-type': 'widget', 'data-widget': type };
  if (attribs['data-title']) out['data-title'] = attribs['data-title'].slice(0, 200);
  out['data-props'] = JSON.stringify(props);
  return { tagName: 'pf-embed', attribs: out };
}

// Sandboxed sections: author HTML/CSS/JS as UTF-8 Base64. The site only ever puts it in an
// iframe srcdoc with sandbox="allow-scripts" (no same-origin) and a no-network CSP.
export const SANDBOX_LIMITS = { base64: 44000, bytes: 32768, minHeight: 120, maxHeight: 900, height: 320 };
function sandboxMarker(attribs) {
  const code = (attribs['data-code'] || '').trim();
  if (!code || code.length > SANDBOX_LIMITS.base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(code)) return null;
  const bytes = Buffer.from(code, 'base64');
  if (!bytes.length || bytes.length > SANDBOX_LIMITS.bytes) return null;
  try { new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return null; }
  const height = Math.round(Number(attribs['data-height']));
  const out = { 'data-type': 'sandbox' };
  if (attribs['data-title']) out['data-title'] = attribs['data-title'].slice(0, 200);
  out['data-height'] = String(Number.isFinite(height) && height > 0 ? Math.min(SANDBOX_LIMITS.maxHeight, Math.max(SANDBOX_LIMITS.minHeight, height)) : SANDBOX_LIMITS.height);
  out['data-code'] = bytes.toString('base64');
  return { tagName: 'pf-embed', attribs: out };
}

// Marks an element for removal with its content; renaming to another tag confuses sanitize-html's closing tags.
const DROP = tagName => ({ tagName, attribs: { 'data-pf-drop': '1' } });

function embedFromDiv(tagName, attribs) {
  // Authors write <div data-embed="youtube" data-id="…" | data-url="…" data-title="…" data-start="…" data-poster="…">.
  // An invalid block is dropped (a hand-written <pf-embed> with its content; a <div> is unwrapped like any div).
  if (attribs['data-embed'] === 'widget') return widgetMarker(attribs) || DROP(tagName);
  if (attribs['data-embed'] === 'sandbox') return sandboxMarker(attribs) || DROP(tagName);
  if (attribs['data-embed'] === 'youtube') {
    const id = youtubeId(attribs['data-id'] || attribs['data-url']);
    const start = startSeconds(attribs['data-start']) || startFromUrl(attribs['data-url']);
    if (id) return youtubeMarker({ id, title: attribs['data-title'], start, poster: attribs['data-poster'] });
  }
  return { tagName, attribs: {} }; // a plain div: unwrapped below (div is not allowed), children kept
}

function embedFromIframe(tagName, attribs) {
  // A pasted YouTube embed becomes the click-to-load marker; any other iframe is dropped.
  const id = youtubeId(attribs.src);
  if (!id) return { tagName, attribs: {} }; // not allowed, and a non-text tag: dropped with its content
  return youtubeMarker({ id, title: attribs.title, start: startFromUrl(attribs.src) });
}

// Layout styles only, matching what the LotPro wiki editor (serializeWikiToHtml) writes.
// Author text and background colours are dropped so both site themes stay readable;
// table-cell colours are kept, since they usually carry meaning.
const LENGTH = /^\d{1,4}(?:\.\d+)?(?:px|rem|em|%)$/;
const COLOR = /^(?:#[0-9a-f]{3,8}|rgba?\([\d.,%\s]+\)|hsla?\([\d.,%\sdeg]+\))$/i;
const ALIGN = { 'text-align': [/^(?:left|center|right|justify)$/] };
const INDENT = { 'margin-left': [/^\d{1,3}px$/] };
const SIZE = { width: [LENGTH], height: [LENGTH] };
const CELL = { ...ALIGN, ...SIZE, 'background-color': [COLOR], 'border-color': [COLOR], 'border-width': [/^\d{1,2}px$/], 'border-style': [/^solid$/] };

const SANITIZE = {
  allowedTags: [
    'p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'u', 's', 'sub', 'sup', 'a', 'blockquote', 'br', 'code', 'pre', 'hr',
    'figure', 'figcaption', 'img', 'video', 'source',
    'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
    'pf-embed'
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding', 'style'],
    video: ['src', 'poster', 'width', 'height', 'controls', 'autoplay', 'loop', 'muted', 'playsinline', 'preload'],
    source: ['src', 'type'],
    table: ['style'], tr: ['style'],
    th: ['colspan', 'rowspan', 'scope', 'style'],
    td: ['colspan', 'rowspan', 'style'],
    p: ['style'], h2: ['style'], h3: ['style'], h4: ['style'], li: ['style'], blockquote: ['style'], ul: ['style'], ol: ['style'],
    code: ['class'],
    'pf-embed': ['data-type', 'data-id', 'data-title', 'data-start', 'data-poster', 'data-widget', 'data-props', 'data-height', 'data-code', 'data-pf-drop']
  },
  allowedStyles: {
    p: { ...ALIGN, ...INDENT }, h2: ALIGN, h3: ALIGN, h4: ALIGN, li: { ...ALIGN, ...INDENT }, blockquote: ALIGN,
    ul: INDENT, ol: INDENT, img: { width: [LENGTH] }, table: { ...ALIGN, width: [LENGTH] }, tr: { height: [LENGTH] },
    th: CELL, td: CELL
  },
  allowedClasses: { code: ['language-*'] },
  allowedSchemes: ['https'],
  allowedSchemesByTag: {},
  allowProtocolRelative: false,
  allowVulnerableTags: false,
  nonTextTags: ['script', 'style', 'textarea', 'option', 'noscript', 'iframe'],
  transformTags: {
    div: embedFromDiv,
    iframe: embedFromIframe,
    // A marker written by hand goes through the same validation as the div it stands for.
    'pf-embed': (tagName, attribs) => {
      const type = attribs['data-type'];
      const as = type === 'youtube' ? { 'data-embed': 'youtube', 'data-id': attribs['data-id'], 'data-title': attribs['data-title'], 'data-start': attribs['data-start'], 'data-poster': attribs['data-poster'] }
        : type === 'widget' || type === 'sandbox' ? { ...attribs, 'data-embed': type } : {};
      const result = embedFromDiv('div', as);
      return result.tagName === 'pf-embed' ? result : DROP(tagName);
    },
    // The page title is the only h1.
    h1: 'h2',
    // External links open in a new tab without handing over the page.
    a: (tagName, attribs) => {
      const next = { ...(attribs.href ? { href: attribs.href } : {}), ...(attribs.title ? { title: attribs.title } : {}) };
      if (/^https:/i.test(attribs.href || '')) Object.assign(next, { target: '_blank', rel: 'noopener noreferrer' });
      return { tagName, attribs: next };
    },
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy', decoding: 'async' } }),
    video: (tagName, attribs) => {
      // Short clips: autoplay only muted and inline (browsers require it); always preload lightly.
      const next = { ...attribs, preload: 'metadata' };
      if ('autoplay' in attribs) Object.assign(next, { muted: '', playsinline: '', loop: '' });
      else next.controls = '';
      return { tagName, attribs: next };
    }
  },
  exclusiveFilter: frame => {
    if (frame.attribs['data-pf-drop']) return true;
    if (frame.tag === 'img') return !isAllowedMedia(frame.attribs.src);
    if (frame.tag === 'source') return !isAllowedMedia(frame.attribs.src) || !/^video\/(webm|mp4)$/.test(frame.attribs.type || 'video/webm');
    if (frame.tag === 'video') {
      if (frame.attribs.poster && !isAllowedMedia(frame.attribs.poster)) delete frame.attribs.poster;
      return frame.attribs.src ? !isAllowedMedia(frame.attribs.src) : false;
    }
    return false;
  }
};

export function richHtml(value) {
  if (value == null || value === '') return '';
  if (typeof value !== 'string' || value.length > 200000) throw new Error('Invalid portfolio rich content.');
  // A video whose only sources were removed would render as an empty player: drop it.
  return sanitizeHtml(value, SANITIZE).replace(/<video(?![^>]*\ssrc=)[^>]*>\s*<\/video>/g, '');
}

// ---- Build-time code highlighting -------------------------------------------------

const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = text => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
  if (code[0] === '#') return String.fromCodePoint(code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1)));
  return ENTITY[code.toLowerCase()] ?? match;
});
const CODE_BLOCK = /<pre><code class="language-([A-Za-z0-9_+#-]{1,32})">([\s\S]*?)<\/code><\/pre>/g;

// Shiki output uses CSS variables for both themes (--shiki-light / --shiki-dark), which
// the site's stylesheet switches with [data-theme]. Generated after sanitizing, from the
// decoded code text, so it carries no author markup.
export async function highlightCode(html) {
  if (!html || !html.includes('<pre><code class="language-')) return html;
  const { codeToHtml, bundledLanguages } = await import('shiki');
  const blocks = [...html.matchAll(CODE_BLOCK)];
  let output = html;
  for (const [block, language, escaped] of blocks) {
    const lang = Object.hasOwn(bundledLanguages, language.toLowerCase()) ? language.toLowerCase() : 'text';
    const highlighted = await codeToHtml(decode(escaped).replace(/\n$/, ''), {
      lang, themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false
    });
    output = output.replace(block, highlighted.replace('<pre class="shiki', `<pre data-language="${lang}" class="shiki`));
  }
  return output;
}

// ---- Build-time media bundling ----------------------------------------------------

const MEDIA_TYPES = {
  'image/webp': '.webp', 'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif', 'image/avif': '.avif',
  'video/webm': '.webm', 'video/mp4': '.mp4'
};
export const MEDIA_LIMITS = { image: 2 * 1024 * 1024, video: 16 * 1024 * 1024 };
const MEDIA_ATTR = /\b(src|poster|data-poster)="(https:\/\/[^"]+)"/g;

async function download(url, fetchImpl) {
  const response = await fetchImpl(url, { redirect: 'error', signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`Ukis media ${response.status}`);
  const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const extension = MEDIA_TYPES[type];
  if (!extension) throw new Error(`Ukis media type ${type || 'unknown'} is not allowed.`);
  const limit = type.startsWith('video/') ? MEDIA_LIMITS.video : MEDIA_LIMITS.image;
  const declared = Number(response.headers.get('content-length') || 0);
  if (declared > limit) throw new Error('Ukis media file is too large.');
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > limit) throw new Error('Ukis media file is too large.');
  return { bytes, extension };
}

// Downloads every Ukis-hosted image or video referenced by the snapshot into
// `mediaDir` (content-addressed names) and rewrites the references to `/media/...`.
// Unreachable or invalid media fails the build rather than shipping a broken page.
export async function bundleMedia(snapshot, { mediaDir, fetchImpl = fetch } = {}) {
  const cache = new Map();
  const localize = async url => {
    if (!UKIS_MEDIA_PREFIXES.some(prefix => url.startsWith(prefix))) return url;
    if (!cache.has(url)) {
      cache.set(url, (async () => {
        const { bytes, extension } = await download(url, fetchImpl);
        const name = `${createHash('sha256').update(bytes).digest('hex').slice(0, 20)}${extension}`;
        await fs.mkdir(mediaDir, { recursive: true });
        await fs.writeFile(path.join(mediaDir, name), bytes);
        return `/media/${name}`;
      })());
    }
    return cache.get(url);
  };
  const rewrite = async html => {
    if (!html) return html;
    let output = html;
    for (const [match, attribute, encoded] of html.matchAll(MEDIA_ATTR)) {
      const local = await localize(decode(encoded));
      if (local !== decode(encoded)) output = output.replace(match, `${attribute}="${local}"`);
    }
    return output;
  };
  for (const story of snapshot.stories || []) {
    story.contentHtml = await rewrite(story.contentHtml);
    if (story.coverImage) story.coverImage = await localize(story.coverImage);
  }
  for (const project of snapshot.projects || []) {
    if (project.caseStudy?.contentHtml) project.caseStudy.contentHtml = await rewrite(project.caseStudy.contentHtml);
    if (project.iconImage) project.iconImage = await localize(project.iconImage);
  }
  return snapshot;
}

export async function highlightSnapshot(snapshot) {
  for (const story of snapshot.stories || []) story.contentHtml = await highlightCode(story.contentHtml);
  for (const project of snapshot.projects || []) {
    if (project.caseStudy?.contentHtml) project.caseStudy.contentHtml = await highlightCode(project.caseStudy.contentHtml);
  }
  return snapshot;
}
