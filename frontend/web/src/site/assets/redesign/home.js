{
const observationDemo=document.getElementById('observation-demo');
if(observationDemo) observationDemo.addEventListener('submit',event=>{event.preventDefault();observationDemo.querySelector('.observation-feedback').textContent='Demo complete. Your finding has not been saved or submitted.'});
}

{
(()=>{const section=document.querySelector('.protocol-story');const reduce=matchMedia('(prefers-reduced-motion: reduce)');if(!section||reduce.matches)return;const slides=[...section.querySelectorAll('.story-slide')];const bars=[...section.querySelectorAll('.story-progress span')];section.dataset.step="0";section.classList.add('story-ready');let current=-1,ticking=false;function update(){const bounds=section.getBoundingClientRect();const sticky=section.querySelector('.protocol-story-sticky');const travel=Math.max(1,section.offsetHeight-sticky.offsetHeight);const progress=Math.max(0,Math.min(.9999,(parseFloat(getComputedStyle(sticky).top)-bounds.top)/travel));bars.forEach((bar,i)=>{const fill=Math.max(0,Math.min(1,progress*3-i));bar.style.backgroundSize=(fill*100)+"% 100%"});const step=Math.min(2,Math.floor(progress*3));if(step!==current){current=step;section.dataset.step=step;slides.forEach((el,i)=>el.classList.toggle('is-active',i===step));bars.forEach((el,i)=>el.classList.toggle('active',i===step))}ticking=false}function schedule(){if(!ticking){ticking=true;requestAnimationFrame(update)}}window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);update()})();
}

{
(()=>{
 const section=document.querySelector('.protocol-story'),demo=document.querySelector('.vote-demo');
 if(!section||!demo||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const yes=demo.querySelector('.vote-yes'),no=demo.querySelector('.vote-no'),result=demo.querySelector('.vote-result');
 const forBar=demo.querySelector('.vote-for'),againstBar=demo.querySelector('.vote-against');
 const forCount=demo.querySelector('[data-vote-for]'),againstCount=demo.querySelector('[data-vote-against]');
 const sequence=['yes','yes','no','yes'];
 let index=0,positive=0,negative=0,timer,pressTimer;
 function clearTimers(){clearTimeout(timer);clearTimeout(pressTimer);}
 function reset(){clearTimers();index=positive=negative=0;forBar.style.width=againstBar.style.width='0%';forCount.textContent=againstCount.textContent='0';result.classList.remove('is-visible');yes.classList.remove('is-clicked');no.classList.remove('is-clicked');}
 function next(){
  if(section.dataset.step!=='1'||!section.classList.contains('story-in-view')){reset();return;}
  if(index===sequence.length){result.classList.add('is-visible');return;}
  const button=sequence[index++]==='yes'?yes:no;
  if(button===yes)positive++;else negative++;
  button.classList.add('is-clicked');
  pressTimer=setTimeout(()=>button.classList.remove('is-clicked'),480);
  forCount.textContent=positive;againstCount.textContent=negative;
  forBar.style.width=(positive*12)+'%';againstBar.style.width=(negative*12)+'%';
  timer=setTimeout(next,1450);
 }
 function syncVote(){reset();if(section.dataset.step==='1'&&section.classList.contains('story-in-view'))timer=setTimeout(next,700);}
 new MutationObserver(syncVote).observe(section,{attributes:true,attributeFilter:['data-step','class']});
 syncVote();
})();
}

{
(()=>{const section=document.querySelector('.protocol-story'),scene=document.querySelector('.scene-record');if(!section||!scene||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const name=scene.querySelector('[data-finding-name]'),date=scene.querySelector('[data-finding-date]'),location=scene.querySelector('[data-finding-location]');let loop;function reset(){name.textContent='—';date.textContent='—';location.textContent='—'}function tick(){if(section.dataset.step!=='0'||!section.classList.contains('story-in-view'))return;const elapsed=(performance.now()-start)%14200;if(elapsed<4600){name.textContent='—';date.textContent=(18+Math.min(6,Math.floor(elapsed/650)))+' May 2026';const path=[[0,45.18,19.74],[600,45.18,19.74],[1900,45.31,19.92],[3300,45.22,19.80],[4600,45.27,19.83]];let k=0;while(k<path.length-2&&elapsed>path[k+1][0])k++;const a=path[k],b=path[k+1],t=Math.max(0,Math.min(1,(elapsed-a[0])/(b[0]-a[0]))),ease=t*t*(3-2*t);location.textContent=(a[1]+(b[1]-a[1])*ease).toFixed(2)+'°, '+(a[2]+(b[2]-a[2])*ease).toFixed(2)+'°'}else if(elapsed<12700){name.textContent='European tree frog';date.textContent='24 May 2026';location.textContent='45.27°, 19.83°'}else reset();loop=requestAnimationFrame(tick)}let start=performance.now();function sync(){cancelAnimationFrame(loop);reset();start=performance.now();if(section.dataset.step==='0'&&section.classList.contains('story-in-view'))loop=requestAnimationFrame(tick)}new MutationObserver(sync).observe(section,{attributes:true,attributeFilter:['data-step','class']});sync()})();
}

{
(()=>{const section=document.querySelector('.protocol-story'),paper=document.querySelector('.research-paper');if(!section||!paper||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const lines=[...paper.querySelectorAll('.paper-lines i')],certificate=paper.querySelector('.paper-certificate');let frame,start;function reset(){lines.forEach(line=>line.classList.remove('is-written','is-highlighted'));certificate.classList.remove('is-visible')}function tick(now){if(section.dataset.step!=='2'||!section.classList.contains('story-in-view'))return;const t=(now-start)%14700;lines.forEach((line,i)=>{const at=650+i*600;line.classList.toggle('is-written',t>=at&&t<13500);line.classList.toggle('is-highlighted',t>=at+200&&t<13500)});certificate.classList.toggle('is-visible',t>=6500&&t<13500);frame=requestAnimationFrame(tick)}function sync(){cancelAnimationFrame(frame);reset();if(section.dataset.step==='2'&&section.classList.contains('story-in-view')){start=performance.now();frame=requestAnimationFrame(tick)}}new MutationObserver(sync).observe(section,{attributes:true,attributeFilter:['data-step','class']});sync()})();
}

{
(() => {
  const video = document.querySelector('#hero-frog-video');
  const card = document.querySelector('.frog-record');

  function sync(time) {
    // Use the current media position so every loop starts in color and with the card closed.
    const still = time >= 44 / 24 - .001 && time < 157 / 24 - .001;
    video.classList.toggle('is-still', still);
    card.classList.toggle('is-visible', time >= .5 && time < 6.13);
    card.classList.toggle('is-expanded', time >= 44 / 24 - .001 && time < 5.53);
  }

  function syncPosition() {
    // Read the playback position on every repaint, including after a native loop.
    // This also lets the overlay catch up as soon as a background tab is visible.
    sync(video.currentTime);
    requestAnimationFrame(syncPosition);
  }
  // Wait for the page and a playable video before starting the first loop.
  const pageReady = document.readyState === 'complete' ? Promise.resolve() : new Promise(resolve => window.addEventListener('load', resolve, {once:true}));
  const videoReady = video.readyState >= 3 ? Promise.resolve() : new Promise(resolve => video.addEventListener('canplay', resolve, {once:true}));
  Promise.all([pageReady, videoReady]).then(async () => {
    try {
      await video.play();
      card.hidden = false;
      requestAnimationFrame(syncPosition);
    } catch { /* Keep the poster visible when playback is unavailable. */ }
  });
})();
}

{
(()=>{const section=document.querySelector('.protocol-story'),sticky=section?.querySelector('.protocol-story-sticky');if(!section||!sticky)return;const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting&&entry.intersectionRatio>=0.65){section.classList.add('story-in-view');observer.disconnect()}},{threshold:[0,0.65]});observer.observe(sticky)})();
}
