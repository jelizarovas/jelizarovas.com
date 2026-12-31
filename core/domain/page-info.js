// The static HTML and client-side navigation use identical page titles.
export function pageInfo(pathname, { profile, projects, stories }) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const name = profile.displayName;
  const homeTitle = name + ' | Full-Stack Engineer';
  const pages = {
    '/': { title: homeTitle },
    '/projects': { label: 'Projects', empty: !projects.length },
    '/stories': { label: 'Stories', empty: !stories.length },
    '/blog': { label: 'Stories', canonical: '/stories', noindex: true },
    '/contact': { label: 'Contact', description: 'Contact ' + name + ' about a role or a project.' },
    '/lab/wwwzard': { label: 'Wwwzard Lab', noindex: true }
  };
  let page = pages[path];
  if (!page && path.startsWith('/projects/')) {
    const project = projects.find(row => '/projects/' + row.slug === path);
    if (project) page = { label: project.name, description: project.tagline || project.shortDescription };
  }
  if (!page && path.startsWith('/stories/')) {
    const story = stories.find(row => '/stories/' + row.slug === path);
    if (story) page = { label: story.title, description: story.summary, type: 'article' };
  }
  if (!page) page = { label: 'Page not found', noindex: true, canonical: '/' };
  return {
    title: page.title || page.label + ' | ' + name,
    description: page.description || profile.summary || profile.homeIntroduction,
    canonical: page.canonical || path,
    type: page.type || 'website',
    noindex: Boolean(page.noindex || page.empty)
  };
}
