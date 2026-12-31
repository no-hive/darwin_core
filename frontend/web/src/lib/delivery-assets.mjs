import {readdir,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {parseHTML} from 'linkedom';
const APP_SOURCE_MODULES=['app/app.js','app/prototype-app.js','app/prototype-client.mjs','app/prototype-core.mjs','app/prototype-copy.mjs','app/prototype-render.mjs','app/dwc-occurrence.mjs','app/dwc-views.mjs','app/profile/profile.js'];
async function files(directory){return (await Promise.all((await readdir(directory,{withFileTypes:true})).map(entry=>entry.isDirectory()?files(path.join(directory,entry.name)):[path.join(directory,entry.name)]))).flat();}
/** Inventory published assets and omit modules already bundled into the App. */
export async function finalizeDeliveryAssets(root,output){
 const all=await files(output),html=await Promise.all(all.filter(file=>file.endsWith('.html')).map(file=>readFile(file,'utf8')));
 const scripts=new Set();for(const markup of html){const {document}=parseHTML(markup);for(const node of document.querySelectorAll('script[src]'))scripts.add(node.getAttribute('src').split(/[?#]/)[0]);}
 const removed=[];
 for(const relative of APP_SOURCE_MODULES){if(scripts.has('/'+relative))throw Error('Active page references an unbundled App source module: '+relative);await rm(path.join(output,relative),{force:true});removed.push(relative);}
 const shipped=await files(output),sizes=[];let totalBytes=0;
 for(const file of shipped){const bytes=(await readFile(file)).byteLength;totalBytes+=bytes;sizes.push({file:path.relative(output,file).split(path.sep).join('/'),bytes});}
 const manifest={schema:1,totalBytes,fileCount:shipped.length,pageScripts:[...scripts].sort(),largestFiles:sizes.sort((a,b)=>b.bytes-a.bytes).slice(0,20)};
 await mkdir(path.join(root,'.build/delivery'),{recursive:true});await writeFile(path.join(root,'.build/delivery/asset-budget.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log(`Prepared asset budget: ${manifest.fileCount} files.`);
}
