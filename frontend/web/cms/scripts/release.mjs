import {createClient} from '@sanity/client';
import {revisionOf} from '../../src/lib/publication.mjs';
import {writeFile, appendFile} from 'node:fs/promises';
import {sanityConfig} from '../lib/config.mjs';
import {SITE} from '../../src/config/site.mjs';

const client = createClient(sanityConfig());
const rows = await client.fetch(`*[_type=="post" && locale in $languages && defined(slug.current)
  && dateTime(publishedAt)<=dateTime(now())] | order(_id asc){_id,_rev}`,{languages:SITE.locales});
if (!rows.length) throw Error('Refusing an empty publication');
const revision = revisionOf(rows);
if (process.argv.includes('--confirm')) {
  if (revision !== process.env.DWC_PUBLICATION_REVISION) throw Error('Content changed during build. Retry the release.');
  process.exit(0);
}
const url = new URL('/publication.json',SITE.origin);
url.searchParams.set('check', Date.now());
const response = await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
if (process.argv.includes('--verify')) {
  if (!response.ok || (await response.json()).revision !== revision) throw Error('Publication differs from current Sanity revision');
  for (const path of ['/', '/llms.txt','/index.md','/sitemap.xml']) {
    const live = await fetch(new URL(path,SITE.origin),{signal:AbortSignal.timeout(15000)});
    if (!live.ok || !(await live.text()).trim()) throw Error('Public check failed: ' + path);
  }
} else {
  if (!response.ok && !(response.status === 404 && process.env.BOOTSTRAP === 'true')) throw Error('Missing publication history');
  const previous = response.ok ? await response.json() : {schema:1,posts:{},redirects:{}};
  if (previous.schema !== 1 || !previous.posts || !previous.redirects) throw Error('Unexpected publication history');
  await writeFile('.migration-previous-publication.json', JSON.stringify(previous));
  const changed = previous.revision !== revision || process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';
  await appendFile(process.env.GITHUB_OUTPUT, 'changed=' + changed + '\nrevision=' + revision + '\n');
}
