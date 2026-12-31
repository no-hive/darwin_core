import { test } from 'node:test';
import assert from 'node:assert/strict';
import { impact, nextVersion, displayVersion } from './versions.mjs';

test('selects the largest change once and resets lower components', () => {
  const changes = ['fix(app): handle errors', 'perf(app): cache data'].map(impact);
  assert.equal(nextVersion('1.2.9', changes), '1.2.10');
  changes.push(impact('feat(app): add groups'));
  assert.equal(nextVersion('1.2.9', changes), '1.3.0');
  changes.push(impact('refactor(app)!: change response shape'));
  assert.equal(nextVersion('1.2.9', changes), '2.0.0');
  assert.equal(impact('fix(sdk): update API\n\nBREAKING CHANGE: remove field').level, 'major');
  assert.equal(nextVersion('1.2.9', []), '1.2.9');
});

test('uses standard semantic version strings and avoids release loops', () => {
  for (const type of ['chore', 'ci', 'docs', 'test', 'build', 'style', 'refactor'])
    assert.equal(impact(type + '(repo): update versions'), undefined);
  assert.equal(displayVersion('1.0.0'), '1.0.0');
  assert.equal(displayVersion('1.10.123'), '1.10.123');
});
