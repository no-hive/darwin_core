import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {releasePlan} from './release-plan.mjs';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const file='.github/versions.json',state=JSON.parse(readFileSync(file)),head=git('rev-parse','HEAD');
const messages=state.initial===true?[]:git('log','--no-merges','--reverse','--format=%B%x00',state.through+'..HEAD').split('\0');
const next=releasePlan(state,head,messages);
if(!next){console.log('No version changes.');process.exit(0);}
writeFileSync(file,JSON.stringify(next,null,2)+'\n');
const dir=mkdtempSync(join(tmpdir(),'release-notes-')),event=join(dir,'event.json');
try{
  for(const release of next.releases){
    writeFileSync(event,JSON.stringify({release:{...release,published_at:new Date().toISOString()}}));
    execFileSync(process.execPath,['scripts/update-changelog.mjs'],{env:{...process.env,GITHUB_EVENT_PATH:event},stdio:'inherit'});
  }
}finally{rmSync(dir,{recursive:true,force:true});}
