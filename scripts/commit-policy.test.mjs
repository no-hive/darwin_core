import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateMessage} from './commit-policy.mjs';
import {impact} from './versions.mjs';
test('hook and release parser use the same scoped subject',()=>{
  assert.equal(validateMessage('fix(repo): repair release automation').scope,'repo');
  assert.equal(impact('feat(app)!: change API\n\nMigration: update clients.').level,'major');
  for(const message of ['fix(release): unsupported scope','oops','unknown(web): title','fix(web): '+ 'x'.repeat(80)])
    assert.throws(()=>validateMessage(message));
});
