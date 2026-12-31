import snapshot, { details } from 'virtual:portfolio/catalog';

const [contact = {}] = Object.values(import.meta.glob('./contact.local.json', { eager: true, import: 'default' }));

export async function withDetail(kind, item) {
  const load = details[kind + '/' + item.slug];
  if (!load) return item;
  const { default: content } = await load();
  return { ...item, [kind === 'stories' ? 'contentHtml' : 'caseStudy']: content };
}

export default { ...snapshot, profile: { ...snapshot.profile, ...(snapshot.delivery ? contact : {}) } };
