// Splits build-time HTML at `<pf-embed>` markers. The importer writes them in exactly
// this form (core/ukis/rich-content.js), so anything else is left as plain HTML.
const EMBED = /<pf-embed data-type="youtube" data-id="([A-Za-z0-9_-]{11})"(?: data-title="([^"]*)")?(?: data-start="(\d{1,5})")?(?: data-poster="(\/(?:images|media)\/[A-Za-z0-9/_.-]+)")?><\/pf-embed>/g;
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", '#x27': "'" };
const decode = value => (value || '').replace(/&(amp|lt|gt|quot|apos|#39|#x27);/g, (_, name) => ENTITY[name]);

export function splitRichContent(html) {
  const segments = [];
  let last = 0;
  for (const match of html.matchAll(EMBED)) {
    if (match.index > last) segments.push({ type: 'html', html: html.slice(last, match.index) });
    segments.push({ type: 'youtube', id: match[1], title: decode(match[2]), start: match[3] || '', poster: match[4] || '' });
    last = match.index + match[0].length;
  }
  if (last < html.length) segments.push({ type: 'html', html: html.slice(last) });
  return segments.filter(segment => segment.type !== 'html' || segment.html.trim());
}
