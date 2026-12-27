import { isRedesignedInformationRoute } from './scope.mjs';

import { renderHeader, renderFooter } from '../layouts/chrome.mjs';

// The new informational chrome is injected independently of the legacy app.
// Until the approved design assets are available, preserve existing output.
export function selectPageLayout(locale, route, availableLocales, informationChrome) {
  const redesigned = locale === 'en' && isRedesignedInformationRoute(route);
  const chrome = redesigned && informationChrome
    ? informationChrome
    : { renderHeader, renderFooter };
  return {
    redesigned,
    header: chrome.renderHeader(locale, route, availableLocales),
    footer: chrome.renderFooter(locale, route)
  };
}
