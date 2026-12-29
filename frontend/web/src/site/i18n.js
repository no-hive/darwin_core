// Shared navigation controller; translated HTML is rendered at build time.
(function initializeNavigation() {
 window.DwcInitializeNavigation=initializeNavigation;
 window.DwcNavigationCleanup?.();
 const disposers=[];
 const listen=(node,type,callback,options)=>{node.addEventListener(type,callback,options);disposers.push(()=>node.removeEventListener(type,callback,options));};
 const nav=document.querySelector('.site-nav'); if(!nav)return;
 const brand=document.querySelector('.brand-dropdown'),brandToggle=brand?.querySelector('.brand-menu-toggle');
 if(brand&&brandToggle){
 const showBrand=open=>{const mark=brand.querySelector('.site-mark');if(mark)brand.style.setProperty('--brand-ink',getComputedStyle(mark).color);const label=mark?.querySelector('span'),menu=brand.querySelector('.brand-menu');if(label&&menu){const rect=brand.getBoundingClientRect(),gap=18,top=label.getBoundingClientRect().bottom-rect.top+gap;menu.style.top=top+'px';brand.style.setProperty('--brand-menu-bridge',Math.max(0,top-rect.height)+1+'px');}brand.classList.toggle('is-open',open);brandToggle.setAttribute('aria-expanded',String(open));};
 listen(brand,'mouseenter',()=>showBrand(true));listen(brand,'mouseleave',()=>showBrand(false));
 listen(brand,'focusin',()=>showBrand(true));listen(brand,'focusout',e=>{if(!brand.contains(e.relatedTarget))showBrand(false);});
 listen(brandToggle,'click',()=>showBrand(brandToggle.getAttribute('aria-expanded')!=='true'));
 listen(brand,'keydown',e=>{if(e.key==='Escape'){showBrand(false);brandToggle.focus();showBrand(false);}});
 }
 const wallet=nav.querySelector('.app-wallet');
 if(wallet){
   const walletKey='dwc-demo-wallet-connected';
   let connected=false;
   try{connected=sessionStorage.getItem(walletKey)==='true';}catch{}
   const renderWallet=()=>{
     document.body.toggleAttribute('data-demo-wallet-connected',connected);
     wallet.innerHTML=connected
       ? '<span class="app-wallet-name">Alan Li</span><span class="app-wallet-address">0x7A12…B93F</span>'
       : '<span>Connect</span>';
     wallet.setAttribute('aria-label',connected?'Demo wallet connected: Alan Li, 0x7A12…B93F':'Connect wallet (demo)');
     wallet.title=connected?'Demo wallet — no wallet is connected':'Demo only — no wallet will be connected';
   };
   renderWallet();
   const logout=nav.querySelector('.app-wallet-logout');
   listen(logout,'click',()=>{
     if(!connected||!window.confirm('Disconnect the demo wallet?'))return;
     connected=false;
     try{sessionStorage.removeItem(walletKey);}catch{}
     renderWallet();
     wallet.focus();
   });
   listen(wallet,'click',()=>{
     if(connected)return;
     connected=true;
     try{sessionStorage.setItem(walletKey,'true');}catch{}
     renderWallet();
   });
 }
 const languageKey='dwc-language-confirmed-v1';
 let confirmed=false;try{confirmed=!!localStorage.getItem(languageKey);}catch{}
 let external=true;try{external=!document.referrer||new URL(document.referrer).origin!==location.origin;}catch{}
 const entryLocale=document.documentElement.lang;
 if(!confirmed&&entryLocale!=='en'&&external&&!matchMedia('(max-width:700px)').matches&&!document.querySelector('.language-confirmation')){
   const dialog=document.createElement('dialog');dialog.className='language-confirmation';dialog.setAttribute('aria-labelledby','language-confirmation-title');
   dialog.innerHTML='<h2 id="language-confirmation-title">Choose your language / Elige tu idioma</h2><p>Would you like to read this page in English or Spanish?</p><div><button type="button" data-language-choice="en">English</button><button type="button" data-language-choice="es">Español</button></div>';
   document.body.append(dialog);
   dialog.addEventListener('cancel',event=>event.preventDefault());
   dialog.addEventListener('click',event=>{const choice=event.target.closest('[data-language-choice]')?.dataset.languageChoice;if(!choice)return;try{localStorage.setItem(languageKey,choice);}catch{}if(choice===entryLocale){dialog.close();dialog.remove();return;}const alternate=document.querySelector(`link[rel="alternate"][hreflang="${choice}"]`);const target=new URL(alternate?new URL(alternate.href).pathname:`/${choice}/`,location.origin);target.search=location.search;target.hash=location.hash;location.assign(target.href);});
   dialog.showModal();
 }
 for(const link of nav.querySelectorAll('.lang-menu [data-language]'))listen(link,'click',()=>{try{localStorage.setItem(languageKey,link.dataset.language);}catch{}});
 const simpleConceptMobile=()=>document.body.classList.contains('concept-page')&&matchMedia('(max-width: 700px), (max-width: 1000px) and (pointer: coarse)').matches;
 const aboutVisual=document.body.classList.contains('about-scroll-page')?document.querySelector('.scroll-section .scroll-visual'):null;
 const toggle=nav.querySelector('.nav-collapse');
 const tiles=[...nav.children].filter(n=>!n.matches('.nav-collapse,.nav-cut-border'));
 const tileBorderColors=tiles.map(tile=>getComputedStyle(tile.querySelector('.nav-trigger,.lang-trigger')||tile).borderTopColor);
 const border=nav.querySelector('.nav-cut-border');
 // Outline the whole clipped tile as a quadrilateral. The outline is outside
 // the tile's clip-path, so neither end of its sloped edge can be clipped away.
 const outline=document.createElementNS('http://www.w3.org/2000/svg','polygon');
 outline.setAttribute('fill','none');outline.setAttribute('stroke-width','1');
 outline.setAttribute('vector-effect','non-scaling-stroke');border.replaceChildren(outline);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const startsCollapsed=document.documentElement.hasAttribute('data-cta-nav-entry');
 let frame=startsCollapsed?tiles.length:0;
 let target=frame,timer=null,pinned=startsCollapsed;
 window.DwcNavigationCleanup=()=>{clearTimeout(timer);disposers.forEach(fn=>fn());};
 const closeMenus=()=>nav.querySelectorAll('.is-open').forEach(n=>{n.classList.remove('is-open');n.querySelectorAll('.nav-trigger,.lang-trigger,.nav-submenu-toggle').forEach(control=>control.setAttribute('aria-expanded','false'));});
 // Scrolling the surrounding page dismisses transient menus, not expanded filter panels.
 const dismissOnScroll=event=>{
 const target=event.target;
 if(target instanceof Element&&target.closest('.mantine-Select-dropdown,.mantine-MultiSelect-dropdown,.mantine-Autocomplete-dropdown,.mantine-Combobox-dropdown,.group-filter-options,.finding-choice-list,.search-suggestion-panel,.nav-menu,.lang-menu,.brand-menu'))return;
 closeMenus();
 const launcher=document.querySelector('.brand-dropdown');launcher?.classList.remove('is-open');launcher?.querySelector('.brand-menu-toggle')?.setAttribute('aria-expanded','false');
 document.querySelectorAll('details.group-filter-dropdown[open]').forEach(details=>details.open=false);
 const focused=document.activeElement;
 if(focused?.matches('[aria-expanded="true"][aria-haspopup],input[aria-expanded="true"],input[role="combobox"]'))focused.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));
 // Mantine's outside-click handler closes uncontrolled selectors and menus, including when focus has moved.
 if(document.querySelector('.mantine-Select-dropdown,.mantine-MultiSelect-dropdown,.mantine-Autocomplete-dropdown,.mantine-Combobox-dropdown,.mantine-Menu-dropdown'))document.body.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));
 document.dispatchEvent(new CustomEvent('dwc-dismiss-search-suggestions'));
 };
 listen(document,'scroll',dismissOnScroll,{capture:true,passive:true});

 function draw(){
   nav.classList.toggle('is-collapsed',frame===tiles.length);
   tiles.forEach((tile,i)=>{tile.classList.toggle('nav-folded',i<frame);tile.classList.toggle('nav-fold-cut',frame>0&&i===frame);tile.inert=i<frame;});
   const cut=tiles[frame];
   border.style.display=frame>0&&frame<tiles.length?'block':'none';
   if(cut&&frame>0){
     const rect=cut.getBoundingClientRect(),navRect=nav.getBoundingClientRect(),x=rect.left-navRect.left,y=(rect.top||0)-(navRect.top||0),h=rect.height,w=rect.width,reverse=frame%2===1;
     const inset=.5,slope=18,top=reverse?x+inset:x+slope+inset,bottom=reverse?x+slope+inset:x+inset;
     border.setAttribute('viewBox',`0 0 ${navRect.width} ${navRect.height}`);
     outline.setAttribute('points',`${top},${y+inset} ${x+w-inset},${y+inset} ${x+w-inset},${y+h-inset} ${bottom},${y+h-inset}`);
     const color=tileBorderColors[frame];
     outline.setAttribute('stroke',color);border.style.color=color;
   }
   toggle.textContent=target===tiles.length?'+':'−';toggle.setAttribute('aria-expanded',String(target!==tiles.length));
 }
 function move(collapsed,animate=true){
   if(simpleConceptMobile()){collapsed=false;animate=false;}
   closeMenus();clearTimeout(timer);target=collapsed?tiles.length:0;
   if(!animate||reduced.matches){frame=target;nav.classList.remove('is-animating');draw();return;}
   nav.classList.add('is-animating');
   const step=()=>{frame+=Math.sign(target-frame);draw();if(frame!==target)timer=setTimeout(step,115);else nav.classList.remove('is-animating');};
   if(frame!==target)step();else{draw();nav.classList.remove('is-animating');}
 }
 draw();
 document.documentElement.removeAttribute('data-cta-nav-entry');
 // Only plain, same-tab forward CTA navigation carries the collapsed menu.
 const locale=document.documentElement.lang;
 const currentPath=location.pathname.replace(/\/?$/,'/');
 const nextPath=currentPath===`/${locale}/concept/`?`/${locale}/community/`
   :currentPath===`/${locale}/community/`?`/${locale}/future/`:null;
 if(nextPath)for(const link of document.querySelectorAll('.about-actions a[href]')){
   const destination=new URL(link.href,location.href);
   if(destination.origin!==location.origin||destination.pathname.replace(/\/?$/,'/')!==nextPath)continue;
   listen(link,'click',event=>{
     if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
     try{sessionStorage.setItem('dwc-cta-navigation-entry-v1',JSON.stringify({path:nextPath,createdAt:Date.now()}));}catch{}
   });
 }
 const syncAutoCollapse=()=>{
   if(simpleConceptMobile()){
     if(frame!==0||target!==0)move(false,false);
     return;
   }
   if(pinned)return;
   // Sticky images stay at their CSS top while the text passes. Collapse only
   // when the first image's containing section pushes it above that position.
   const collapsed=aboutVisual
     ?aboutVisual.getBoundingClientRect().top<(parseFloat(getComputedStyle(aboutVisual).top)||0)-.5
     :scrollY>=nav.offsetHeight;
   if(collapsed!==(target===tiles.length))move(collapsed);
 };
 listen(window,'scroll',syncAutoCollapse,{passive:true});
 listen(toggle,'click',()=>{pinned=true;move(target!==tiles.length);});
 listen(window,'resize',()=>{syncAutoCollapse();draw();});
 for(const container of nav.querySelectorAll('.nav-dropdown,.lang-dropdown')){
   const trigger=container.querySelector(':scope > .nav-trigger,:scope > .lang-trigger');
   const controls=[trigger,...container.querySelectorAll('.nav-submenu-toggle')];
   let openedByHover=false;
   const expanded=value=>controls.forEach(control=>control.setAttribute('aria-expanded',String(value)));
   for(const button of controls.filter(control=>control.tagName==='BUTTON'))listen(button,'click',()=>{const open=openedByHover||!container.classList.contains('is-open');openedByHover=false;closeMenus();container.classList.toggle('is-open',open);expanded(open);});
   listen(container,'mouseenter',()=>{if(!nav.classList.contains('is-animating')&&matchMedia('(hover:hover)').matches){closeMenus();container.classList.add('is-open');openedByHover=true;expanded(true);}});
   listen(container,'mouseleave',()=>{container.classList.remove('is-open');openedByHover=false;expanded(false);});
   listen(trigger,'keydown',event=>{if(event.key==='ArrowDown'){event.preventDefault();container.classList.add('is-open');expanded(true);container.querySelector('.nav-menu a,.nav-menu button,.lang-menu a')?.focus();}});
 }
 listen(document,'click',e=>{if(!e.target.closest('.nav-dropdown,.lang-dropdown'))closeMenus();});
 listen(nav,'keydown',e=>{if(e.key==='Escape'){const trigger=e.target.closest('.nav-dropdown,.lang-dropdown')?.querySelector('.nav-trigger,.lang-trigger');closeMenus();trigger?.focus();}});
 listen(nav,'focusout',()=>setTimeout(()=>{if(!nav.contains(document.activeElement))closeMenus();},0));
 // Keep the original highlighted typing treatment, with readable native text
 // as the CSS fallback until this mirror has been initialized.
 for(const input of document.querySelectorAll('.newsletter-signup input')){
   const wrap=input.closest('.newsletter-input-wrap'),mirror=wrap?.querySelector('.newsletter-mirror');
   if(!mirror)continue;
   const chip=document.createElement('i');mirror.replaceChildren(chip);
   const sync=()=>{chip.textContent=input.value;chip.style.transform=`translateX(${-input.scrollLeft}px)`;};
   sync();wrap.classList.add('newsletter-mirror-ready');
   for(const event of ['input','change','scroll','focus'])listen(input,event,sync);
   listen(window,'pageshow',sync);listen(window,'resize',sync);
 }
 const form=document.querySelector('.newsletter-signup form');if(form)listen(form,'submit',event=>{event.preventDefault();document.querySelector('.newsletter-status').textContent=document.documentElement.lang==='es'?'El boletín aún no está conectado. No se ha enviado el correo.':'The newsletter is not connected yet. Your email has not been sent.';});
})();
