import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import worker from '../src/worker.mjs';

const origin = 'https://example.test';
const retired = ['concept', 'future', 'community', 'brand-assets'];
const frozen = ['tools', 'tools/date-normalizer', 'tools/csv-to-darwin-core', 'tools/duplicate-finder', 'tools/data-workflow', 'data-tools', 'brand-kit'];
const archivedRoute = /^\/(?:en\/|es\/)?(?:tools|data-tools|brand-assets|brand-kit|concept|future|community)(?:\/|[?#]|$)/;

test('archived pages, assets and links stay out of the public build', async () => {
  const files = await readdir('dist', {recursive:true});
  const normalized = new Set(files);
  for (const locale of ['en', 'es']) {
    for (const route of [...retired, ...frozen]) {
      assert(!normalized.has(`${locale}/${route}/index.html`), `${locale}/${route}`);
      assert(!normalized.has(`${locale}/${route}.md`), `${locale}/${route}.md`);
    }
  }
  assert(!files.some(file => /^assets\/(?:brand-kit\/|(?:workbench|processing-(?:core|worker)|tools-runtime))/.test(file)));
  for (const file of files.filter(name => name.endsWith('.html'))) {
    assert(/^(en|es)\//.test(file), `Unexpected unlocalized HTML: ${file}`);
    const {document} = parseHTML(await readFile('dist/' + file, 'utf8'));
    for (const node of document.querySelectorAll('[href], [src]')) {
      for (const attribute of ['href', 'src']) {
        const value = node.getAttribute(attribute);
        assert(!value || !archivedRoute.test(value), `${file}: ${value}`);
      }
    }
  }
  const sitemap = await readFile('dist/sitemap.xml', 'utf8');
  for (const match of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) {
    assert(!archivedRoute.test(new URL(match[1]).pathname), match[1]);
  }
});

test('old informational routes redirect and frozen tool routes return 404', async () => {
  const target = {concept:'about', future:'vision', community:'about', 'brand-assets':'about'};
  const env = {ASSETS:{fetch:async () => new Response('Not found', {status:404})}};
  for (const locale of ['', 'en/', 'es/']) {
    for (const [old, replacement] of Object.entries(target)) {
      const response = await worker.fetch(new Request(`${origin}/${locale}${old}/`), env);
      assert.equal(response.status, 302);
      assert.equal(response.headers.get('location'), `${origin}/en/${replacement}/`);
    }
    for (const route of frozen) {
      const response = await worker.fetch(new Request(`${origin}/${locale}${route}/`), env);
      assert.equal(response.status, 404, `${locale}${route}`);
    }
  }
});
