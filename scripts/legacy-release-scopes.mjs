const aliases = new Map([
  ['ed2f212cc77ee2a58766ee3b90b116b0f59c41b0','repo'],
  ['daf1162608cfc2da00dd04f9399a144be8bb9b76','repo'],
]);
export function releaseScope(sha,scope) {
  return scope === 'release' && aliases.has(sha) ? aliases.get(sha) : scope;
}
