import {useEffect,useState,useSyncExternalStore,type ComponentType,type MouseEvent} from 'react';
import {AppFrame} from './AppFrame';
import {createLocalRepository,type AppRepository} from './repository';
import {useAppLocation} from './location';
import type {Bootstrap} from './types';

type RouteView=ComponentType<any>;
type RouteLoader=(route:string)=>Promise<RouteView>;

export function ClientApplication({bootstrap,initialView,loadRoute,repository:provided}:{bootstrap:Bootstrap;initialView:RouteView;loadRoute:RouteLoader;repository?:AppRepository}){
 const [repository]=useState(()=>provided||createLocalRepository(bootstrap.seed,bootstrap.locale));
 useSyncExternalStore(repository.subscribe,repository.getSnapshot,repository.getServerSnapshot);
 const {location,navigate}=useAppLocation(`/${bootstrap.locale}/${bootstrap.route}`),locale=bootstrap.locale;
 const route=location.pathname.replace(/^\/(en|es)\//,'');
 const [View,setView]=useState<RouteView>(()=>initialView),[now,setNow]=useState(bootstrap.now);
 useEffect(()=>{try{repository.restore(window.localStorage);}catch{}setNow(new Date().toISOString());},[repository]);
 useEffect(()=>{let active=true;loadRoute(route).then(view=>{if(active)setView(()=>view);});return()=>{active=false;};},[route,loadRoute]);
 useEffect(()=>{
  document.querySelectorAll<HTMLAnchorElement>('.lang-menu a').forEach(link=>{const target=new URL(link.href,window.location.href);target.pathname=`/${target.pathname.split('/')[1]}/${route}`;target.search=location.search;target.hash=location.hash;link.href=target.pathname+target.search+target.hash;});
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
  event.preventDefault();navigate(target.pathname+target.search+target.hash);if(target.pathname!==location.pathname)window.scrollTo({top:0,behavior:'instant'});
 };
 return <AppFrame locale={locale} onClick={click}>
   <View repository={repository} locale={locale} location={location} navigate={navigate} articles={bootstrap.articles||[]} now={now}/>
 </AppFrame>;
}
