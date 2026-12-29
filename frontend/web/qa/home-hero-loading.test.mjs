import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {parseHTML} from 'linkedom';
const script=await readFile('src/site/assets/redesign/home.js','utf8');
const flush=()=>new Promise(resolve=>setTimeout(resolve,0));

test('hero starts only after page load and playable media, then synchronizes every loop',async()=>{
 const dom=new JSDOM('<video id="hero-frog-video"></video><div class="frog-record" hidden></div>',{runScripts:'outside-only',url:'https://example.test/'});
 const {window:w}=dom,video=w.document.querySelector('video'),card=w.document.querySelector('.frog-record');
 if(w.document.readyState!=='complete') await new Promise(resolve=>w.addEventListener('load',resolve,{once:true}));
 let page='loading',ready=0,time=0,plays=0,frame;
 Object.defineProperty(w.document,'readyState',{get:()=>page});
 Object.defineProperty(video,'readyState',{get:()=>ready});
 Object.defineProperty(video,'currentTime',{get:()=>time});
 video.play=()=>{plays++;return Promise.resolve();};
 w.matchMedia=()=>({matches:false});w.requestAnimationFrame=callback=>{frame=callback;return 1;};
 w.eval(script);
 await flush();assert.equal(plays,0);assert(card.hidden);
 ready=3;video.dispatchEvent(new w.Event('canplay'));await flush();assert.equal(plays,0);
 page='complete';w.dispatchEvent(new w.Event('load'));await flush();assert.equal(plays,1);assert(!card.hidden);
 time=2;frame();assert(video.classList.contains('is-still'));assert(card.classList.contains('is-visible'));
 time=7;frame();assert(!video.classList.contains('is-still'));assert(!card.classList.contains('is-visible'));
 time=0.1;frame();assert(!video.classList.contains('is-still'));assert(!card.classList.contains('is-visible'));
 time=2;frame();assert(video.classList.contains('is-still'));assert(card.classList.contains('is-visible'));
 dom.window.close();
});

test('homepage contains the subscription form and partner links',async()=>{
 const {document}=parseHTML(await readFile('dist/en/index.html','utf8'));
 assert(document.querySelector('#home-subscribe input[type=email][required]'));
 assert(document.querySelector('#home-subscribe button[type=submit]'));
 assert(document.querySelector('#hero-frog-video[poster]'));
 assert(!document.querySelector('#hero-frog-video[autoplay]'));
 assert.equal([...document.querySelectorAll('a')].filter(link=>link.textContent.trim()==='Become a Partner'&&link.getAttribute('href')==='https://tally.so/r/PRl6pQ').length,2);
});
