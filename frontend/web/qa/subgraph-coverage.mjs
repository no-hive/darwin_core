// Matchstick's native metric is handler coverage. Count executed source lines
// instead, adding probes only to a temporary copy of the AssemblyScript.
import {createRequire} from 'node:module';
import {cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';

const root = resolve(import.meta.dirname, '../../../subgraph');
const ts = createRequire(resolve(root,'../sdk/package.json'))('typescript');
const cwd = mkdtempSync(join(tmpdir(), 'dwc-mapping-'));
const lines = new Set();
try {
  for (const name of ['src','tests','subgraph.yaml','schema.graphql','abis','generated','package.json'])
    cpSync(join(root,name),join(cwd,name),{recursive:true});
  symlinkSync(join(root,'node_modules'),join(cwd,'node_modules'),'dir');
  for (const name of readdirSync(join(cwd,'src'),{recursive:true})) {
    if (!name.endsWith('.ts') || name.endsWith('.d.ts')) continue;
    const path = join(cwd,'src',name);
    let source = readFileSync(path,'utf8');
    const file = ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true);
    if (file.parseDiagnostics.length) throw Error('Cannot parse '+name);
    const edits = [];
    function visit(node) {
      if (ts.isStatement(node) && !ts.isBlock(node) && !ts.isEmptyStatement(node) &&
          !ts.isFunctionDeclaration(node) && !ts.isSourceFile(node.parent)) {
        const pos = node.getStart(file);
        const line = name+':'+(file.getLineAndCharacterOfPosition(pos).line+1);
        lines.add(line);
        const block = ts.isBlock(node.parent) || ts.isCaseOrDefaultClause(node.parent);
        edits.push([pos, (block?'':'{')+'__covLog.info("DWC_LINE '+line+'", []);']);
        if (!block) edits.push([node.end,'}']);
      }
      ts.forEachChild(node,visit);
    }
    visit(file);
    for (const [pos,code] of edits.sort((a,b)=>b[0]-a[0]))
      source = source.slice(0,pos)+code+source.slice(pos);
    writeFileSync(path,'import {log as __covLog} from "@graphprotocol/graph-ts";\n'+source);
  }
  const result = spawnSync(process.env.MATCHSTICK || 'node_modules/.bin/graph',
    process.env.MATCHSTICK ? ['-r'] : ['test','-v','0.6.0','-r'], {cwd,encoding:'utf8'});
  const output = result.stdout+'\n'+result.stderr;
  if (result.status !== 0) throw result.error || Error(output);
  const hits = new Set([...output.matchAll(/DWC_LINE ([\w./-]+:\d+)/g)].map(m=>m[1]));
  if (!hits.size || [...hits].some(key=>!lines.has(key))) throw Error('Invalid probes: '+output);
  console.log('Subgraph',hits.size,lines.size);
  writeFileSync(process.argv[2],JSON.stringify({covered:hits.size,total:lines.size}));
} finally {
  rmSync(cwd,{recursive:true,force:true});
}
