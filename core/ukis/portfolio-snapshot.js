import { richHtml } from './rich-content.js';
import { projectCoverImages, projectIconImages, storyArtY, storyCovers } from '../domain/artwork.js';

const text = value => {
  if (value == null) return '';
  if (typeof value !== 'string' || value.length > 100000) throw new Error('Invalid portfolio text.');
  return value;
};
const fields = (row, names) => Object.fromEntries(names.split(' ').map(key => [key, text(row[key])]));
function list(value, map, limit = 200) {
  if (!Array.isArray(value) || value.length > limit) throw new Error('Invalid portfolio collection.');
  return value.map(map);
}
function published(rows) {
  return list(rows, row => row).filter(row => row.hidden !== true);
}
function link(value, local = false) {
  if (!value) return '';
  const input = text(value);
  if (local && /^\/(?!\/)[a-zA-Z0-9/_ .-]+$/.test(input) && !input.split('/').includes('..')) return input;
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Portfolio links must use HTTPS.');
  return url.href;
}
// Site-hosted images only (`/images/...`): the built site never loads third-party images.
const localImage = value => {
  const path = link(value, true);
  return path.startsWith('/') ? path : '';
};
const metric = row => row ? fields(row, 'type value nature context') : null;
function uniqueRoutes(rows) {
  const slugs = new Set(), ids = new Set();
  for (const row of rows) {
    if (!row.id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) || slugs.has(row.slug) || ids.has(row.id)) {
      throw new Error('Portfolio IDs and route slugs must be unique.');
    }
    slugs.add(row.slug); ids.add(row.id);
  }
  return rows;
}

// Explicit projection: private metadata and unknown fields never enter the bundle.
export function normalizeSite(site) {
  if (site?.schemaVersion !== 1 || !site.profile?.displayName) throw new Error('Ukis has no published version 1 site snapshot.');
  return {
    profile: {
      ...fields(site.profile, 'displayName email phone location summary homeHeadline homeIntroduction'),
      github: link(site.profile.github), linkedin: link(site.profile.linkedin),
    },
    storyCategories: list(site.storyCategories, row => fields(row, 'id label description'), 30),
    projects: uniqueRoutes(published(site.projects).map(row => ({
      ...fields(row, 'id slug name tagline shortDescription role status visualKey createdAt updatedAt language'),
      visibility: row.visibility === 'private' ? 'private' : 'public',
      inventoryOnly: row.inventoryOnly === true,
      iconImage: localImage(row.iconImage) || projectIconImages[row.slug] || '',
      coverImage: localImage(row.coverImage) || projectCoverImages[row.visualKey] || '',
      url: link(row.url), repo: row.visibility === 'private' ? null : link(row.repo),
      techStack: list(row.techStack || [], text, 50),
      caseStudy: row.caseStudy ? {
        ...fields(row.caseStudy, 'summary problem solution'),
        contentHtml: richHtml(row.caseStudy.contentHtml),
        highlights: list(row.caseStudy.highlights || [], text, 50),
        architecture: list(row.caseStudy.architecture || [], text, 50),
      } : null,
      proof: row.proof?.metric ? { ...fields(row.proof, 'title description'), metric: metric(row.proof.metric) } : null,
    }))),
    stories: uniqueRoutes(published(site.stories).map(row => ({
      ...fields(row, 'id relatedProjectId slug title summary category publishedAt updatedAt'),
      readingMinutes: Math.max(1, Math.min(120, Number(row.readingMinutes) || 1)),
      artY: storyArtY[row.slug],
      coverImage: link(row.coverImage || storyCovers[row.slug], true),
      contentHtml: richHtml(text(row.contentHtml)),
      sourceLinks: list(row.sourceLinks || [], source => ({ label: text(source.label), url: link(source.url) }), 30),
    }))),
  };
}
