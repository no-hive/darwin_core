let turnstileScript;
function loadTurnstile(){
  if(window.turnstile)return Promise.resolve();
  if(!turnstileScript)turnstileScript=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
    script.onload=resolve;script.onerror=()=>{turnstileScript=undefined;script.remove();reject(new Error('Turnstile unavailable'));};document.head.append(script);
  });
  return turnstileScript;
}
for(const form of document.querySelectorAll('[data-newsletter-form]')){
  let widget,resolveToken,rejectToken;
  async function challenge(){
    const response=await fetch('/api/turnstile-config',{cache:'no-store'});
    if(!response.ok)throw new Error('Turnstile not configured');
    const {siteKey}=await response.json();if(!siteKey)throw new Error('Turnstile not configured');
    await loadTurnstile();
    if(widget===undefined)widget=window.turnstile.render(form.querySelector('[data-turnstile-container]'),{
      sitekey:siteKey,size:'flexible',appearance:'interaction-only',execution:'execute',action:'newsletter_subscribe',
      callback:token=>resolveToken?.(token),
      'error-callback':()=>rejectToken?.(new Error('Verification failed')),
      'expired-callback':()=>rejectToken?.(new Error('Verification expired')),
      'timeout-callback':()=>rejectToken?.(new Error('Verification timed out')),
    });
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{resolveToken=rejectToken=undefined;reject(new Error('Verification timed out'));},120000);
      resolveToken=token=>{clearTimeout(timer);resolveToken=rejectToken=undefined;resolve(token);};
      rejectToken=error=>{clearTimeout(timer);resolveToken=rejectToken=undefined;reject(error);};
      try{window.turnstile.execute(widget);}catch(error){rejectToken(error);}
    });
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(!form.reportValidity())return;
    const input=form.querySelector('input[type="email"]'),button=form.querySelector('button[type="submit"]'),message=form.querySelector('[role="status"]');
    const website=form.querySelector('[name="website"]')?.value||'';
    button.disabled=true;message.textContent='Subscribing…';
    try{
      // A filled honeypot is acknowledged by the server without a real signup.
      const token=website?'':await challenge();
      const response=await fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:input.value.trim(),website,token})});
      if(!response.ok)throw new Error('Subscription failed');
      message.textContent='Thank you for subscribing.';form.reset();
    }catch{message.textContent='Could not subscribe. Please try again.';}
    finally{if(widget!==undefined)window.turnstile?.reset(widget);button.disabled=false;}
  });
}
