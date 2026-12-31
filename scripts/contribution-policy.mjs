export function validateContribution({base,head,sameRepository,files}) {
  const release = sameRepository && /^changelog\/(versions|release-\d+)$/.test(head);
  if (!['main','staging'].includes(base)) throw Error('Contributor PRs must target staging.');
  if (base === 'main' && !(sameRepository && head === 'staging') && !release)
    throw Error('Production PRs must come from staging; changelog automation is the documented exception.');
  if (release && files.some(p => !['.github/versions.json','README.md','docs/changelog.mdx'].includes(p)))
    throw Error('Release PRs may change only the version manifest, README and changelog.');
  if (!release && files.includes('.github/versions.json'))
    throw Error('Version manifests belong in automated release PRs only.');
}
