import {test} from 'node:test';
import assert from 'node:assert/strict';
import {releasePlan} from './release-plan.mjs';
test('first release establishes v1 without reading earlier commits',()=>{
 const next=releasePlan({initial:true,versions:{},through:'baseline'},'release');
 assert.equal(next.initial,false);assert.equal(next.versions.sdk,'1.0.0');
 assert.deepEqual(next.releases,[{tag_name:'repo/v1.0.0',body:'- Initial project release.'}]);
 assert.equal(next.through,'release');
});
test('published v1 modules follow semantic versioning once per batch',()=>{
 const state={initial:false,versions:{repo:'1.0.0',app:'1.0.0',sdk:'1.0.0'},through:'start'};
 const next=releasePlan(state,'head',['feat(app): add groups','fix(sdk): validate records','fix(app): improve search']);
 assert.deepEqual(next.versions,{repo:'1.1.0',app:'1.1.0',sdk:'1.0.1'});
 assert.equal(releasePlan(state,'head',['chore(repo): prepare releases']),null);
 assert.throws(()=>releasePlan(state,'head',['fix(unknown): change code']));
});
