// Keep application and legacy informational routes on their current layouts.
const preserved = new Set(['concept', 'future', 'community', 'brand-kit']);
export function isRedesignedInformationRoute(route) {
  const segments = route.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (segments[0] === 'en' || segments[0] === 'es') segments.shift();
  if (segments[0] === 'app' || preserved.has(segments[0])) return false;
  return segments.length === 0 || ['vision', 'about', 'data-tools', 'blog', 'donate'].includes(segments[0]);
}
