import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {validateMessage} from './commit-policy.mjs';
const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim();
if (process.argv[2] === '--message-file') {
  validateMessage(readFileSync(process.argv[3],'utf8'));
} else {
  const [base,head='HEAD'] = process.argv.slice(2);
  if (!base) throw Error('Usage: node scripts/check-commits.mjs BASE [HEAD]');
  // Validate newly introduced commits; old main history predates this policy.
  const baseline = 'f678fff9468d73876d4a87fa5a95bd29cc796c71';
  const commits = git('rev-list','--no-merges',`${base}..${head}`,'--not',baseline).split('\n').filter(Boolean);
  for (const sha of commits) {
    try { validateMessage(git('show','-s','--format=%B',sha)); }
    catch (error) { throw Error(`${sha}: ${error.message}`); }
  }
  console.log(`Validated ${commits.length} new non-merge commits.`);
}
