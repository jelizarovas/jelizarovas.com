import { classifyRouteDirection } from '../../vendor/jel-ui.js';

export const siteSections = [
  { key: '', label: 'Home', to: '/' },
  { key: 'projects', label: 'Projects', to: '/projects' },
  { key: 'stories', label: 'Stories', to: '/stories' },
  { key: 'contact', label: 'Contact', to: '/contact' }
];
export const menuOrder = siteSections.map(section => section.to);

// Posecraft takes the sign of the outgoing page's travel. Secondary pages
// outside the dock still travel forward on entry and back on return home.
export function routeDirection(from, to) {
  const direction = classifyRouteDirection(from, to, { destinations: menuOrder });
  if (!direction) return 0;
  return direction === 'dock-prev' || direction === 'drill-out' || to === '/' ? 1 : -1;
}
