import { readFileSync, writeFileSync } from 'node:fs';

import { modules, displayVersion } from './versions.mjs';

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const release = event.release;
if (!release || release.draft || release.prerelease) throw new Error('A published, non-prerelease GitHub Release is required.');
const match = release.tag_name?.match(/^([a-z-]+)\/v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
if (!match || !modules.has(match[1])) throw new Error('Invalid release tag. Use <module>/vMAJOR.MINOR.PATCH with a supported module.');
const [, module, major, minor, patch] = match;
const date = release.published_at?.slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) throw new Error('Release publication date is missing.');
const lines = (release.body ?? '').trim().split(/\r?\n/).filter(line => line.trim());
if (!lines.length || lines.some(line => !/^-\s+\S/.test(line))) {
  throw new Error('Release notes must contain one or more plain-text bullet points beginning with "- ".');
}
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('{', '&#123;').replaceAll('}', '&#125;').replaceAll('[', '&#91;').replaceAll(']', '&#93;')
  .replaceAll('*', '&#42;').replaceAll('_', '&#95;').replaceAll('`', '&#96;').replaceAll('|', '&#124;');
const version = `v${major}.${minor}.${patch}`;
const marker = `{/* release:${module}/${version} */}`;
const path = 'docs/changelog.mdx';
let content = readFileSync(path, 'utf8');
if (content.includes(marker)) {
  console.log(`Release ${module}/${version} already recorded.`);
} else {
  const anchor = '{/* releases */}\n';
  if (!content.includes(anchor)) throw new Error('Missing releases anchor.');
  const entry = `${marker}\n## ${modules.get(module)} ${version} — ${date}\n\n${lines.map(line => `- ${escape(line.replace(/^-\s+/, ''))}`).join('\n')}\n\n`;
  content = content.replace(anchor, anchor + entry).replace('No releases yet.\n', '');
  writeFileSync(path, content);
  console.log(`Added ${module}/${version}.`);
}

// Keep the project source-version badge aligned with approved project releases.
if (module === 'repo') {
  const readme = readFileSync('README.md', 'utf8');
  const badge = /source%20version-(\d+\.\d+\.\d+)-(lightgrey|blue|[a-f\d]{6})/i;
  const match = readme.match(badge);
  const current = match?.[1];
  if (!current) throw new Error('Missing project version badge');
  const previous = current.split('.').map(BigInt);
  const delta = [major, minor, patch].map((part, i) => BigInt(part) - previous[i]);
  if (delta.find(value => value !== 0n) > 0n) {
    const color = match[2].toLowerCase() === 'lightgrey' ? 'blue' : match[2];
    const updated = readme.replace(badge, `source%20version-${displayVersion(version.slice(1))}-${color}`);
    writeFileSync('README.md', updated);
  }
}
