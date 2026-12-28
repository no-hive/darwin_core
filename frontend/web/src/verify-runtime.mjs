import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';

const html=fs.readFileSync('dist/en/index.html','utf8');
const metrics=fs.readFileSync('dist/metrics.js','utf8');
for(const enabled of [false,true]){
  const {document}=parseHTML(html);let requests=0;
  if(enabled)document.body.dataset.metricsEndpoint='/configured-test-endpoint';
  vm.runInNewContext(metrics,{document,window:{},fetch:url=>{assert.equal(url,'/configured-test-endpoint');requests++;return Promise.resolve({});}});
  assert.equal(requests,enabled?1:0,'Analytics sends only to an explicitly configured endpoint');
}
for(const file of fs.readdirSync('src/site',{recursive:true}).filter(file=>file.endsWith('.js'))){
  new vm.SourceTextModule(fs.readFileSync(`src/site/${file}`,'utf8'),{identifier:file});
}
console.log('OK: analytics and script syntax.');
