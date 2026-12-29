import {symlinkSync, readdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
import coverage from 'istanbul-lib-coverage';
import {instrument} from './app-coverage.mjs';

function files(dir) {
  return readdirSync(dir,{recursive:true})
    .filter(name => /\.[cm]?[jt]sx?$/.test(name) && !/(^|\/)(vendor|tests?|__tests__|generated)\/|\.(d|test|spec)\.[jt]sx?$/.test(name))
    .map(name => resolve(dir,name));
}

const tools = [...files('../tools/src'), ...files('archive/tools/assets').filter(path=>/\/(processing-|workbench)/.test(path))];
const modules = {
  web:files('src').filter(path=>!tools.includes(path) && !/\/src\/(build[^/]*|check|verify-[^/]*)\.mjs$/.test(path)),
  sdk:files('../../sdk/src'),
  studio:[...files('../studio/schemaTypes'),resolve('../studio/sanity.config.ts')],
  tools
};
const suites = {
  web:['qa/publication.test.mjs','qa/public-identifiers-local.test.mjs'],
  sdk:['../../sdk/tests/client.test.ts'],
  studio:['qa/studio-schema.test.mjs'],
  tools:['qa/tools-regression.test.mjs']
};

async function workerBundle(dir) {
  symlinkSync(resolve('archive/tools/assets/vendor'),join(dir,'vendor'),'dir');
  await build({
    entryPoints:['../tools/src/runtime.js'],outfile:join(dir,'runtime.js'),
    nodePaths:[resolve('node_modules')],bundle:true,globalName:'DwcToolRuntime',external:['stream'],
    plugins:[{name:'tools-coverage', setup(build) {
      build.onLoad({filter:/\.js$/},({path})=>{
        if (tools.includes(path)) return {contents:instrument(path).contents,loader:'js'};
      });
    }}]
  });
  for (const file of ['processing-core.js','processing-worker.js']) {
    const code = instrument(resolve('archive/tools/assets',file)).contents;
    writeFileSync(join(dir,file),code.replace('__TOOLS_CORE__','processing-core.js').replace('__TOOLS_RUNTIME__','runtime.js'));
  }
}

const totals = {};
for (const [name,paths] of Object.entries(modules)) {
  const dir = mkdtempSync(join(tmpdir(),'dwc-'+name+'-'));
  try {
    const map = coverage.createCoverageMap({});
    for (const path of paths) map.addFileCoverage(instrument(path).baseline);
    const env = {...process.env,COVERAGE_FILES:join(dir,'files.json')};
    writeFileSync(env.COVERAGE_FILES,JSON.stringify(paths));
    const args = ['--import','./qa/coverage-loader.mjs'];
    if (name==='tools') {
      args.length = 0;
      env.TOOLS_REPORT_DIR = dir;
      await workerBundle(dir);
    }
    for (const suite of suites[name]) {
      env.COVERAGE_RESULT = join(dir,suite.split('/').at(-1)+'.hits');
      execFileSync(process.execPath,[...args,suite],{env,stdio:'inherit'});
    }
    const reports = readdirSync(dir).filter(file=>file.endsWith('.hits'));
    if (!reports.length) throw Error('Missing reports for '+name);
    for (const file of reports) {
      const data = JSON.parse(readFileSync(join(dir,file)));
      for (const [path,report] of Object.entries(data)) {
        if (!paths.includes(path) || report.path!==path) throw Error('Unexpected coverage: '+path);
      }
      map.merge(data);
    }
    const {covered,total} = map.getCoverageSummary().lines;
    if (!total) throw Error('No executable lines in '+name);
    console.log(name,covered,total);
    totals[name] = {covered,total};
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}
writeFileSync(process.argv[2],JSON.stringify(totals));
