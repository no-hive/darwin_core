import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {parseHTML} from 'linkedom';
import {PROTOTYPE} from '../src/content/prototype.mjs';
import worker from '../src/worker.mjs';
import {ASSETS} from './serve.mjs';
await build({stdin:{contents:"export {createLocalRepository} from './../app/src/repository';export {feedEvents} from './../app/src/feed';",resolveDir:process.cwd(),loader:'tsx'},nodePaths:[path.resolve('node_modules')],bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',outfile:'.migration/qa-app-activity.mjs',logLevel:'silent'});
const {createLocalRepository,feedEvents}=await import('../.migration/qa-app-activity.mjs');

test('app introduction redirects and navigation are consistent',async()=>{
 for(const route of ['/app/','/en/app/']){const response=await worker.fetch(new Request('https://example.test'+route),{ASSETS});assert.equal(response.status,302);assert.equal(new URL(response.headers.get('location')).pathname,'/en/app/intro/');}
 const {document}=parseHTML(await readFile('dist/en/app/intro/index.html','utf8'));
 assert.match(document.querySelector('main').textContent,/Introduction/);
 const profile=parseHTML(await readFile('dist/en/app/profile/index.html','utf8')).document;
 for(const label of ['Observations','Votings','Verifications'])assert(profile.querySelector('.profile-activity-tabs').textContent.includes(label),label);
 assert(!profile.querySelector('.profile-activity-counts'));
 assert(!profile.querySelector('.profile-summary-radar'));
 const feed=parseHTML(await readFile('dist/en/app/feed/index.html','utf8')).document;
 const kinds=new Set([...feed.querySelectorAll('.main-activity-record')].map(node=>node.getAttribute('data-event')));
 assert([...kinds].every(kind=>['news','voting','finding','verification'].includes(kind)));

 assert.deepEqual([...document.querySelectorAll('.app-direct-nav a')].map(a=>a.textContent.trim()),['Intro','Search','Feed','Groups','New observation +']);
 for(const name of ['Intro','Search','Feed','Groups','New observation','Docs','My profile','Data Tools'])assert([...document.querySelectorAll('.redesign-footer a')].some(a=>a.textContent.includes(name)),name);
});

test('sample research is removed and activity derives from recorded actions',()=>{
 assert.deepEqual(PROTOTYPE.research,[]);assert(PROTOTYPE.records.every(r=>r.researchIds.length===0));
 const repository=createLocalRepository(PROTOTYPE,'en'),app=repository.model;
 assert.equal(app.search({categories:['research']}).length,0);
 const events=feedEvents(app,[]);assert(events.some(e=>e.type==='verification'));assert(events.some(e=>e.type==='finding'));assert(events.some(e=>e.type==='voting'));assert(events.some(e=>e.type==='news'));
 const record=app.records().find(r=>r.id==='reef-coral');
 assert(!app.journal.verification(record).confirmations.includes('alan-li'));
 repository.previewVerification(record.id,'optimistic');repository.confirmFinding(record.id);
 assert(app.journal.verification(record).confirmations.includes('alan-li'));
});
