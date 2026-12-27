import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import path from 'node:path';
import {parseHTML} from 'linkedom';
const here=import.meta.dirname;
export async function installRedesignedPages({output,origin,urls}) {
  const read=name=>readFile(path.join(here,name),'utf8');
  const put=async(relative,html)=>{const target=path.join(output,relative);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,html);};
  const header=await read('header.html'),footer=await read('footer.html');
  const pages = [
    ['home', '', 'Darwin Core Protocol connects biodiversity observations with verifiable data and contributor credit.'],
    ['vision', 'vision/', 'Explore the Darwin Core Protocol vision for open, verifiable biodiversity research.'],
    ['about', 'about/', 'Learn about Darwin Core Protocol and its approach to biodiversity data.'],
    ['data-tools', 'data-tools/', 'Explore tools for preparing and checking biodiversity datasets.'],
  ];
  for (const [name, route, description] of pages) {
    const {document}=parseHTML(await read(`pages/${name}.html`));
    if (!document.querySelector('meta[name="description"]')) {
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      meta.setAttribute('content', description);
      document.head.append(meta);
    }
    const url=`${origin}/en/${route}`;
    document.querySelectorAll('link[rel="canonical"]').forEach(n=>n.remove());
    const canonical=document.createElement('link');canonical.rel='canonical';canonical.href=url;document.head.append(canonical);
    await put(`en/${route}index.html`,'<!doctype html>\n'+document.documentElement.outerHTML);
    if(!urls.includes(url))urls.push(url);
  }
  await mkdir(path.join(output,'assets/redesign'),{recursive:true});
  for(const name of ['legacy-chrome.css','navigation.js'])await copyFile(path.join(here,name),path.join(output,'assets/redesign',name));
  // Preserve existing page content and scripts; replace only the outer chrome.
  for(const route of ['blog/','support/']) {
    const relative=`en/${route}index.html`;
    const {document}=parseHTML(await readFile(path.join(output,relative),'utf8'));
    const oldHeader=document.querySelector('.site-header,.info-header');
    const oldFooter=document.querySelector('.site-footer,.info-footer');
    if(!oldHeader||!oldFooter)throw Error(`Expected existing chrome on ${relative}`);
    oldHeader.insertAdjacentHTML('beforebegin',`<div class="redesign-chrome">${header}</div>`);oldHeader.remove();
    oldFooter.insertAdjacentHTML('beforebegin',`<div class="redesign-chrome">${footer}</div>`);oldFooter.remove();
    document.querySelectorAll('link[href="/assets/information.css"]').forEach(n=>n.remove());
    document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="/assets/redesign/legacy-chrome.css">');
    document.body.insertAdjacentHTML('beforeend','<script defer src="/assets/redesign/navigation.js"></script>');
    await put(relative,'<!doctype html>\n'+document.documentElement.outerHTML);
  }
  // Retire only the tools overview; standalone tool source and output stay intact.
  await put('en/tools/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=/en/data-tools/"><link rel="canonical" href="${origin}/en/data-tools/"><title>Data Tools</title></head><body><a href="/en/data-tools/">Data Tools</a></body></html>`);
  const old=urls.indexOf(`${origin}/en/tools/`);if(old!==-1)urls.splice(old,1);
}
