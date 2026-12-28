import {prepareBlog} from './blog.mjs';
import {renderDonate} from './donate.mjs';
import {preparePrototype} from './prototype.mjs';
import {profileDirectory,profileCopy} from '../content/profiles.mjs';
import {COPY} from '../locales/site.mjs';
import {aboutEs} from '../locales/about.mjs';
import {PROJECT_LINKS} from '../config/site.mjs';
const pairs={...aboutEs};
function collect(a,b){if(typeof a==='string'&&typeof b==='string')pairs[a]=b;else if(a&&b&&typeof a==='object')for(const k of Object.keys(a))collect(a[k],b[k]);}
collect(COPY.en,COPY.es);
Object.assign(pairs,{'Recent activity':'Actividad reciente','Occupation':'Ocupación','Age':'Edad','Copy':'Copiar','Edit profile':'Editar perfil','Name':'Nombre','Protocol name':'Nombre del protocolo','Birth month':'Mes de nacimiento','Birth year':'Año de nacimiento','Cancel':'Cancelar','Save changes':'Guardar cambios','Shared<br><em>work.</em>':'Trabajo<br><em>compartido.</em>','Keep the next actions, open questions, and review work visible to the people moving the protocol forward.':'Mantén visibles las próximas acciones, preguntas y revisiones para las personas que desarrollan el protocolo.','New task':'Nueva tarea','Add task':'Añadir tarea','Describe the next action':'Describe la próxima acción','Focus':'Enfoque','open tasks':'tareas abiertas','Review':'Revisión','waiting for input':'esperando aportaciones','Method':'Método','Local':'Local','stored in this browser':'guardado en este navegador','Next':'Pendiente','In progress':'En curso'});
export function localize(document,lang){
 if(lang!=='es')return;
 // Replace the smallest complete matching fragments, leaving data and markup intact.
 const nodes=[...document.querySelectorAll('body *')].reverse();
 for(const node of nodes){if(['SCRIPT','STYLE','SVG','PATH'].includes(node.tagName)||node.closest('[data-object-content],[translate="no"]'))continue;const source=node.innerHTML.trim();if(pairs[source])node.innerHTML=pairs[source];for(const attr of ['placeholder','title','aria-label']){const value=node.getAttribute(attr);if(pairs[value])node.setAttribute(attr,pairs[value]);}}
}
export function preparePage(document,lang,route,articles){
 if(route==='developers/'){
   for(const link of document.querySelectorAll('a[data-project-link]')){
     const key=link.dataset.projectLink;
     if(!Object.hasOwn(PROJECT_LINKS,key))throw Error(`Unknown project link: ${key}`);
     link.href=PROJECT_LINKS[key];
     link.removeAttribute('data-project-link');
   }
 }
 const es=lang==='es';
 if(route==='support/'){
   document.querySelector('main').outerHTML=renderDonate(lang);
   const script=document.createElement('script');script.defer=true;script.src='/donate.js';document.body.append(script);
   return;
 }
 if(route==='app/profile/'){
   const c=profileCopy[lang],directory=profileDirectory(lang);
   document.querySelector('.profile-main').insertAdjacentHTML('afterbegin',`<section class="profile-directory" aria-labelledby="profile-directory-title"><div class="profile-directory-heading"><h2 id="profile-directory-title">${c.find}</h2><p>${c.catalog}</p></div><div class="profile-directory-controls"><label><span class="visually-hidden">${c.search}</span><input id="profile-search" type="search" autocomplete="off" placeholder="${c.placeholder}" aria-controls="profile-search-results" aria-expanded="false"></label><a class="profile-home" href="/${lang}/app/profile/" data-profile-id="${directory.currentId}">${c.own}</a></div><p class="profile-directory-status" id="profile-search-status" role="status" aria-live="polite"></p><ul id="profile-search-results" class="profile-search-results" aria-label="${c.find}" hidden></ul></section><p id="profile-not-found" class="profile-not-found" role="status" hidden>${c.missing}</p>`);
   document.querySelector('.profile-directory').insertAdjacentHTML('beforeend',`<a id="profile-global-search" class="profile-directory-scan" href="/${lang}/app/search/?types=profiles">${es?'Buscar en la búsqueda global':'Open global search'} ↗</a>`);
   document.querySelector('.identity-copy').insertAdjacentHTML('beforeend','<div class="profile-connections"><a id="profile-records-link"></a><div id="profile-groups"></div></div>');
   const data=document.createElement('script');data.type='application/json';data.id='profile-directory-data';data.textContent=JSON.stringify({...directory,copy:c}).replaceAll('<','\\u003c');document.querySelector('.profile-main').after(data);
 }
 if(route.startsWith('app/')){preparePrototype(document,lang,route);if(route!=='app/profile/')return;}
 if(route==='blog/'){
   document.querySelector('.blog-crumbs')?.remove();
   if(es)document.querySelector('#writing-title').textContent='Todo lo que querías saber sobre la ciencia descentralizada';
   prepareBlog(document,articles,lang);
 }
}
