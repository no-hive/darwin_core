import {useEffect,useRef,useState} from 'react';
import type {JournalRules} from './journal-mock';

type Draft={rules:JournalRules;reason:string};
const serialize=(data:Draft)=>JSON.stringify(data,(_,value)=>Number.isNaN(value)?null:value);
export function useRulesDraft(key:string,editing:boolean,modified:boolean,data:Draft){
 const [saved,setSaved]=useState<Draft|null>(null);
 const [failed,setFailed]=useState(false);
 const [leaving,setLeaving]=useState(false);
 const proceed=useRef<null|(()=>void)>(null);
 const bypass=useRef(false);
 useEffect(()=>{
   bypass.current=false;
   setFailed(false);
   setSaved(null);
   try{
     const raw=localStorage.getItem(key);
     if(!raw)return;
     const draft=JSON.parse(raw,(_,value)=>value===null?NaN:value);
     if(draft.rules?.version===data.rules.version && typeof draft.reason==='string')setSaved(draft);
   }catch{setFailed(true);}
 },[key]);
 const dirty=editing&&(saved?serialize(saved)!==serialize(data):modified);
 function save(){
   try{
     localStorage.setItem(key,serialize(data));
     setSaved(data);
     setFailed(false);
     return true;
   }catch{setFailed(true);return false;}
 }
 function clear(){
   try{localStorage.removeItem(key);}catch{setFailed(true);}
   setSaved(null);
 }
 function cancel(){
   proceed.current=null;
   setLeaving(false);
 }
 function leave(keep:boolean){
   if(keep&&!save())return;
   bypass.current=true;
   const next=proceed.current;
   cancel();
   next?.();
 }
 useEffect(()=>{
   if(!dirty){bypass.current=false;return;}
   function prompt(next:()=>void){
     proceed.current=next;
     setLeaving(true);
   }
   function click(event:MouseEvent){
     if(bypass.current||event.defaultPrevented||event.button!==0||event.ctrlKey||event.shiftKey||event.altKey||event.metaKey)return;
     const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href]'):null;
     if(!link||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
     const target=new URL(link.href);
     if(!['https:','http:'].includes(target.protocol))return;
     if(target.pathname===location.pathname&&target.search===location.search&&target.origin===location.origin)return;
     event.preventDefault();
     event.stopPropagation();
     prompt(()=>link.click());
   }
   const current=location.href;
   function pop(event:Event){
     if(bypass.current||location.href===current)return;
     event.preventDefault();
     history.pushState(null,'',current);
     prompt(()=>history.back());
   }
   function unload(event:BeforeUnloadEvent){
     if(bypass.current)return;
     event.preventDefault();
     event.returnValue=true;
   }
   window.addEventListener('click',click,true);
   window.addEventListener('dwc:history-change',pop);
   window.addEventListener('beforeunload',unload);
   return ()=>{
     window.removeEventListener('click',click,true);
     window.removeEventListener('dwc:history-change',pop);
     window.removeEventListener('beforeunload',unload);
   };
 },[dirty]);
 return {saved,failed,save,clear,leaving,leave,cancel,dirty};
}
