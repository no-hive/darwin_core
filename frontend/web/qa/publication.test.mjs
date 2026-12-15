import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {SITE,PROJECT_LINKS} from '../src/config/site.mjs';
import {REDIRECTS} from '../src/config/redirects.mjs';
import {publication,sitemap} from '../src/lib/publication.mjs';
import {createOgSpec} from '../src/lib/og-images.mjs';
import {imageDimensions} from '../src/lib/images.mjs';
import worker from '../src/worker.mjs';
import {ASSETS} from './serve.mjs';
import {routes} from './routes.mjs';

const get = (path,accept='text/html',assets=ASSETS) => worker.fetch(new Request(new URL(path,SITE.origin),{headers:{accept}}),{ASSETS:assets});
test('Redirects, preferences and Markdown errors',async () => {
  for(const [from,to] of Object.entries(REDIRECTS)){
    const response = await get(from + '?ref=website');
    assert.equal(response.status,302);
    assert.equal(response.headers.get('Location'),new URL(to,SITE.origin).href + (to.startsWith('/')?'?ref=website':''));
  }
  for (const accept of ['*/*','text/markdown;q=0','text/html,text/markdown;q=0.2']) {
    assert.match((await get('/en/concept/',accept)).headers.get('content-type'),/text\/html/);
  }
  const missing = await get('/not-a-page','text/markdown');
  assert.equal(missing.status,404);
  assert.match(await missing.text(),/llms\.txt/);
  assert.equal((await get('/en/blog/unpublished/')).status,404);
  assert.equal(await (await get('/index.md')).text(),await (await get('/en/concept/','text/markdown')).text());
});

test('Slug history follows identity, collapses chains and respects withdrawals',async () => {
  const post = slug => ({locale:'en',id:'post1',slug});
  const first = publication([post('one')]);
  const second = publication([post('two')],first);
  const third = publication([post('three')],second);
  assert.deepEqual(third.redirects,{'/en/blog/one/':'/en/blog/three/','/en/blog/two/':'/en/blog/three/'});
  const assets = {fetch:async input => (input.pathname === '/publication.json' ? Response.json(third) : new Response(null,{status:404}))};
  assert.equal((await get('/en/blog/one/?x=1','text/html',assets)).headers.get('location'),SITE.origin + '/en/blog/three/?x=1');
  assert.deepEqual(publication([],third).redirects,{});
  assert.throws(()=>publication([post('../invalid')]));
  assert.throws(()=>sitemap([SITE.origin+'/en/app/'],SITE.origin,new Map()));
  assert.throws(()=>sitemap(['https://example.org/en/blog/'],SITE.origin,new Map()));
});

test('Card URL includes image identity, crop, hotspot and complete title',()=>{
  const spec = (media,title='A'.repeat(70)) => createOgSpec({lang:'en',route:'blog/example/',article:{title,socialMedia:media}}).file;
  const media = {id:'cover',file:'a.webp',digest:'a'};
  assert.equal(spec(media),spec({...media}));
  for (const patch of [{id:'override'},{digest:'b'},{crop:{left:.2}},{hotspot:{x:.5}}]) assert.notEqual(spec(media),spec({...media,...patch}));
  assert.notEqual(spec(media),spec(null));
  assert.notEqual(spec(media),spec(media,'A'.repeat(70)+'B'));
});

test('All public HTML, cards, sitemaps and Markdown agree',async () => {
  const xml = await readFile('dist/sitemap.xml','utf8');
  const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]);
  const index = await (await get('/llms.txt')).text();
  const developers = await (await get('/en/developers.md')).text();
  for (const link of ['apiGuide','sdkGuide','sdkPlans','repository']) assert.ok(developers.includes(PROJECT_LINKS[link]));
  assert.deepEqual(urls.sort(),routes.filter(r=>!r.includes('/app/')).map(r=>SITE.origin+r).sort());
  const blog = await (await get('/en/blog.md')).text();
  for (const url of urls) {
    const html = await get(url);
    assert.equal(html.status,200,url);
    assert.match(html.headers.get('vary'),/Accept/);
    assert.match(html.headers.get('link'),/text\/markdown/);
    const {document} = parseHTML(await html.text());
    const meta = name => document.querySelector('meta[property="'+name+'"],meta[name="'+name+'"]')?.content;
    assert.equal(document.querySelector('link[rel="canonical"]')?.href,url);
    assert.ok(document.querySelector('title')?.textContent.trim(),url);
    assert.ok(meta('description'),url);
    assert.ok(meta('og:type'),url);
    assert.equal(meta('og:image:width'),'1200');
    assert.equal(meta('og:image:height'),'630');
    assert.ok(!/noindex/i.test(meta('robots') || ''),url);
    assert.equal(meta('og:url'),url);
    assert.equal(meta('og:image'),meta('twitter:image'));
    assert.equal(meta('twitter:card'),'summary_large_image');
    assert.ok(meta('og:image:alt'));
    assert.equal(new URL(meta('og:image')).origin,SITE.origin);
    const png = await get(meta('og:image'));
    assert.equal(png.status,200);
    assert.equal(png.headers.get('content-type'),'image/png');
    assert.deepEqual(imageDimensions(Buffer.from(await png.arrayBuffer())),[1200,630]);
    const target = document.querySelector('link[type="text/markdown"]').href;
    assert.ok(index.includes(target),target);
    const md = await get(url,'text/markdown');
    assert.equal(md.status,200);
    assert.match(md.headers.get('content-type'),/^text\/markdown/);
    const text = await md.text();
    assert.match(text,/^# /);
    assert.equal(text,await (await get(target)).text());
    if (meta('og:type') === 'article') {
      assert.ok(blog.includes(url),url);
      assert.ok(xml.includes('<loc>'+url+'</loc><lastmod>'));
    }
  }
});
