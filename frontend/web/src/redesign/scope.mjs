// Explicit allowlist: application, legacy pages and standalone tools retain their existing chrome.
export function isRedesignedInformationRoute(route) {
  const normalized = route.replace(/^\/+|\/+$/g, '').replace(/^(en|es)(\/|$)/, '');
  return ['', 'vision', 'about', 'data-tools', 'blog', 'support'].includes(normalized);
}
