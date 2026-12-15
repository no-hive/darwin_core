import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('prepares a single batch across modules and ignores the release commit', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'versions-'));
  t.after(() => rmSync(cwd, {recursive:true, force:true}));
  const git = (...args) => execFileSync('git', args, {cwd, encoding:'utf8'}).trim();
  const run = () => execFileSync(process.execPath, ['scripts/prepare-versions.mjs'], {
    cwd, env: {...process.env, RUNNER_TEMP:cwd}
  });
  for (const dir of ['.github', 'scripts', 'docs']) mkdirSync(join(cwd, dir));
  for (const file of ['scripts/versions.mjs', 'scripts/update-changelog.mjs', 'scripts/prepare-versions.mjs'])
    copyFileSync(file, join(cwd, file));
  writeFileSync(join(cwd,'README.md'), 'latest%20version-00.00.00-lightgrey');
  writeFileSync(join(cwd,'docs/changelog.mdx'), ['App','SDK','Repository'].map(name =>
    `<Tab title="${name}">\nNo releases yet.\n</Tab>`).join('\n'));
  git('init', '-q');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.org');
  const commit = message => git('commit','-qm',message,'--allow-empty');
  commit('feat(repo)!: historical change');
  const manifest = join(cwd, '.github/versions.json');
  writeFileSync(manifest, JSON.stringify({through:git('rev-parse','HEAD'), versions:{}}));
  git('tag','sdk/v1.2.3');
  commit('feat(app): add groups');
  commit('fix(sdk): correct output');
  commit('fix(app): correct profile');
  run();
  const result = readFileSync(manifest,'utf8');
  assert.deepEqual(JSON.parse(result).versions, {app:'0.1.0',sdk:'1.2.4',repo:'0.1.0'});
  assert.equal(readFileSync(join(cwd,'README.md'),'utf8'), 'latest%20version-00.01.00-blue');
  assert.match(readFileSync(join(cwd,'docs/changelog.mdx'),'utf8'), /release:sdk\/v1.2.4/);
  git('add', '.github/versions.json');
  commit('chore(repo): prepare releases');
  run();
  assert.equal(readFileSync(manifest,'utf8'), result);
});
