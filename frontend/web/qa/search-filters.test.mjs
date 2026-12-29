import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';

await build({stdin:{contents:"export {Application} from './../app/src/Application';",resolveDir:process.cwd(),loader:'tsx'},nodePaths:[path.resolve('node_modules')],bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',outfile:'.migration/qa-search-filters.mjs',logLevel:'silent'});
const dom=new JSDOM(await readFile('dist/en/app/search/index.html','utf8'),{url:'https://example.test/en/app/search/?types=records&author=maya&from=2020-01-01&journals=pacific',pretendToBeVisual:true});
const w=dom.window;
globalThis.window=w;globalThis.document=w.document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
Object.defineProperty(globalThis,'navigator',{value:w.navigator,configurable:true});
for(const key of ['HTMLElement','Element','Node','SVGElement','FormData','MutationObserver'])globalThis[key]=w[key];
globalThis.getComputedStyle=w.getComputedStyle.bind(w);globalThis.requestAnimationFrame=w.requestAnimationFrame.bind(w);globalThis.cancelAnimationFrame=w.cancelAnimationFrame.bind(w);
w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
globalThis.ResizeObserver=w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};
w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
const React=await import('react');const {createRoot}=await import('react-dom/client');const {Application}=await import('../.migration/qa-search-filters.mjs');
const bootstrap={...JSON.parse(document.getElementById('app-react-data').textContent),seed:JSON.parse(document.getElementById('app-prototype-data').textContent)};

test('applied search constraints appear as independent removable chips',async()=>{
 const main=document.querySelector('main');main.innerHTML='';const root=createRoot(main);
 try{
  await React.act(async()=>root.render(React.createElement(Application,{bootstrap})));
  const chips=()=>[...document.querySelectorAll('.search-filter-chip')].map(n=>n.textContent);
  assert(chips().some(s=>s.includes('From: Maya Rivers')));
  assert(chips().some(s=>s.includes('After: 2020-01-01')));
  assert(chips().some(s=>s.includes('Journal: Pacific Field Collective')));
  const remove=document.querySelector('button[aria-label="Remove filter: From: Maya Rivers"]');assert(remove);
  await React.act(async()=>remove.click());
  assert.equal(new URL(w.location.href).searchParams.has('author'),false);
  assert.equal(new URL(w.location.href).searchParams.get('from'),'2020-01-01');
  assert.equal(new URL(w.location.href).searchParams.get('journals'),'pacific');
  assert(!chips().some(s=>s.includes('From: Maya Rivers')));
  const input=document.querySelector('#app-search-query');
  await React.act(async()=>{Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(input,'maya');input.dispatchEvent(new w.Event('input',{bubbles:true}));});
  const author=document.querySelector('.search-author-suggestion');assert(author,'matching scientists can be selected from search');
  await React.act(async()=>author.click());
  assert.equal(new URL(w.location.href).searchParams.get('author'),'maya');
  assert.equal(new URL(w.location.href).searchParams.get('journals'),'pacific');
  assert.equal(input.value,'');

 }finally{await React.act(async()=>root.unmount());w.close();}
});
