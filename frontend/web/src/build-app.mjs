import {build,transform} from 'esbuild';
import postcss from 'postcss';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'.migration/app');
await mkdir(out,{recursive:true});
const common={nodePaths:[path.join(root,'node_modules')],bundle:true,format:'esm',jsx:'automatic',target:'es2022',define:{'process.env.NODE_ENV':'"production"'},logLevel:'info'};
await build({...common,entryPoints:[path.join(root,'../app/src/server.tsx')],outfile:path.join(out,'server.mjs'),platform:'node',packages:'external'});
const assets=path.join(out,'assets');await rm(assets,{recursive:true,force:true});await mkdir(assets,{recursive:true});
const client=await build({...common,entryPoints:{connected:path.join(root,'../app/src/client.tsx')},outdir:assets,platform:'browser',minify:true,splitting:true,entryNames:'connected-[hash]',chunkNames:'app-chunk-[hash]',metafile:true});
const entry=Object.entries(client.metafile.outputs).find(([,output])=>output.entryPoint?.endsWith('/app/src/client.tsx'));
if(!entry)throw Error('The application client entry was not emitted.');
const filename=path.basename(entry[0]);
// Scope the library reset/components to App content. The original navigation
// and footer retain their current shared stylesheet and markup.
// Apply the shared button reset before the components that extend it.
const componentStyles=['global','default-css-variables','baseline','UnstyledButton','ActionIcon','Alert','Anchor','Avatar','Badge','Button','Checkbox','Chip','CloseButton','Combobox','Divider','Group','InlineInput','Input','Loader','Menu','Modal','ModalBase','Overlay','Paper','Popover','Progress','Radio','SegmentedControl','SimpleGrid','Slider','Stack','Switch','Table','Tabs','ThemeIcon','Typography'];
const scope=postcss.atRule({name:'scope',params:'(.mantine-app)'});
for(const name of componentStyles)scope.append(postcss.parse(await readFile(path.join(root,'node_modules/@mantine/core/styles',`${name}.css`),'utf8')).nodes);
const custom=await readFile(path.join(root,'../app/src/mantine.css'),'utf8');
const lightMap={'020f08':'e8efe5','06170c':'e4ede2','091c0e':'e9f1e7','0d2613':'f4f6ef','14351c':'ffffff','1c4f28':'9bb4a0','1d5033':'91aa95','22622e':'e2ece0','3e6e35':'65876a','52795d':'637e69','5f8b43':'527955','88b151':'3f7946','a2b48a':'4f6756','c3da75':'2d6b40','c7ff00':'2d6b40','e8eedb':'173b2a','efffe8':'173b2a','e8a464':'98601d','ff8787':'ad3c32'};
const light=postcss.parse(custom);
light.walkRules(rule => {
  rule.selectors=rule.selectors.map(selector=>selector.replace(/^body(?=[ .:#\[])/, 'body[data-app-theme="light"]').replace(/^(?!body\[data-app-theme)/, ':where(body[data-app-theme="light"]) '));
});
light.walkDecls(decl => {
  decl.value=decl.value.replace(/#([0-9a-f]{6})([0-9a-f]{2})?\b/gi,(value,hex,alpha)=>'#'+(lightMap[hex.toLowerCase()]||hex)+(alpha||''));
});
const css=(await transform(scope.toString()+'\n'+custom+'\n'+light.toString()+`
:where(body[data-app-theme="light"]) .mantine-app .explorer-banner:before{background-image:linear-gradient(90deg,#f7f7edcc,#f7f7ed22),url('/assets/search-fern-light.png');opacity:1}
:where(body[data-app-theme="light"]) .mantine-app .explorer-copy h1,
:where(body[data-app-theme="light"]) .mantine-app .explorer-copy p{color:#173b2a}
:where(body[data-app-theme="light"]) .mantine-app .explorer-search input{background:#fffffff2;color:#173b2a}
:where(body[data-app-theme="light"]) .mantine-app .explorer-search input::placeholder{color:#526b57}
`,{loader:'css',minify:true,target:'es2022'})).code;
const cssDigest=createHash('sha256').update(css).digest('hex').slice(0,20),cssFile=`mantine-${cssDigest}.css`;
await writeFile(path.join(assets,cssFile),css);
await writeFile(path.join(out,'manifest.json'),JSON.stringify({schema:2,client:`/assets/app/${filename}`,stylesheet:`/assets/app/${cssFile}`})+'\n');
console.log('Built React/TypeScript App client and server renderer. No QA was run.');
