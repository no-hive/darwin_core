export const types = ['feat','fix','docs','style','refactor','perf','test','build','ci','chore','revert'];
export const modules = new Map([
  ['web','Web'], ['app','App'], ['tools','Tools'], ['studio','Studio'],
  ['main-protocol','Main Protocol'], ['score-as-a-service','Score as a Service'],
  ['darwin-score-module','Darwin Score Module'], ['agora-governor-fork','Agora Governor Fork'],
  ['wallets','Wallets'], ['integration','Integration'], ['subgraph','Subgraph'],
  ['sdk','SDK'], ['docs','Docs'], ['packages','Packages'], ['repo','Repository'],
]);
export function parseSubject(subject) {
  const match = /^([a-z]+)\(([a-z-]+)\)(!)?: (\S.*)$/.exec(subject);
  if (!match) return null;
  return {type:match[1], scope:match[2], breaking:Boolean(match[3]), description:match[4]};
}
export function validateMessage(message) {
  const subject = message.split(/\r?\n/)[0], parsed = parseSubject(subject);
  if (!parsed || !types.includes(parsed.type) || !modules.has(parsed.scope))
    throw Error('Use an allowed type(scope): description; see CONTRIBUTING.md.');
  if ([...subject].length > 72) throw Error('Commit subject exceeds 72 characters.');
  return parsed;
}
