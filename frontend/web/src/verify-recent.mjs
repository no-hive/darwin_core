import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {parseHTML} from 'linkedom';import {findingNouns} from './lib/wording.mjs';
let count=0;
for(const file of fs.readdirSync('dist',{recursive:true}).filter(file=>/^(en|es)\//.test(file)&&file.endsWith('index.html'))){
 const html=fs.readFileSync(path.join('dist',file),'utf8');if(html.includes('http-equiv="refresh"'))continue;const{document:d}=parseHTML(html);count++;
 const og=d.querySelector('meta[property="og:image"]').content;assert.equal(d.querySelector('meta[name="twitter:image"]').content,og);assert(og.includes('/assets/og/'));const png=fs.readFileSync('dist'+new URL(og).pathname);assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
 assert.equal(d.querySelector('meta[property="og:image:width"]').content,'1200');assert(d.title.endsWith('. Darwin Core Protocol.'));

}
for(const verb of ['Record your observation','You record an endangered species','a black box that records how'])assert.equal(findingNouns(verb),verb);
assert.equal(findingNouns('Your findings and a finding.'),'Your observations and an observation.');
assert.equal(findingNouns('Your records and a record.'),'Your records and a record.');
console.log(`OK: ${count} OG images and metadata, noun/verb wording.`);
