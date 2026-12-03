import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PROTOTYPE} from '../src/content/prototype.mjs';
import {createPrototype} from '../src/site/app/prototype-core.mjs';
import {shortFindingId,profileHandle} from '../src/site/app/public-identifiers.mjs';
test('preview IDs are stable, hexadecimal and unique for current findings',()=>{const ids=PROTOTYPE.records.map(r=>shortFindingId(r.id));assert.equal(new Set(ids).size,ids.length);for(const id of ids){assert.match(id,/^[0-9a-f]{4}-[0-9a-f]{4}$/);assert.equal(shortFindingId(id),id);}});
test('record URLs use public IDs while internal records keep original identifiers',()=>{const app=createPrototype(PROTOTYPE);for(const r of app.records()){assert.ok(PROTOTYPE.records.some(seed=>seed.id===r.id));assert.equal(app.link('records',r.id),`/en/app/records/${shortFindingId(r.id)}/`);}});
test('profile handle URLs resolve to canonical profiles without the old suffix',()=>{const app=createPrototype(PROTOTYPE);for(const p of app.profiles()){assert.equal(app.profile(profileHandle(p)).key,p.key);assert.equal(app.profile(p.key).key,p.key);assert.ok(!app.link('profiles',p.key).includes('.ath'));}});

test('short finding ID can be searched directly',()=>{const app=createPrototype(PROTOTYPE);for(const r of app.records())assert.ok(app.search({q:shortFindingId(r.id),categories:['records']}).some(item=>item.entityId===r.id));});
test('new local findings use an existing static viewer route for reloads and new tabs',()=>{const app=createPrototype(PROTOTYPE),id='local-preview-finding';assert.equal(app.link('records',id),`/en/app/records/view/?record=${shortFindingId(id)}`);});
