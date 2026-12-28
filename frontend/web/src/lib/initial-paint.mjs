/** A tiny, synchronous document-canvas style before any external resources.
 * Colors match existing section CSS; this is not a loading overlay or a router.
 */
export function initialPaint(route='',classes=[]){
 const has=name=>classes.includes(name);
 let background='#08150d',foreground='#e3e6d5',scheme='dark';
 if(route.startsWith('app/')||has('app-page')){background='#020f08';foreground='#efffe8';}
 else if(['','about/','vision/'].includes(route)||route.startsWith('blog/')){background='#080808';foreground='#ededed';}
 else if(route==='developers/'||has('developer-page')){background='#080d09';foreground='#eff2e8';}
 else if(route==='brand-assets/'||has('brand-assets-page')){background='#101114';foreground='#f2f4ed';scheme='dark';}
 else if(route==='tools/'||has('tools-page')){background='#fefbf0';foreground='#1d282d';scheme='light';}
 else if(route.startsWith('tools/')||has('tool-detail-page')){background='#f2f0e9';foreground='#292827';scheme='light';}
 else if(route==='future/'||has('ocean-page')){background='#000000';foreground='#e1f2ff';}
 else if(route==='community/'||has('ember-page')){background='#1b0b06';foreground='#f2dfc7';}
 // This first cascade layer lets the existing complete stylesheet win.
 const css=`@layer initial-paint{html{background:${background};color-scheme:${scheme}}body{margin:0;background:${background};color:${foreground}}}@view-transition{navigation:auto}::view-transition-group(root),::view-transition-old(root),::view-transition-new(root){animation:none}::view-transition-image-pair(root){isolation:isolate}::view-transition-old(root),::view-transition-new(root){mix-blend-mode:normal}`;
 return {background,scheme,css};
}
export function initialPaintHead(route='',classes=[]){const paint=initialPaint(route,classes);return `<meta name="color-scheme" content="${paint.scheme}"><meta name="theme-color" content="${paint.background}"><style id="initial-paint">${paint.css}</style>`;}
export function applyInitialPaint(document,route){
 document.querySelectorAll('#initial-paint,#cta-nav-entry,#cta-nav-entry-style,meta[name="color-scheme"],meta[name="theme-color"]').forEach(node=>node.remove());
 const anchor=document.querySelector('meta[charset]');
 const html=initialPaintHead(route,[...document.body.classList]);
 if(anchor)anchor.insertAdjacentHTML('afterend',html);else document.head.insertAdjacentHTML('afterbegin',html);
}
