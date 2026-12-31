import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {validateMessage} from './commit-policy.mjs';
const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim();
if (process.argv[2] === '--message-file') {
  validateMessage(readFileSync(process.argv[3],'utf8'));
} else {
  const [base,head='HEAD'] = process.argv.slice(2);
  if (!base) throw Error('Usage: node scripts/check-commits.mjs BASE [HEAD]');
  const commits = git('rev-list','--no-merges',`${base}..${head}`).split('\n').filter(Boolean);
  for (const sha of commits) {
    try { validateMessage(git('show','-s','--format=%B',sha)); }
    catch (error) { throw Error(`${sha}: ${error.message}`); }
  }
  console.log(`Validated ${commits.length} new non-merge commits.`);
}
