import { PROJECT_LINKS } from '../config/site.mjs';
const link=(label,url,external=false)=>'<a href="'+url+'"'+(external?' target="_blank" rel="noopener noreferrer"':'')+'>'+label+(external?' <span aria-hidden="true">↗</span>':'')+'</a>';
const soon=label=>'<span class="info-soon" aria-disabled="true">'+label+' <small>Soon</small></span>';
const groups=[
 ['Explore',[link('Vision','/en/vision/'),link('About','/en/about/'),link('Blog','/en/blog/')]],
 ['For Developers',[link('TypeScript SDK',PROJECT_LINKS.sdkGuide,true),link('API Reference',PROJECT_LINKS.apiGuide,true),link('Contribute',PROJECT_LINKS.contribute,true)]],
 ['Community',[link('Scientific Groups','/en/app/groups/'),soon('Contributors'),soon('Partners'),link('Donate','/en/support/')]]
];
export function renderHeader(){
 return '<header class="info-header"><a class="info-brand" href="/en/">Darwin Core Protocol</a><nav aria-label="Primary navigation">'+groups.map(([title,items])=>'<details><summary>'+title+'</summary><div class="info-menu">'+items.join('')+'</div></details>').join('')+link('Data Tools','/en/data-tools/')+link('Open App','/en/app/')+'<span class="info-language" aria-label="Current language: English">EN</span></nav></header>';
}
export function renderFooter(){
 const columns=[['App',[link('Open App','/en/app/'),link('Scientific Groups','/en/app/groups/'),link('Data Tools','/en/data-tools/')]],...groups];
 return '<footer class="info-footer">'+columns.map(([title,items])=>'<section><h2>'+title+'</h2>'+items.join('')+'</section>').join('')+'</footer>';
}
