import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { impact, nextVersion, modules } from './versions.mjs';
import {releaseScope} from './legacy-release-scopes.mjs';

const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim();
const file = '.github/versions.json';
const state = JSON.parse(readFileSync(file));
const head = git('rev-parse', 'HEAD');
const changes = new Map();
const log = git('log', '--no-merges', '--reverse', '--format=%H%x00%B%x00', state.through + '..HEAD').split('\0');
for (let i=0; i+1<log.length; i+=2) {
  const sha = log[i].trim(), message = log[i+1].trim();
  const change = impact(message);
  if (change) change.scope = releaseScope(sha,change.scope);
  if (!change) continue;
  if (!modules.has(change.scope)) throw new Error('Unknown release scope ' + change.scope);
  for (const name of new Set([change.scope, 'repo'])) {
    if (!changes.has(name)) changes.set(name, []);
    changes.get(name).push(change);
  }
}
if (!changes.size) {
  console.log('No version changes.');
  process.exit(0);
}
state.through = head;
state.releases = [];
for (const [name, entries] of changes) {
  const latest = git('tag', '--list', name + '/v*', '--sort=-version:refname')
    .split('\n').find(tag => /\/v\d+\.\d+\.\d+$/.test(tag));
  const current = latest?.split('/v')[1] ?? state.versions[name] ?? '0.0.0';
  const version = nextVersion(current, entries);
  state.versions[name] = version;
  const tag_name = name + '/v' + version;
  const body = entries.map(entry => '- ' + (name === 'repo' ? entry.scope + ' — ' : '') + entry.description).join('\n');
  state.releases.push({tag_name, body});
  console.log(tag_name);
}
writeFileSync(file, JSON.stringify(state, null, 2) + '\n');

// Use the same escaping, validation and badge logic as manual GitHub releases.
const dir = mkdtempSync(join(tmpdir(), 'release-notes-'));
const event = join(dir, 'event.json');
process.on('exit', () => rmSync(dir, {recursive:true, force:true}));
for (const release of state.releases) {
  writeFileSync(event, JSON.stringify({release: {...release, published_at: new Date().toISOString()}}));
  execFileSync(process.execPath, ['scripts/update-changelog.mjs'], {
    env: {...process.env, GITHUB_EVENT_PATH: event}, stdio: 'inherit'
  });
}
