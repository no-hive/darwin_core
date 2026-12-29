import {PROJECT_LINKS as links} from './site.mjs';

export const REDIRECTS = Object.freeze({
  '/':'/en/', '/developers/':'/en/developers/',
  '/app/':'/en/app/intro/', '/en/app/':'/en/app/intro/', '/es/app/':'/en/app/intro/',
  '/concept/':'/en/about/',
  '/en/concept/':'/en/about/',
  '/es/concept/':'/en/about/',
  '/future/':'/en/vision/',
  '/en/future/':'/en/vision/',
  '/es/future/':'/en/vision/',
  '/community/':'/en/about/',
  '/en/community/':'/en/about/',
  '/es/community/':'/en/about/',
  '/brand-assets/':'/en/about/',
  '/en/brand-assets/':'/en/about/',
  '/es/brand-assets/':'/en/about/',
  '/docs/':links.docs + '/', '/github/':links.repository,
  '/api/':links.apiGuide, '/sdk/':links.sdkGuide,
  '/en/api/':links.apiGuide, '/en/sdk/':links.sdkGuide
});
