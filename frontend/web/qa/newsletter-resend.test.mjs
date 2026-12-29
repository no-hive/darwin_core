import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import worker from '../src/worker.mjs';
const env={RESEND_API_KEY:'test-server-secret',TURNSTILE_SECRET:'test-turnstile-secret',TURNSTILE_SITE_KEY:'public-test-sitekey',ASSETS:{fetch:async()=>new Response('asset')}};
const request=(body,options={})=>new Request('https://example.test/api/subscribe',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json',...options.headers},body:typeof body==='string'?body:JSON.stringify({token:'valid-test-token',website:'',...body})});
const verified=()=>Response.json({success:true,action:'newsletter_subscribe',hostname:'example.test'});

test('verified signup creates a contact without exposing secrets',async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,init)=>{calls.push({url,init});return calls.length===1?verified():calls.length===2?new Response('',{status:404}):Response.json({id:'contact-id'},{status:201});};
 try{
  const response=await worker.fetch(request({email:'  person@example.org  '}),env);
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});
  assert.equal(calls[0].url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(calls[0].init.body.get('secret'),'test-turnstile-secret');assert.equal(calls[0].init.body.get('response'),'valid-test-token');
  assert.equal(calls[1].url,'https://api.resend.com/contacts/person%40example.org');
  assert.deepEqual(JSON.parse(calls[2].init.body),{email:'person@example.org',unsubscribed:false});
  assert.equal(calls[2].init.headers.Authorization,'Bearer test-server-secret');
 }finally{globalThis.fetch=original;}
});

test('existing opt-outs are resubscribed only after explicit verified submission',async()=>{
 const original=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,init)=>{calls.push({url,init});return calls.length===1?verified():calls.length===2?Response.json({unsubscribed:true}):Response.json({id:'contact-id'});};
 try{const response=await worker.fetch(request({email:'person@example.org'}),env);assert.equal(response.status,200);assert.equal(calls[2].init.method,'PATCH');assert.deepEqual(JSON.parse(calls[2].init.body),{unsubscribed:false});}finally{globalThis.fetch=original;}
});

test('honeypot returns success without contacting Turnstile or Resend',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>{throw new Error('unexpected network call');};
 try{const response=await worker.fetch(request({website:'https://spam.example',email:'bot@example.org'}),{ASSETS:env.ASSETS});assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});}finally{globalThis.fetch=original;}
});

test('missing or invalid tokens, wrong action and wrong hostname never reach Resend',async()=>{
 const original=globalThis.fetch;let calls=0;
 try{
  assert.equal((await worker.fetch(request({email:'a@example.org',token:''}),env)).status,403);
  for(const result of [{success:false},{success:true,action:'other',hostname:'example.test'},{success:true,action:'newsletter_subscribe',hostname:'other.test'}]){
   calls=0;globalThis.fetch=async()=>{calls++;return Response.json(result);};
   assert.equal((await worker.fetch(request({email:'a@example.org'}),env)).status,403);assert.equal(calls,1);
  }
 }finally{globalThis.fetch=original;}
});

test('validation and unavailable configuration fail closed',async()=>{
 assert.equal((await worker.fetch(request({email:'invalid'}),env)).status,400);
 assert.equal((await worker.fetch(request({email:'a@example.org'},{headers:{Origin:'https://other.test'}}),env)).status,403);
 assert.equal((await worker.fetch(request({email:'a@example.org'}),{ASSETS:env.ASSETS})).status,503);
 const config=await worker.fetch(new Request('https://example.test/api/turnstile-config'),env);assert.deepEqual(await config.json(),{siteKey:'public-test-sitekey'});
});

test('client obtains a fresh Turnstile token and submits the honeypot field',async()=>{
 const script=await readFile('src/site/assets/redesign/subscribe.js','utf8');
 const dom=new JSDOM('<form data-newsletter-form><input type="email" required value="person@example.org"><input name="website"><div data-turnstile-container></div><button type="submit">Subscribe</button><p role="status"></p></form>',{runScripts:'outside-only',url:'https://example.test/'});
 const {window:w}=dom,form=w.document.querySelector('form');let seen,callbacks,resets=0;
 w.turnstile={render(_container,options){callbacks=options;return 'widget';},execute(){callbacks.callback('single-use-token');},reset(){resets++;}};
 w.fetch=async(url,options)=>{if(url==='/api/turnstile-config')return {ok:true,json:async()=>({siteKey:'public-test-sitekey'})};seen={url,options};return {ok:true};};w.eval(script);
 form.dispatchEvent(new w.Event('submit',{cancelable:true}));await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(seen.url,'/api/subscribe');assert.deepEqual(JSON.parse(seen.options.body),{email:'person@example.org',website:'',token:'single-use-token'});assert.equal(callbacks.action,'newsletter_subscribe');assert.equal(callbacks.appearance,'interaction-only');assert.equal(callbacks.size,'flexible');assert.equal(resets,1);assert.match(form.querySelector('[role=status]').textContent,/Thank you/);assert.equal(form.querySelector('button').disabled,false);dom.window.close();
});

test('Turnstile network errors, replayed tokens and Resend errors never produce success',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async()=>{throw new Error('unavailable');};
  assert.equal((await worker.fetch(request({email:'a@example.org'}),env)).status,502);
  globalThis.fetch=async()=>Response.json({success:false,'error-codes':['timeout-or-duplicate']});
  assert.equal((await worker.fetch(request({email:'a@example.org'}),env)).status,403);
  let calls=0;globalThis.fetch=async()=>++calls===1?verified():new Response('',{status:401});
  const response=await worker.fetch(request({email:'a@example.org'}),env);assert.equal(response.status,502);assert.deepEqual(await response.json(),{error:'unavailable'});
 }finally{globalThis.fetch=original;}
});

test('oversized requests are rejected and absent site keys are not exposed',async()=>{
 assert.equal((await worker.fetch(request({email:'a@example.org',token:'x'.repeat(9000)}),env)).status,413);
 assert.equal((await worker.fetch(new Request('https://example.test/api/turnstile-config'),{ASSETS:env.ASSETS})).status,503);
});
