// The SDK tests import dist/*.js. Resolve those imports to the corresponding
// sources before transpiling, so the counters refer to original TypeScript.
import {registerHooks} from 'node:module';
import {fileURLToPath} from 'node:url';
import {readFileSync, writeFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import {instrument} from './app-coverage.mjs';

const sources = new Set(JSON.parse(readFileSync(process.env.COVERAGE_FILES)));
registerHooks({
  resolve(specifier,context,next) {
    if (specifier==='./post' && context.parentURL?.endsWith('/studio/schemaTypes/index.ts')) return next('./post.ts',context);
    return next(specifier,context);
  },
  load(url, context, next) {
    if (!url.startsWith('file:')) return next(url, context);
    const path = fileURLToPath(url).replace(/\/sdk\/dist\/(.+)\.js$/, '/sdk/src/$1.ts');
    if (!sources.has(path)) return next(url, context);
    const {contents} = instrument(path);
    const source = path.endsWith('.ts') ? transformSync(contents,{loader:'ts',format:'esm'}).code : contents;
    return {format:'module', source, shortCircuit:true};
  }
});
process.on('exit', () => writeFileSync(process.env.COVERAGE_RESULT,JSON.stringify(globalThis.__coverage__)));
