(()=>{
 const match=location.pathname.match(/^\/(?:en|es)\/(concept|community|future)\/?$/);
 if(!match)return;
 const key='dwc-newsletter-about-time',dismiss='dwc-newsletter-dismissed';
 let total=0;try{total=Number(sessionStorage.getItem(key))||0}catch{}
 let active=0,last=performance.now();
 const dialog=document.querySelector('.newsletter-dialog');
 function tick(){const now=performance.now();if(document.visibilityState==='visible'){const delta=Math.min(now-last,2000);total+=delta;active+=delta;try{sessionStorage.setItem(key,String(total))}catch{}}
 last=now;
 let dismissed=0;try{dismissed=Number(localStorage.getItem(dismiss))||0}catch{}
 if(dialog&&!dialog.open&&total>60000&&active>=10000&&Date.now()-dismissed>30*86400000){dialog.showModal();clearInterval(timer)} }
 const timer=setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{last=performance.now()});
 dialog?.querySelector('.newsletter-dialog-close').addEventListener('click',()=>dialog.close());
 dialog?.addEventListener('close',()=>{try{localStorage.setItem(dismiss,String(Date.now()))}catch{}});
})();
