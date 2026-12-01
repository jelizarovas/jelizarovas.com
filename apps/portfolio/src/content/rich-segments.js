// Splits build-time HTML at `<pf-embed>` markers (written and validated by
// core/ukis/rich-content.js) into HTML runs and embed descriptors. Markers are
// re-checked here too, so a malformed one renders nothing rather than something odd.
const MARKER = /<pf-embed((?:\s+[a-z-]+="[^"]*")*)><\/pf-embed>/g;
const ATTRIBUTE = /\s+([a-z-]+)="([^"]*)"/g;
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", '#x27': "'" };
const decode = value => (value || '').replace(/&(amp|lt|gt|quot|apos|#39|#x27);/g, (_, name) => ENTITY[name]);
const WIDGETS = new Set(['counter', 'comparison', 'tabs', 'contact-form']);
const LOCAL_MEDIA = /^\/(?:images|media)\/[A-Za-z0-9/_.-]+$/;

function embed(attributes) {
  const a = Object.fromEntries([...attributes.matchAll(ATTRIBUTE)].map(([, name, value]) => [name, decode(value)]));
  const title = (a['data-title'] || '').slice(0, 200);
  if (a['data-type'] === 'youtube' && /^[A-Za-z0-9_-]{11}$/.test(a['data-id'] || '')) {
    return { type: 'youtube', id: a['data-id'], title, start: /^\d{1,5}$/.test(a['data-start'] || '') ? a['data-start'] : '', poster: LOCAL_MEDIA.test(a['data-poster'] || '') ? a['data-poster'] : '' };
  }
  if (a['data-type'] === 'widget' && WIDGETS.has(a['data-widget'])) {
    try {
      const props = JSON.parse(a['data-props'] || '');
      if (props && typeof props === 'object' && !Array.isArray(props)) return { type: 'widget', widget: a['data-widget'], title, props };
    } catch { /* malformed: render nothing */ }
    return null;
  }
  if (a['data-type'] === 'sandbox' && /^[A-Za-z0-9+/]+={0,2}$/.test(a['data-code'] || '') && a['data-code'].length <= 44000) {
    const height = Math.min(900, Math.max(120, Number(a['data-height']) || 320));
    return { type: 'sandbox', code: a['data-code'], title, height };
  }
  return null;
}

export function splitRichContent(html) {
  const segments = [];
  let last = 0;
  for (const match of html.matchAll(MARKER)) {
    if (match.index > last) segments.push({ type: 'html', html: html.slice(last, match.index) });
    const item = embed(match[1]);
    if (item) segments.push(item);
    last = match.index + match[0].length;
  }
  if (last < html.length) segments.push({ type: 'html', html: html.slice(last) });
  return segments.filter(segment => segment.type !== 'html' || segment.html.trim());
}

// UTF-8 Base64 to text (browser and Node).
export function decodeBase64Utf8(value) {
  try {
    const binary = atob(value);
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0)));
  } catch {
    return '';
  }
}

// The sandbox document: author code plus a policy that blocks every network request
// (scripts and styles may only be inline; images, fonts and media only data: URIs).
export function sandboxDocument(code, { title = 'Interactive section', theme = 'light' } = {}) {
  const dark = theme === 'dark';
  const safeTitle = String(title).replace(/[<>&"]/g, '');
  return `<!doctype html><html lang="en" style="color-scheme:${dark ? 'dark' : 'light'}"><head><meta charset="utf-8">`
    + `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; form-action 'none'; base-uri 'none'">`
    + `<meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle}</title>`
    + `<style>*,*::before,*::after{box-sizing:border-box}html,body{margin:0;background:transparent;color:${dark ? '#f4f1fc' : '#0f172a'};font-family:Roboto,system-ui,sans-serif;line-height:1.5}body{padding:12px}</style>`
    + `</head><body>${code}</body></html>`;
}
