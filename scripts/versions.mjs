import {modules, parseSubject} from './commit-policy.mjs';
export {modules} from './commit-policy.mjs';

// Ordered by impact so a batch of commits produces a single bump.
const levels = ['patch', 'minor', 'major'];

export function impact(message) {
  const parsed = parseSubject(message.split('\n')[0]);
  if (!parsed) return;
  const {type, scope, breaking, description} = parsed;
  let level;
  if (breaking || /^BREAKING[ -]CHANGE: /m.test(message)) level = 'major';
  else if (type === 'feat') level = 'minor';
  else if (['fix', 'perf', 'revert'].includes(type)) level = 'patch';
  else return;
  return {scope, level, description};
}

export function nextVersion(current, changes) {
  if (!changes.length) return current;
  const level = levels[Math.max(...changes.map(change => levels.indexOf(change.level)))];
  const [major, minor, patch] = current.split('.').map(Number);
  if (level === 'major') return `${major + 1}.0.0`;
  if (level === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

export function displayVersion(version) {
  return version.split('.').map(part => part.padStart(2, '0')).join('.');
}
