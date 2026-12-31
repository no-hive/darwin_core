import {test} from 'node:test';
import assert from 'node:assert/strict';
import {releaseScope} from './legacy-release-scopes.mjs';
test('only the two historical release commits get scope aliases',()=>{
  assert.equal(releaseScope('ed2f212cc77ee2a58766ee3b90b116b0f59c41b0','release'),'repo');
  assert.equal(releaseScope('daf1162608cfc2da00dd04f9399a144be8bb9b76','release'),'repo');
  assert.equal(releaseScope('new-commit','release'),'release');
  assert.equal(releaseScope('ed2f212cc77ee2a58766ee3b90b116b0f59c41b0','app'),'app');
});
