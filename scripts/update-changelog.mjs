import { readFileSync, writeFileSync } from 'node:fs';

const modules = new Map([
  ['web', 'Web'], ['app', 'App'], ['tools', 'Tools'], ['studio', 'Studio'],
  ['main-protocol', 'Main Protocol'], ['score-as-a-service', 'Score as a Service'],
  ['darwin-score-module', 'Darwin Score Module'], ['agora-governor-fork', 'Agora Governor Fork'],
  ['integration', 'Integration'], ['subgraph', 'Subgraph'], ['sdk', 'SDK'], ['docs', 'Docs'], ['packages', 'Packages'], ['repo', 'Repository'],
]);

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
const marker = `<!-- release:${module}/${version} -->`;
const path = 'docs/changelog.mdx';
let content = readFileSync(path, 'utf8');
if (content.includes(marker)) {
  console.log(`Release ${module}/${version} already recorded.`);
} else {
  const tab = `<Tab title="${modules.get(module)}">\n`;
  if (!content.includes(tab)) throw new Error(`Missing tab for ${module}.`);
  const entry = `${marker}\n## ${version} — ${date}\n\n${lines.map(line => `- ${escape(line.replace(/^-\s+/, ''))}`).join('\n')}\n\n`;
  content = content.replace(tab, tab + entry).replace(`${tab}${entry}No releases yet.\n`, tab + entry);
  writeFileSync(path, content);
  console.log(`Added ${module}/${version}.`);
}

// Once a stable release exists, Shields can follow subsequent releases by date.
const readme = readFileSync('README.md', 'utf8');
const updated = readme.replace(
  'https://img.shields.io/badge/latest%20version-unreleased-lightgrey?style=flat',
  'https://img.shields.io/github/v/release/no-hive/darwin_core?label=latest%20version&sort=date&style=flat'
);
if (updated !== readme) writeFileSync('README.md', updated);
