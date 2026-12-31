import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {validateContribution} from './contribution-policy.mjs';
if (process.env.GITHUB_EVENT_NAME !== 'pull_request') process.exit(0);
const {pull_request:pr,repository} = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
const sameRepository = pr.head.repo?.full_name === repository.full_name;
const files = execFileSync('git',['diff','--name-only',`${pr.base.sha}...${pr.head.sha}`],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
validateContribution({base:pr.base.ref,head:pr.head.ref,sameRepository,files});
console.log('Contribution target and release paths are valid.');
