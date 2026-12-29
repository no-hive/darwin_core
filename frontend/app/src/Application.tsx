import {useEffect,useState,useSyncExternalStore,type MouseEvent} from 'react';
import {AppFrame} from './AppFrame';
import {createLocalRepository,type AppRepository} from './repository';
import {useAppLocation} from './location';
import {MantineWorkspace} from './MantineWorkspace';
import {Profile} from './Profile';
import {SearchWorkspace} from './SearchWorkspace';
import type {Bootstrap} from './types';

export function Application({bootstrap,repository:provided}:{bootstrap:Bootstrap;repository?:AppRepository}){
 const [repository]=useState(()=>provided||createLocalRepository(bootstrap.seed,bootstrap.locale));
 useSyncExternalStore(repository.subscribe,repository.getSnapshot,repository.getServerSnapshot);
 const {location,navigate}=useAppLocation(`/${bootstrap.locale}/${bootstrap.route}`),locale=bootstrap.locale;
 const route=location.pathname.replace(/^\/(en|es)\//,'');
 const [now,setNow]=useState(bootstrap.now);
 useEffect(()=>{try{repository.restore(window.localStorage);}catch{}setNow(new Date().toISOString());},[repository]);
 useEffect(()=>{
  document.querySelectorAll<HTMLAnchorElement>('.lang-menu a').forEach(link=>{const target=new URL(link.href,window.location.href);target.pathname=`/${target.pathname.split('/')[1]}/${route}`;target.search=location.search;target.hash=location.hash;link.href=target.pathname+target.search+target.hash;});
  // Keep the existing header and its original navigation rules during in-App links.
  document.querySelectorAll<HTMLAnchorElement>('.app-direct-nav a').forEach(link=>{
   const path=new URL(link.href,window.location.href).pathname.replace(/^\/(en|es)\//,'');
   let active=path==='app/feed/'?route==='app/feed/':path==='app/groups/'?route.startsWith(path):path==='app/records/'?route.startsWith(path):path==='app/search/'?route==='app/search/'||route.startsWith('app/research/'):path===route;
   if(link.closest('.nav-menu')){active=path==='app/records/new/'&&path===route;link.classList.toggle('current',active);}else link.classList.toggle('active',active);
   if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  });
  document.title=(document.querySelector('.mantine-app h1')?.textContent||'App')+'. Darwin Core Protocol.';
 },[route,location.search,location.hash]);
 const click=(event:MouseEvent)=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=(event.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
  if(!link||link.target||link.hasAttribute('download'))return;
  const target=new URL(link.href,window.location.href);if(target.origin!==window.location.origin||!target.pathname.startsWith(`/${locale}/app/`))return;
  if(target.pathname===`/${locale}/app/`)return;
  if(target.pathname===location.pathname&&target.search===location.search&&target.hash)return;event.preventDefault();navigate(target.pathname+target.search+target.hash);if(target.pathname!==location.pathname)window.scrollTo({top:0,behavior:'instant'});
 };
 return <AppFrame locale={locale} onClick={click}>
   {route==='app/profile/'?<Profile repository={repository} locale={locale} location={location} navigate={navigate} now={now}/>:route==='app/search/'?<SearchWorkspace repository={repository} locale={locale} location={location} navigate={navigate}/>:<MantineWorkspace repository={repository} locale={locale} location={location} navigate={navigate} articles={bootstrap.articles||[]} now={now}/>}
 </AppFrame>;
}
