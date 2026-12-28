import { readdirSync } from 'node:fs';
import { ROOT } from './artifacts.mjs';
import { SITE } from '../src/config/site.mjs';

// Include noindex App pages in browser coverage.
export const routes = readdirSync(ROOT + '/dist', {recursive:true})
  .filter(file => /^(en|es)\/(?:.+\/)?index\.html$/.test(file))
  .map(file => '/' + file.slice(0,-10)).sort();
if (!routes.length || new Set(routes).size !== routes.length) throw Error('Invalid QA route inventory');
export const locales = SITE.locales;
export const viewports = [
  { name: 'desktop', width: 1440, height: 1000, touch: false },
  { name: 'tablet', width: 820, height: 1180, touch: true },
  { name: 'mobile', width: 390, height: 844, touch: true },
  { name: 'touch-landscape', width: 844, height: 390, touch: true }
];
