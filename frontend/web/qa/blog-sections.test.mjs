import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseHTML} from 'linkedom';
import {prepareBlog} from '../src/layouts/blog.mjs';
import {localizedArticles} from '../src/content/article-catalog.mjs';

test('published articles appear once in the intended blog sections', () => {
  const {document} = parseHTML(readFileSync('src/site/blog/index.html', 'utf8'));
  const catalog = localizedArticles('en');
  prepareBlog(document, catalog, 'en');
  const sections = [...document.querySelectorAll('.blog-section')];
  assert.deepEqual(sections.map(section => section.querySelector('h2').textContent), ['Open Science', 'Biodiversity', 'Data Guides']);
  const slugs = section => [...section.querySelectorAll('.story-row')].map(row => row.dataset.url.split('/').filter(Boolean).at(-1)).sort();
  const expected = [
    ['biodiversity-data-commons-desci', 'ipfs-research-data-persistence', 'research-contributor-credit-beyond-authorship', 'what-is-desci-decentralized-science'].sort(),
    ['citizen-science-biodiversity-data', 'darwin-core-occurrence-event-taxon', 'darwin-core-vs-gbif', 'what-is-darwin-core-standard'].sort(),
    ['biodiversity-data-deduplication', 'darwin-core-event-date-format', 'prepare-biodiversity-csv-darwin-core'].sort(),
  ];
  sections.forEach((section, index) => expected[index].forEach(slug => assert(slugs(section).includes(slug), `${slug} in ${index}`)));
  const allSlugs = sections.flatMap(slugs);
  assert.equal(new Set(allSlugs).size, allSlugs.length);
  assert.equal(document.querySelector('#featured-preview').getAttribute('href'), document.querySelector('.story-row').dataset.url);
});
