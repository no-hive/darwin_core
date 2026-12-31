import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseHTML } from 'linkedom';
import { routes } from './routes.mjs';

test('public routes and App share the site shell', async () => {
  const home = parseHTML(await readFile('dist/en/index.html', 'utf8')).document;
  const publicHeader = home.querySelector('.redesign-header').outerHTML;
  const publicFooter = home.querySelector('.redesign-footer').outerHTML;
  assert.equal(home.querySelector('.redesign-footer .footer-bottom span:last-child').textContent, '2027');
  for (const route of routes) {
    const { document } = parseHTML(await readFile(`dist${route}index.html`, 'utf8'));
    if (/^\/(en|es)\/app\//.test(route)) {
      assert(document.querySelector('body > .redesign-header .app-direct-nav'), route);
      assert(!document.querySelector('.site-nav, .redesign-header .panel'), route);
      const footer = document.querySelector('.redesign-footer');
      const reference = home.querySelector('.redesign-footer');
      for (let index = 1; index <= 3; index++) assert.equal(footer.querySelector(`.footer-columns > div:nth-child(${index})`).outerHTML, reference.querySelector(`.footer-columns > div:nth-child(${index})`).outerHTML, route);
      assert.equal(footer.querySelector('.footer-bottom').outerHTML, reference.querySelector('.footer-bottom').outerHTML, route);
      for (const label of ['Intro','Search','Feed','Groups','New observation','Docs','My profile','Data Tools']) assert([...footer.querySelectorAll('.footer-columns > div:last-child a')].some(link => link.textContent.includes(label)), `${route}: ${label}`);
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

test('developer navigation points to the corresponding documentation pages', async () => {
  const home = parseHTML(await readFile('dist/en/index.html', 'utf8')).document;
  const docs = JSON.parse(await readFile('../../docs/docs.json', 'utf8'));
  const pages = new Set(docs.navigation.groups.flatMap(group => group.pages));
  const expected = new Map([
    ['TypeScript SDK', '/sdk'],
    ['API Reference', '/api-reference'],
    
    ['Full Documentation', '/'],
    ['Documentation', '/'],
  ]);
  for (const link of home.querySelectorAll('#panel-developers a, .redesign-footer .footer-columns > div:nth-child(3) a')) {
    const expectedPath = expected.get(link.textContent.trim());
    if (expectedPath === undefined) continue;
    const url = new URL(link.href);
    assert.equal(url.origin, 'https://darwin-core.mintlify.site');
    assert.equal(url.pathname, expectedPath);
    assert(pages.has(expectedPath === '/' ? 'index' : expectedPath.slice(1)), expectedPath);
    assert.equal(link.getAttribute('target'), '_blank');
    assert.match(link.getAttribute('rel'), /noopener/);
  }
  for (const link of home.querySelectorAll('#panel-developers a, .redesign-footer .footer-columns > div:nth-child(3) a')) {
    if (link.textContent.trim() !== 'Contribute') continue;
    assert.equal(link.href, 'https://github.com/no-hive/darwin_core/blob/main/CONTRIBUTING.md');
    assert.equal(link.getAttribute('target'), '_blank');
    assert.match(link.getAttribute('rel'), /noopener/);
  }
  for (const name of [...expected.keys(), 'Contribute']) {
    assert([...home.querySelectorAll('#panel-developers a, .redesign-footer a')].some(link => link.textContent.trim() === name), name);
  }
});
