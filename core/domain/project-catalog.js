// Career currently publishes status labels, not a separate product flag.
const categories = [
  { id: 'featured', label: 'Featured', matches: project => !project.inventoryOnly },
  { id: 'products', label: 'Products', matches: project => /\b(product|live|working|active)\b/i.test(project.status || '') },
  { id: 'opensource', label: 'Open source', matches: project => Boolean(project.repo) },
  { id: 'all', label: 'All', matches: () => true }
];

export function projectCatalog(projects) {
  const options = categories.map(category => ({
    ...category, count: projects.filter(category.matches).length
  })).filter(option => option.count > 0);
  const featured = options.find(option => option.id === 'featured');
  return {
    options,
    initial: featured ? 'featured' : 'all',
    results(filter, query) {
      const category = options.find(option => option.id === filter);
      const needle = query.trim().toLowerCase();
      return projects.filter(project => {
        if (!category?.matches(project)) return false;
        return !needle || [project.name, project.tagline, project.shortDescription, project.status,
          project.language, ...(project.techStack || [])].join(' ').toLowerCase().includes(needle);
      });
    }
  };
}
