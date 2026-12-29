import {SITE} from './config/site.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';

for (const lang of SITE.locales) for (const page of ['intro/', 'feed/', 'profile/', 'records/', 'groups/', 'search/']) {
  const route=`/${lang}/app/${page}`;
  const {document}=parseHTML(fs.readFileSync(`dist${route}index.html`,'utf8'));
  const header=document.querySelector('body > header.redesign-header');
  const footer=document.querySelector('body > footer.redesign-footer');
  assert(header && footer, `Shared shell: ${route}`);
  assert(!document.querySelector('.site-nav, .redesign-header .panel, .lang-dropdown'), `No legacy navigation or language selector: ${route}`);
  for (const path of ['app/intro/', 'app/feed/', 'app/search/', 'app/groups/', 'app/records/new/', 'app/profile/'])
    assert(header.querySelector(`a[href="/${lang}/${path}"]`), `App link ${path}: ${route}`);
  assert(header.querySelector('.app-connect') && header.querySelector('.app-disconnect'));
}
console.log('OK: shared App shell and direct navigation.');
