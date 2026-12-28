{

const nav=document.querySelector('.redesign-header nav'), panel=nav.querySelector('.panel'), buttons=[...nav.querySelectorAll('.trigger')];
const toggle=nav.querySelector('.menu-toggle'), mobile=matchMedia('(max-width:767px)');
function setMobile(open) {
 panel.style.removeProperty('left');
 panel.style.removeProperty('top');
 nav.classList.toggle('mobile-open',open);
 toggle.setAttribute('aria-expanded',String(open));
 toggle.setAttribute('aria-label',open?'Close menu':'Open menu');
 toggle.querySelector('path').setAttribute('d',open?'M5 5l14 14M19 5L5 19':'M3 6h18M3 12h18M3 18h18');
 if(open) {panel.hidden=false;panel.querySelectorAll('.card').forEach(c=>c.hidden=false);}
 else {panel.hidden=true;}
}
toggle.addEventListener('click',()=>setMobile(!nav.classList.contains('mobile-open')));
document.addEventListener('click',e=>{if(nav.classList.contains('mobile-open')&&(!nav.contains(e.target)||e.target.closest('.card-links a[href]')))setMobile(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('mobile-open')){setMobile(false);toggle.focus()}});
mobile.addEventListener('change',()=>{setMobile(false);close()});
let active=null, timer;
function positionPanel(button) {
 if(mobile.matches) return;
 const navRect=nav.getBoundingClientRect(), buttonRect=button.getBoundingClientRect();
 const desiredLeft=buttonRect.left-navRect.left;
 const maxLeft=Math.max(0,document.documentElement.clientWidth-navRect.left-panel.offsetWidth-16);
 panel.style.left=Math.min(Math.max(0,desiredLeft),maxLeft)+'px';
 panel.style.top=(buttonRect.bottom-navRect.top)+'px';
}
let openFrame;
function show(button){
 clearTimeout(timer);
 if(active===button && !panel.hidden) return;
 const opening=panel.hidden;
 active=button;
 buttons.forEach(b=>b.setAttribute('aria-expanded',String(b===button)));
 panel.querySelectorAll('.card').forEach(c=>c.hidden=c.id!=='panel-'+button.dataset.panel);
 panel.hidden=false;
 if(opening) {
   panel.classList.remove('is-open','entering');
   positionPanel(button);
   panel.classList.add('entering');
   cancelAnimationFrame(openFrame);
   openFrame=requestAnimationFrame(()=>{
     openFrame=requestAnimationFrame(()=>{
       panel.classList.add('is-open');
     });
   });
 } else {
   panel.classList.remove('entering');
   positionPanel(button);
 }
}
panel.addEventListener('animationend',e=>{
 if(e.animationName==='card-reveal') panel.classList.remove('entering');
});
function close(){
 if(nav.classList.contains('mobile-open'))return;
 clearTimeout(timer);cancelAnimationFrame(openFrame);
 active=null;panel.hidden=true;
 panel.classList.remove('is-open','entering');
 buttons.forEach(b=>b.setAttribute('aria-expanded','false'));
}
buttons.forEach(b=>{
 b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(b)});
 b.addEventListener('click',e=>{if(e.pointerType==='mouse'||active!==b)show(b);else close()});
 b.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();show(b);panel.querySelector('.card:not([hidden]) a[href]')?.focus()}});
});
nav.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!panel.contains(document.activeElement))timer=setTimeout(close,160)});
nav.addEventListener('pointerenter',()=>clearTimeout(timer));
nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){const b=active;close();b.focus()}});
document.addEventListener('click',e=>{if(!nav.contains(e.target)||e.target.closest('.card-links a[href]'))close()});
window.addEventListener('resize',()=>{if(active)positionPanel(active)});

}
{

const navHeader=document.querySelector('.redesign-header');
if(navHeader){const syncNavHeight=()=>document.documentElement.style.setProperty('--nav-height',navHeader.getBoundingClientRect().height+'px');syncNavHeight();new ResizeObserver(syncNavHeight).observe(navHeader)}

}
{

const pageHeader=document.querySelector('.redesign-header');
function updateHeaderDivider(){pageHeader.classList.toggle('is-scrolled',window.scrollY>=6)}
window.addEventListener('scroll',updateHeaderDivider,{passive:true});
updateHeaderDivider();

}
{

(()=>{const brand=document.querySelector('.brand'),icon=brand.querySelector('.brand-icon'),canvas=icon.querySelector('canvas'),ctx=canvas.getContext('2d'),sprite=new Image(),reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,raf=0,ready=false;sprite.onload=()=>{ready=true};sprite.src="/assets/redesign/media/brand-sprite-abceb8c5067a.webp";function play(){if(!ready||reduced.matches||raf)return;const start=performance.now();icon.classList.add('is-playing');function draw(now){frame=Math.floor((now-start)/80);if(frame>=17){icon.classList.remove('is-playing');raf=0;return}ctx.clearRect(0,0,160,144);ctx.drawImage(sprite,frame*160,0,160,144,0,0,160,144);raf=requestAnimationFrame(draw)}raf=requestAnimationFrame(draw)}const mark=brand.querySelector('.brand-mark'),phone=matchMedia('(max-width:767px)');function updateMark(){if(phone.matches){mark.setAttribute('role','button');mark.setAttribute('aria-label','Play logo animation')}else{mark.removeAttribute('role');mark.setAttribute('aria-label','Darwin Core Protocol home')}}phone.addEventListener('change',updateMark);updateMark();mark.addEventListener('click',e=>{if(phone.matches){e.preventDefault();play()}});mark.addEventListener('keydown',e=>{if(phone.matches&&e.key===' '){e.preventDefault();play()}});brand.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!phone.matches)play()});brand.addEventListener('focus-visible',play);brand.addEventListener('focus',()=>{if(brand.matches(':focus-visible'))play()})})();

}