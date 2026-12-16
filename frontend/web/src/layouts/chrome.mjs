import {SITE} from '../config/site.mjs';
export const navigation = [
  {key:'about',route:'concept/',en:'About',es:'Acerca de',children:[{route:'concept/',en:'Concept',es:'Concepto'},{route:'community/',en:'Community',es:'Comunidad'},{route:'future/',en:'Future',es:'Futuro'}]},
  {key:'tools',route:'tools/',en:'Tools',es:'Herramientas',width:{es:2}},
  {key:'blog',route:'blog/',en:'Blog',es:'Blog'},
  {key:'donate',route:'support/',en:'Donate',es:'Donar'},
  {key:'app',route:'app/',en:'App',es:'App'}
];
export const appNavigation=[
 {key:'search',route:'app/search/',en:'Search',es:'Buscar'},
 {key:'main',route:'app/',en:'Feed',es:'Inicio'},
 {key:'groups',route:'app/groups/',en:'Groups',es:'Grupos'},
 {key:'add-finding',route:'app/records/new/',en:'New finding +',es:'Nuevo hallazgo +'}
];
const launcherIcon=(name)=>{
 const paths={compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>',app:'<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M9 9v11"/>',pen:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>',code:'<path d="m8 5-6 7 6 7M16 5l6 7-6 7M14 3l-4 18"/>',package:'<path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5M12 12v10"/>',book:'<path d="M12 5C9 3 5 3 2 4v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1Zm0 0v15"/>',telegram:'<path d="m3 11 18-7-4 17-6-6-4 3 1-6 9-5-6 8"/>',x:'<path d="M4 3h4l12 18h-4ZM20 3 4 21"/>',github:'<path d="M9 20c-4 1-4-2-6-2m12 4v-4c0-1-.3-1.7-.8-2.2 3-.4 5.8-1.4 5.8-6.2a5 5 0 0 0-1.3-3.4A4.6 4.6 0 0 0 18.6 3S17.4 2.6 15 4a12 12 0 0 0-6 0C6.6 2.6 5.4 3 5.4 3a4.6 4.6 0 0 0-.1 3.2A5 5 0 0 0 4 9.6c0 4.8 2.8 5.8 5.8 6.2-.5.5-.8 1.2-.8 2.2v4"/>'};
 return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
};
const renderBrandMenu=(lang)=>{
 const es=lang==='es';
 const product=(label,description,route,icon)=>`<a class="brand-menu-product" href="/${lang}/${route}"><span class="brand-product-icon">${launcherIcon(icon)}</span><span class="brand-product-copy"><span class="brand-product-title">${label}</span><span class="brand-product-description">${description}</span></span></a>`;
 return `<div class="brand-menu" id="brand-menu" aria-label="${es?'Menú del proyecto':'Project menu'}"><div class="brand-menu-pages">${product(es?'Acerca de':'About',es?'Conoce el proyecto':'Discover the project','concept/','compass')}${product('App',es?'Explora y contribuye':'Explore and contribute','app/','app')}${product('Blog',es?'Noticias e historias':'News and stories','blog/','pen')}${product('API &amp; SDK',es?'Conecta con el protocolo':'Build with the protocol','developers/','code')}</div><div class="brand-menu-socials"><button type="button" aria-disabled="true" aria-label="Telegram" title="${es?'Enlace de Telegram pendiente':'Telegram link to be added'}">${launcherIcon('telegram')}</button><button type="button" aria-disabled="true" aria-label="X" title="${es?'Enlace de X pendiente':'X link to be added'}">${launcherIcon('x')}</button><a href="https://github.com/no-hive/darwin_core" target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub">${launcherIcon('github')}</a></div></div>`;
};
export function renderHeader(lang,route,availableLocales=['en','es']){
  availableLocales=availableLocales.filter(locale=>SITE.locales.includes(locale));
  const app=route.startsWith('app/');
  const items=app?appNavigation:navigation;
  const active=item=>['records','groups'].includes(item.key)?route.startsWith(item.route):item.key==='main'?route==='app/':item.key==='search'?route==='app/search/'||route.startsWith('app/research/'):item.key==='about'?['concept/','community/','future/'].includes(route):item.key==='tools'?route.startsWith('tools/'):item.key==='blog'?route.startsWith('blog/'):route===item.route;
  const link=(item,extra='')=>`<a class="${item.key==='add-finding'?'app-add-finding':item.key==='search'&&app?'app-search-link':extra} ${active(item)?'active':''}" href="/${lang}/${item.route}" ${item.key==='search'&&app?`aria-label="${item[lang]}"`:''} ${active(item)?'aria-current="page"':''} ${item.width?.[lang]?`data-nav-width="${item.width[lang]}"`:''}>${item.key==='search'&&app?'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>':item[lang]}</a>`;
  return `<header class="site-header ${app?'app-header':''}"><div class="brand-dropdown"><a class="site-mark" href="/${lang}/concept/" aria-label="Darwin Core Protocol"><span>Darwin Core Protocol</span></a><button class="brand-menu-toggle" type="button" aria-label="${lang==='es'?'Abrir menú del proyecto':'Open project menu'}" aria-expanded="false" aria-controls="brand-menu"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M9 1 2 6l7 5Z"/></svg></button>${renderBrandMenu(lang)}</div><nav class="site-nav ${app?'app-nav':''}" aria-label="${lang==='es'?'Navegación principal':'Primary navigation'}">${items.map(item=>item.children?`<div class="nav-dropdown${item.key==='records'?' records-dropdown':''}"><a class="nav-trigger ${active(item)?'active':''}" href="/${lang}/${item.route}" aria-expanded="false" aria-controls="${item.key}-menu">${item[lang]}</a><div class="nav-menu" id="${item.key}-menu">${item.children.map(c=>`<a href="/${lang}/${c.route}" class="${c.highlight?'nav-add-finding ':''}${route===c.route?'current':''}" ${route===c.route?'aria-current="page"':''}>${c[lang]}</a>`).join('')}</div></div>`:link(item,app?'app-section-link':item.key==='app'?'app-link':'')).join('')}${app?`<div class="app-wallet-tile"><button type="button" class="app-wallet" aria-label="Connect wallet (demo)"><span>Connect</span></button><div class="app-wallet-actions" aria-label="Profile actions"><a href="/${lang}/app/profile/" aria-label="Open profile" title="Profile"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg></a><button type="button" class="app-wallet-logout" aria-label="Disconnect wallet" title="Disconnect"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10"/></svg></button></div></div>`:''}${app?`<div class="nav-dropdown theme-dropdown"><button class="nav-trigger app-theme-toggle" type="button" aria-label="Choose theme" aria-expanded="false" aria-controls="theme-menu"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M19.07 4.93l-1.42 1.42M6.35 17.65l-1.42 1.42"/></svg></button><div class="nav-menu theme-menu" id="theme-menu"><button type="button" data-theme-choice="light"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M19.07 4.93l-1.42 1.42M6.35 17.65l-1.42 1.42"/></svg><span>Light</span></button><button type="button" data-theme-choice="dark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.1 15.4A8.5 8.5 0 0 1 8.6 3.9 8.5 8.5 0 1 0 20.1 15.4Z"/></svg><span>Dark</span></button></div></div>`:''}${true?`<div class="lang-dropdown"><button class="lang-trigger" type="button" aria-label="${lang==='es'?'Cambiar idioma':'Change language'}" aria-expanded="false" aria-controls="language-menu"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.8 12h16.4M12 3.5c2.2 2.3 3.3 5.1 3.3 8.5S14.2 18.2 12 20.5M12 3.5C9.8 5.8 8.7 8.6 8.7 12s1.1 6.2 3.3 8.5"/></svg></button><div class="lang-menu" id="language-menu">${availableLocales.map(locale=>`<a href="/${locale}/${route}" lang="${locale}" hreflang="${locale}" data-language="${locale}" ${lang===locale?'class="active" aria-current="true"':''}>${locale==='es'?'Español':'English'}</a>`).join('')}${!availableLocales.includes('es')?`<span class="language-unavailable" lang="es" aria-disabled="true">Español</span>`:''}</div></div>`:''}<button class="nav-collapse" type="button" aria-expanded="true" aria-label="${lang==='es'?'Alternar navegación':'Toggle navigation'}">−</button><svg class="nav-cut-border" aria-hidden="true"><line vector-effect="non-scaling-stroke"/></svg></nav></header>`;
}
/** Shared footer navigation. */
export function renderFooter(lang){
 const es=lang==='es';
 const section=(title,links,placeholders=[])=>`<section><h2>${title}</h2>${links.map(([label,route])=>`<a href="/${lang}/${route}">${label}</a>`).join('')}${placeholders.map(item=>Array.isArray(item)?`<a href="/${lang}/${item[1]}">${item[0]}</a>`:`<span class="footer-placeholder">${item}</span>`).join('')}</section>`;
 const appLinks=appNavigation.flatMap(item=>item.children
   ? item.children.map(child=>[child[lang],child.route])
   : [[item[lang],item.route]]);
 const appColumn=`<div class="footer-app-column"><img class="footer-mascot" src="/assets/footer-mascot-frame.png" alt="Darwin Core Protocol" width="1200" height="1200" loading="lazy"></div>`;
 const about=section(es?'Acerca de':'About',[
   [es?'Concepto':'Concept','concept/'],
   [es?'Comunidad':'Community','community/'],
   [es?'Futuro':'Future','future/']
 ]);
 const tools=section(es?'Herramientas':'Tools',[
   [es?'Herramientas gratuitas':'Free tools','tools/'],
   [es?'Mapeador de columnas':'Column mapper','tools/csv-to-darwin-core/'],
   [es?'Normalizador de fechas':'Date normalizer','tools/date-normalizer/'],
   [es?'Detector de duplicados':'Duplicate finder','tools/duplicate-finder/'],
   [es?'Flujo de datos':'Data workflow','tools/data-workflow/']
 ]);
 const engage=section(es?'Participar':'Engage',[
   ['Blog','blog/'],[es?'Donar':'Donate','support/']
 ],['Twitter (X)','Telegram',[es?'Kit de marca':'Brand Kit','brand-assets/']]);
 const app=section('App',appLinks);
 const developers=section(es?'Desarrolladores':'Developers',[['API &amp; SDK','developers/']]);
 return `<footer class="site-footer">${appColumn}${about}${tools}${engage}${app}${developers}</footer>`;
}
