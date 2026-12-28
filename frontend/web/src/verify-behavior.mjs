import {SITE} from './config/site.mjs';
import fs from'node:fs';import vm from'node:vm';import assert from'node:assert/strict';import{parseHTML}from'linkedom';
const script=fs.readFileSync('dist/i18n.js','utf8');
function fixture(route,height=62,viewportWidth=1280,coarsePointer=false){
 const{document,window}=parseHTML(fs.readFileSync('dist'+route+'index.html','utf8'));const nav=document.querySelector('.site-nav');let timers=[],id=0;const listeners={};
 const tiles=[...nav.children].filter(n=>!n.matches('.nav-collapse,.nav-cut-border'));const widths=tiles.map(n=>n.dataset.navWidth==='2'?216:108);let left=0;const boxes=widths.map(width=>{const rect={height,left,width,top:0};left+=width;return rect;});if(route.includes('/app/')&&viewportWidth<=600)boxes.forEach((box,i)=>Object.assign(box,{height:47,left:(i%3)*108,top:Math.floor(i/3)*47}));const rect={height:route.includes('/app/')&&viewportWidth<=600?94:height,left:0,top:0,width:left+38};nav.getBoundingClientRect=()=>rect;Object.defineProperty(nav,'offsetHeight',{value:height});tiles.forEach((n,i)=>n.getBoundingClientRect=()=>boxes[i]);
 const context={document,window,location:{pathname:route},matchMedia:query=>({matches:query==='(hover:hover)'||query.includes('max-width: 700px')&&(viewportWidth<=700||viewportWidth<=1000&&coarsePointer)}),getComputedStyle:()=>({borderTopColor:'rgb(100,100,100)',top:'105px'}),setTimeout:f=>{timers.push({id:++id,f});return id;},clearTimeout:i=>{timers=timers.filter(t=>t.id!==i);},addEventListener:(name,f)=>{listeners[name]=f;},scrollY:0};
 const visual=document.querySelector('.scroll-section .scroll-visual');if(visual)visual.getBoundingClientRect=()=>({top:105-Math.max(0,context.scrollY-300)});
 context.window={addEventListener:(name,f)=>{listeners[name]=f;},removeEventListener:()=>{}};
 vm.createContext(context);vm.runInContext(script,context);
 return{document,nav,tiles,context,setWidth:width=>{viewportWidth=width;listeners.resize();},scroll:y=>{context.scrollY=y;listeners.scroll();},next:()=>{const t=timers.shift();t?.f();return !!t;},flush:()=>{let n=0;while(timers.length){assert(n++<100);timers.shift().f();}}};
}
for(const lang of SITE.locales)for(const page of ['','profile/','records/','groups/','search/']){
 const f=fixture(`/${lang}/app/${page}`);assert(!f.nav.classList.contains('is-collapsed'),'App starts expanded');
 assert.equal(f.nav.querySelectorAll('a.app-section-link').length,2);
 f.scroll(900);assert(f.nav.classList.contains('is-animating'),'App auto-fold is animated');assert(f.nav.querySelector('.nav-fold-cut'));f.flush();assert(f.nav.classList.contains('is-collapsed'));
 f.scroll(0);assert(f.nav.classList.contains('is-animating'),'Reverse auto-unfold is animated');f.flush();assert(!f.nav.classList.contains('is-collapsed'));
 f.nav.querySelector('.nav-collapse').click();assert(f.nav.classList.contains('is-animating'));f.flush();assert(f.nav.classList.contains('is-collapsed'));
 f.nav.querySelector('.nav-collapse').click();assert(f.nav.classList.contains('is-animating'));f.flush();f.scroll(1200);f.flush();assert(!f.nav.classList.contains('is-collapsed'),'Manual opening pins App navigation');
 assert(f.nav.querySelector('a.app-search-link'));
 assert(f.nav.querySelector('a.app-add-finding'));
}
const appNav=fixture('/en/app/').nav;
assert.equal(appNav.querySelector('.nav-cut-border polygon').getAttribute('stroke-width'),'1','Outline matches the ordinary 1px navigation border');
assert.equal(appNav.querySelector('.nav-cut-border polygon').getAttribute('vector-effect'),'non-scaling-stroke','Outline width stays constant at every size');
console.log('OK: App navigation animation and controls.');
