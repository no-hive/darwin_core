import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const script = resolve('scripts/update-changelog.mjs');
const initial = readFileSync('docs/changelog.mdx', 'utf8');

test('records releases in their module, preserves history and rejects invalid notes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'changelog-'));
  try {
    mkdirSync(join(dir, 'docs'));
    const page = join(dir, 'docs/changelog.mdx');
    const event = join(dir, 'event.json');
    const readme = join(dir, 'README.md');
    writeFileSync(readme, 'latest%20version-00.00.00-lightgrey');
    writeFileSync(page, initial);
    const run = (tag, body = '- Added <feature> & support') => {
      writeFileSync(event, JSON.stringify({ release: { tag_name: tag, body, published_at: '2026-12-06T12:00:00Z', draft: false, prerelease: false } }));
      return spawnSync(process.execPath, [script], { cwd: dir, env: { ...process.env, GITHUB_EVENT_PATH: event }, encoding: 'utf8' });
    };
    assert.equal(run('app/v1.0.0').status, 0);
    const badges = readFileSync(readme, 'utf8');
    assert.equal(badges, 'latest%20version-00.00.00-lightgrey');
    const first = readFileSync(page, 'utf8');
    assert.match(first, /## v1\.0\.0 — 2026-12-06\n\n- Added &lt;feature&gt; &amp; support/);
    assert.equal(run('app/v1.0.0').status, 0);
    assert.equal(readFileSync(page, 'utf8'), first);
    assert.equal(run('app/v1.1.0', '- Improved search').status, 0);
    assert.equal(run('main-protocol/v1.0.0', '- Added records').status, 0);
    assert.equal(run('subgraph/v0.1.0', '- Added index').status, 0);
    assert.equal(run('sdk/v0.1.0', '- Added client').status, 0);
    assert.equal(readFileSync(readme, 'utf8'), badges);
    assert.equal(run('repo/v1.2.3').status, 0);
    assert.equal(run('repo/v0.9.9').status, 0);
    assert.equal(readFileSync(readme, 'utf8'), 'latest%20version-01.02.03-blue');
    const result = readFileSync(page, 'utf8');
    assert.ok(result.indexOf('release:app/v1.1.0') < result.indexOf('release:app/v1.0.0'));
    assert.match(result, /<Tab title="SDK">\n<!-- release:sdk\/v0\.1\.0 -->/);
    assert.match(result, /<Tab title="Subgraph">\n<!-- release:subgraph\/v0\.1\.0 -->/);
    assert.match(result, /<Tab title="Main Protocol">\n<!-- release:main-protocol\/v1\.0\.0 -->/);
    assert.notEqual(run('app/v2.0.0', '## Notes\n- Invalid').status, 0);
    assert.notEqual(run('unknown/v1.0.0').status, 0);
    assert.equal(readFileSync(page, 'utf8'), result);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
