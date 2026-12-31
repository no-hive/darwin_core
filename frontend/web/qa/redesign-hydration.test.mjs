import {coveragePlugins} from './app-coverage.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';
// DOM integration coverage; this does not replace browser visual acceptance.
await build({plugins:coveragePlugins,stdin:{contents:"export {Application} from './../app/src/Application';export {createLocalRepository} from './../app/src/repository';",resolveDir:process.cwd(),loader:'tsx'},nodePaths:[path.resolve('node_modules')],bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',outfile:'.build/qa-redesign-hydration.mjs',logLevel:'silent'});
const initial=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://example.test/',pretendToBeVisual:true});
globalThis.window=initial.window;globalThis.document=initial.window.document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react');const {hydrateRoot}=await import('react-dom/client');
const {Application,createLocalRepository}=await import('../.build/qa-redesign-hydration.mjs');
import {routes as pages,locales} from './routes.mjs';
import {prototypeRoutes} from '../src/layouts/prototype.mjs';
const routes=pages.filter(p=>/^\/(en|es)\/app\//.test(p));
test('every generated App route hydrates without recovery',async()=>{
 for(const locale of locales)for(const route of prototypeRoutes)assert.ok(routes.includes('/'+locale+'/'+route),route);
 for(const route of routes){
  const dom=new JSDOM(await readFile('dist'+route+'index.html','utf8'),{url:'https://example.test'+route,pretendToBeVisual:true});const w=dom.window;
  globalThis.window=w;globalThis.document=w.document;Object.defineProperty(globalThis,'navigator',{value:w.navigator,configurable:true});
  for(const key of ['HTMLElement','Element','Node','SVGElement','FormData','MutationObserver'])globalThis[key]=w[key];
  globalThis.getComputedStyle=w.getComputedStyle.bind(w);globalThis.requestAnimationFrame=w.requestAnimationFrame.bind(w);globalThis.cancelAnimationFrame=w.cancelAnimationFrame.bind(w);
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  globalThis.ResizeObserver=w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};
  w.document.fonts={addEventListener(){},removeEventListener(){}};w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
  const bootstrap={...JSON.parse(document.getElementById('app-react-data').textContent),seed:JSON.parse(document.getElementById('app-prototype-data').textContent)};
  const locale=route.split('/')[1],repository=createLocalRepository(bootstrap.seed,locale),errors=[],warnings=[],originalError=console.error;console.error=(...args)=>warnings.push(args.map(String).join(' '));
  let root;
  try{
   await React.act(async()=>{root=hydrateRoot(document.querySelector('main'),React.createElement(Application,{bootstrap,repository}),{onRecoverableError:e=>errors.push(e.message)});});
   assert.deepEqual(errors,[],route+' must hydrate without recovery');
   await React.act(async()=>root.unmount());root=null;
   // LinkeDOM's existing build serialization normalizes class attributes;
   // this produces an attribute-only warning on the unchanged baseline too.
   for(const warning of warnings)assert.ok(warning.startsWith('A tree hydrated but some attributes'),route+': '+warning);

  }finally{if(root)await React.act(async()=>root.unmount());console.error=originalError;w.close();}
 }
 initial.window.close();
});
