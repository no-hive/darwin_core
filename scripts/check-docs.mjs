import {readFileSync,existsSync,readdirSync} from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'../docs');
const config=JSON.parse(readFileSync(path.join(root,'docs.json'),'utf8'));
const seen=new Set();
function navigation(value){
  if(Array.isArray(value)){for(const item of value) navigation(item);return;}
  if(!value||typeof value!=='object') return;
  for(const [key,items] of Object.entries(value)){
    if(key==='pages') for(const slug of items){
      if(typeof slug!=='string') {navigation(slug);continue;}
      if(/^https?:/.test(slug)) continue;
      if(seen.has(slug)) throw Error('Duplicate docs navigation: '+slug);
      seen.add(slug);
      if(!existsSync(path.join(root,slug+'.mdx'))) throw Error('Missing docs page: '+slug);
    }else navigation(items);
  }
}
navigation(config.navigation);
for(const asset of [config.logo.light,config.logo.dark,config.favicon]){
  if(!existsSync(path.join(root,asset))) throw Error('Missing docs asset: '+asset);
}
for(const file of readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.mdx'))){
  const text=readFileSync(path.join(root,file),'utf8');
  if(!/^---\r?\n[\s\S]*?^title:\s*\S[\s\S]*?^---/m.test(text)) throw Error('Missing page title/frontmatter: '+file);
  const body=text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1\s*$/gm,'');
  const targets=[...body.matchAll(/(?:href|src)=["']([^"']+)["']|!?\[[^\]]*\]\(([^\s)]+)(?:[^)]*)\)/g)];
  for(const match of targets){
    const href=match[1]||match[2];if(/^(?:[a-z]+:|#|\/\/)/i.test(href))continue;
    const target=decodeURIComponent(href.split(/[?#]/)[0]);
    const dest=target.startsWith('/')?path.join(root,target):path.resolve(root,path.dirname(file),target);
    if(!dest.startsWith(root+path.sep)||![dest,dest+'.mdx',dest+'.md',path.join(dest,'index.mdx')].some(existsSync)) throw Error(`${file}: broken local reference ${href}`);
  }
}
console.log(`Docs inventory, frontmatter and local references checked (${seen.size} navigation pages). Run mint validate for MDX compilation.`);
