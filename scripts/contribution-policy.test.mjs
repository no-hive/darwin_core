import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateContribution} from './contribution-policy.mjs';
test('contributors use staging and production preserves the release boundary',()=>{
  const check = overrides => validateContribution({base:'staging',head:'fix/search',sameRepository:false,files:['frontend/app/src/SearchWorkspace.tsx'],...overrides});
  assert.doesNotThrow(()=>check({}));
  assert.throws(()=>check({base:'main'}));
  assert.doesNotThrow(()=>check({base:'main',head:'staging',sameRepository:true}));
  assert.throws(()=>check({base:'main',head:'staging'}));
  assert.throws(()=>check({files:['.github/versions.json']}));
});
test('automated release branches cannot smuggle application changes',()=>{
  const release={base:'main',head:'changelog/versions',sameRepository:true,files:['.github/versions.json','docs/changelog.mdx','README.md']};
  assert.doesNotThrow(()=>validateContribution(release));
  assert.throws(()=>validateContribution({...release,files:[...release.files,'frontend/web/src/worker.mjs']}));
  assert.throws(()=>validateContribution({...release,sameRepository:false}));
});
