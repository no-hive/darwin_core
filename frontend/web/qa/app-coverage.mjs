import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {resolve, relative} from 'node:path';
import {spawnSync} from 'node:child_process';
import instrumenter from 'istanbul-lib-instrument';
import coverage from 'istanbul-lib-coverage';

const root = resolve('../app/src');
export function instrument(path) {
  const tool = instrumenter.createInstrumenter({esModules:true, parserPlugins:['typescript','jsx']});
  const contents = tool.instrumentSync(readFileSync(path,'utf8'), path);
  return {contents, baseline:tool.lastFileCoverage()};
}

if (process.env.APP_REPORT) {
  process.on("exit", () => writeFileSync(process.env.APP_REPORT,JSON.stringify(globalThis.__coverage__)));
}

export const coveragePlugins = process.env.APP_REPORT ? [{
  name:'app-coverage',
  setup(build) {
    build.onLoad({filter:/\.tsx?$/}, ({path}) => {
      if (!relative(root,path).startsWith('..'))
        return {contents:instrument(path).contents, loader:path.endsWith('.tsx')?'tsx':'ts'};
    });

  }
}] : [];

if (resolve(process.argv[1]) === import.meta.filename) {
  const map = coverage.createCoverageMap({});
  // Include modules the DOM tests never load, with zero hits.
  for (const name of readdirSync(root,{recursive:true})) {
    if (/\.tsx?$/.test(name) && !name.endsWith('.d.ts'))
      map.addFileCoverage(instrument(resolve(root,name)).baseline);
  }
  for (const suite of ['catalog-v2-local','redesign-hydration']) {
    const file = resolve('.migration',suite+'.coverage.json');
    const result = spawnSync(process.execPath,['--test','qa/'+suite+'.test.mjs'],{
      stdio:'inherit', env:{...process.env, APP_REPORT:file}
    });
    if (result.status !== 0) process.exit(1);
    const data = JSON.parse(readFileSync(file));
    if (!Object.keys(data).length) throw Error('No coverage for '+suite);
    map.merge(data);
  }
  const {covered,total} = map.getCoverageSummary().lines;
  if (!total) throw Error('Empty App coverage');
  console.log('App lines',covered,total);
  writeFileSync(process.argv[2],JSON.stringify({covered,total}));
}
