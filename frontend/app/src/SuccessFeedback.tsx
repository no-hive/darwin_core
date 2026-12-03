import {useEffect,useState} from 'react';
import {ui} from './ui';
import type {Locale} from './types';
type Success={message:string;href?:string};
export function announceSuccess(message:string,href?:string){if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('dwc-success',{detail:{message,href}}));}
/** Kept outside route contents; important confirmations stay until explicitly dismissed. */
export function SuccessFeedback({locale}:{locale:Locale}){const [notice,setNotice]=useState<Success|null>(null);useEffect(()=>{const receive=(e:Event)=>setNotice((e as CustomEvent<Success>).detail);window.addEventListener('dwc-success',receive);return()=>window.removeEventListener('dwc-success',receive);},[]);return notice?<aside className="success-feedback" aria-label={ui(locale,'Action confirmation','Confirmación de acción')}><div role="status" aria-live="polite" aria-atomic="true"><strong>{notice.message}</strong>{notice.href&&<a href={notice.href}>{ui(locale,'Open result','Abrir resultado')}</a>}</div><button type="button" aria-label={ui(locale,'Dismiss confirmation','Cerrar confirmación')} onClick={()=>setNotice(null)}>×</button></aside>:null;}
