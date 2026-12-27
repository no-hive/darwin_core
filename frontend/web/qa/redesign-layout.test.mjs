import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPageLayout } from '../src/redesign/layout.mjs';
import { renderHeader, renderFooter } from '../src/layouts/chrome.mjs';

const replacement = { renderHeader: () => 'new header', renderFooter: () => 'new footer' };
test('legacy pages retain byte-identical chrome even when new chrome is supplied', () => {
  for (const route of ['app/', 'app/profile/', 'concept/', 'future/', 'community/', 'brand-assets/', 'tools/date-normalizer/']) {
    const actual = selectPageLayout('en', route, ['en'], replacement);
    assert.equal(actual.redesigned, false);
    assert.equal(actual.header, renderHeader('en', route, ['en']));
    assert.equal(actual.footer, renderFooter('en'));
  }
});
test('English informational routes can receive independent chrome', () => {
  for (const route of ['', 'vision/', 'about/', 'data-tools/', 'blog/', 'support/']) {
    assert.deepEqual(selectPageLayout('en', route, ['en'], replacement), {
      redesigned: true, header: 'new header', footer: 'new footer'
    });
  }
});
test('without new chrome the existing output remains unchanged', () => {
  assert.equal(selectPageLayout('en', 'blog/', ['en']).header, renderHeader('en', 'blog/', ['en']));
});
