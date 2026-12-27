import {createHash} from 'node:crypto';

export const indexable = pathname => !/^\/(en|es)\/app(?:\/|$)/.test(pathname);
const hash = value => createHash('sha256').update(value).digest('hex');
export const revisionOf = rows => hash(JSON.stringify(rows.map(row => [row._id,row._rev])));
const escapeXml = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function sitemap(urls, origin, modified) {
  if (new Set(urls).size !== urls.length) throw Error('Duplicate sitemap URL');
  const entries = urls.map(url => {
    const parsed = new URL(url);
    if (parsed.origin !== origin || parsed.href !== url || parsed.search || parsed.hash ||
        !/^(?:\/en\/|\/(en|es)\/.+\/)$/.test(parsed.pathname) || !indexable(parsed.pathname)) throw Error('Invalid sitemap URL: ' + url);
    const date = modified.get(parsed.pathname);
    return '<url><loc>' + escapeXml(url) + '</loc>' + (date ? '<lastmod>' + new Date(date).toISOString() + '</lastmod>' : '') + '</url>';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>\n';
}

export const articlePath = /^\/(en|es)\/blog\/[a-zA-Z0-9_-]+\/$/;
export function publication(articles, previous = {}) {
  const posts = {}, redirects = {}, occupied = new Set();
  for (const article of articles) {
    const key = hash(article.locale + '/' + (article.documentId || article.id));
    const path = '/' + article.locale + '/blog/' + article.slug + '/';
    if (!articlePath.test(path) || occupied.has(path) || posts[key]) throw Error('Invalid or duplicate post: ' + path);
    occupied.add(path);
    posts[key] = path;
  }
  for (const [key, path] of Object.entries(posts)) {
    const old = previous.posts?.[key];
    if (!old) continue;
    for (const alias of [old, ...Object.keys(previous.redirects || {}).filter(p => previous.redirects[p] === old)]) {
      if (articlePath.test(alias) && !occupied.has(alias)) redirects[alias] = path;
    }
  }
  return {schema:1, posts, redirects};
}
