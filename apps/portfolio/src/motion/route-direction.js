export const menuOrder = ['/', '/projects', '/stories', '/contact'];
const section = path => menuOrder.findIndex(base => base === '/' ? path === '/' : path === base || path.startsWith(base + '/'));
export function routeDirection(from, to) {
  if (!from || !to || from === to) return 0;
  const a = section(from), b = section(to);
  if (a >= 0 && b >= 0 && a !== b) return b > a ? -1 : 1;
  if (to.startsWith(from.replace(/\/$/, '') + '/')) return -1;
  if (from.startsWith(to.replace(/\/$/, '') + '/')) return 1;
  return -1;
}