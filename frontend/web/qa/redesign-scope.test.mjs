import test from 'node:test';
import assert from 'node:assert/strict';
import { isRedesignedInformationRoute } from '../src/redesign/scope.mjs';

test('preserves app and legacy routes in either locale', () => {
  for (const route of ['app/', 'en/app/profile/', 'es/app/groups/', 'concept/', 'future/', 'community/', 'brand-kit/', 'brand-assets/', 'tools/', 'tools/date-normalizer/', 'blog/example/']) {
    assert.equal(isRedesignedInformationRoute(route), false, route);
  }
});

test('recognizes informational routes', () => {
  for (const route of ['', 'en/', 'vision/', 'about/', 'data-tools/', 'blog/', 'support/']) {
    assert.equal(isRedesignedInformationRoute(route), true, route);
  }
});
