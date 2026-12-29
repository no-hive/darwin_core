const API='https://api.resend.com/contacts';
const VERIFY='https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ACTION='newsletter_subscribe';
const json=(status,body,extra={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});

export function turnstileConfig(request,env){
  if(request.method!=='GET')return json(405,{error:'method_not_allowed'});
  if(!env.TURNSTILE_SITE_KEY)return json(503,{error:'unavailable'});
  return json(200,{siteKey:env.TURNSTILE_SITE_KEY});
}

/** Store an explicitly submitted and verified newsletter address in Resend Contacts. */
export async function subscribe(request,env){
  if(request.method!=='POST')return json(405,{error:'method_not_allowed'});
  const url=new URL(request.url),origin=request.headers.get('origin');
  if(!origin||origin!==url.origin)return json(403,{error:'forbidden'});
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return json(415,{error:'invalid_content_type'});
  if(Number(request.headers.get('content-length')||0)>8192)return json(413,{error:'too_large'});
  let body;
  try {
    const reader=request.body?.getReader();let bytes=0,chunks=[];
    if(reader)while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>8192){await reader.cancel();return json(413,{error:'too_large'});}chunks.push(value);}
    const data=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.byteLength;}
    body=JSON.parse(new TextDecoder().decode(data));
  } catch{return json(400,{error:'invalid_request'});}
  // Bots filling this field receive the same success without external calls.
  if(typeof body?.website==='string'&&body.website.trim())return json(200,{ok:true});
  if(!env.RESEND_API_KEY||!env.TURNSTILE_SECRET)return json(503,{error:'unavailable'});
  const email=typeof body?.email==='string'?body.email.trim():'';
  if(email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))return json(400,{error:'invalid_email'});
  const token=typeof body?.token==='string'?body.token:'';
  if(!token||token.length>2048)return json(403,{error:'verification_failed'});
  try {
    const check=await fetch(VERIFY,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token}),signal:AbortSignal.timeout(10000)});
    if(!check.ok)return json(503,{error:'unavailable'});
    const result=await check.json();
    if(result.success!==true||result.action!==ACTION||result.hostname!==url.hostname)return json(403,{error:'verification_failed'});
    const headers={'Authorization':`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'};
    const current=await fetch(`${API}/${encodeURIComponent(email)}`,{headers,signal:AbortSignal.timeout(10000)});
    if(current.ok){
      const contact=await current.json();
      if(contact.unsubscribed){const updated=await fetch(`${API}/${encodeURIComponent(email)}`,{method:'PATCH',headers,body:JSON.stringify({unsubscribed:false}),signal:AbortSignal.timeout(10000)});if(!updated.ok)return json(502,{error:'unavailable'});}
      return json(200,{ok:true});
    }
    if(current.status!==404)return json(502,{error:'unavailable'});
    const created=await fetch(API,{method:'POST',headers,body:JSON.stringify({email,unsubscribed:false}),signal:AbortSignal.timeout(10000)});
    if(!created.ok)return json(502,{error:'unavailable'});
    return json(200,{ok:true});
  } catch{return json(502,{error:'unavailable'});}
}
