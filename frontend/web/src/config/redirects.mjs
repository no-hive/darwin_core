import {PROJECT_LINKS as links} from './site.mjs';

export const REDIRECTS = Object.freeze({
  '/':'/en/concept/', '/en/':'/en/concept/', '/developers/':'/en/developers/',
  '/docs/':links.docs + '/', '/github/':links.repository,
  '/api/':links.apiGuide, '/sdk/':links.sdkGuide,
  '/en/api/':links.apiGuide, '/en/sdk/':links.sdkGuide
});
