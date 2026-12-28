import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseHTML } from 'linkedom';
import { routes } from './routes.mjs';

test('public routes share the new shell and App retains its own', async () => {
  const home = parseHTML(await readFile('dist/en/index.html', 'utf8')).document;
  const publicHeader = home.querySelector('.redesign-header').outerHTML;
  const publicFooter = home.querySelector('.redesign-footer').outerHTML;
  assert.equal(home.querySelector('.redesign-footer .footer-bottom span:last-child').textContent, '2027');
  for (const route of routes) {
    const { document } = parseHTML(await readFile(`dist${route}index.html`, 'utf8'));
    if (/^\/(en|es)\/app\//.test(route)) {
      assert(document.querySelector('body > .app-header'), route);
      assert(!document.querySelector('.redesign-header'), route);
    } else {
      assert.equal(document.querySelector('.redesign-header').outerHTML, publicHeader, route);
      assert.equal(document.querySelector('.redesign-footer').outerHTML, publicFooter, route);
      assert(!document.querySelector('body > .site-footer'), route);
      if (/^\/(en|es)\/blog\//.test(route)) {
        assert(document.querySelector('link[href="/assets/redesign/blog.css"]'), route);
        assert(!document.querySelector('link[href^="/style.css"]'), route);
      }
    }
  }
});
