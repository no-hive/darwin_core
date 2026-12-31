import {revisionOf} from '../../src/lib/publication.mjs';
import {SITE} from '../../src/config/site.mjs';
import {createClient} from '@sanity/client';
import {mkdir, rename, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {sanityConfig} from '../lib/config.mjs';
import {createSocialMediaCache} from '../lib/social-media.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const preview = process.env.DWC_BUILD_TARGET === 'preview';
const config = sanityConfig({preview});
const client = createClient(config);
const filter = `_type == "post" && locale in ["en", "es"] && defined(slug.current)`;
const dateFilter = preview ? '' : ' && defined(publishedAt) && dateTime(publishedAt) <= dateTime(now())';
const imageProjection = `alt, crop, hotspot, "asset": asset->{_id, url, "dimensions": metadata.dimensions}`;
const projection = `_id, _rev, _updatedAt, translationGroup, locale, "slug": slug.current, title, kicker, subtitle, kind, section, tags, publishedAt, displayDate, sortOrder, seoTitle, seoDescription, socialTitle, sources, body[]{..., _type == "articleImage" => {..., "asset": asset->{_id, url, "dimensions": metadata.dimensions}}},
  cover{caption, ${imageProjection}}, socialImage{${imageProjection}},
  "related": relatedArticles[]->{_id, translationGroup, locale}`;
const documents = [];
let after = '';
try {
  while (true) {
    const batch = await client.fetch(`*[${filter}${dateFilter} && _id > $after] | order(_id asc)[0...100]{${projection}}`, {after});
    if (!Array.isArray(batch)) throw Error('Unexpected CMS response');
    documents.push(...batch);
    if (documents.length > 100000) throw Error('CMS build limit reached');
    if (batch.length < 100) break;
    const next = batch.at(-1)._id;
    if (typeof next !== 'string' || next <= after) throw Error('Invalid CMS cursor');
    after = next;
  }
} catch (error) {
  throw Error(`Sanity fetch failed (${error.statusCode || 'invalid response or network error'}). Current deployment was not replaced.`);
}
if (process.env.DWC_PUBLICATION_REVISION && revisionOf(documents.filter(doc => SITE.locales.includes(doc.locale))) !== process.env.DWC_PUBLICATION_REVISION) {
  throw Error('Sanity changed after the release check. Retry with a fresh snapshot.');
}
const catalogs = {en: [], es: []};
const tags = {};
const socialCards = [];
for (const doc of documents) {
  const asset = doc.cover?.asset;
  const url = new URL(asset?.url || 'https://invalid.invalid');
  const dimensions = asset?.dimensions;
  if (url.hostname !== 'cdn.sanity.io' || !url.pathname.startsWith(`/images/${config.projectId}/${config.dataset}/`) || !dimensions?.width || !dimensions?.height) throw Error(`Invalid cover for ${doc._id}`);
  if (!doc.title || !doc.publishedAt || !Array.isArray(doc.body) || !Array.isArray(doc.tags) || !doc.tags.length) throw Error(`Missing required article fields: ${doc._id}`);
  for (const tag of doc.tags) tags[tag] = tag;
  const isoDate = doc.publishedAt.slice(0, 10);
  if (!/^[a-zA-Z0-9_-]+$/.test(doc.slug)) throw Error('Invalid article slug: ' + doc._id);
  const article = {documentId:doc._id, id:doc._id, translationGroup:doc.translationGroup || null, locale:doc.locale, slug:doc.slug, title:doc.title, dek:doc.subtitle || '', type:doc.kind || 'Article', section:doc.section || 'science', tags:doc.tags,
    isoDate, publishedAt:doc.publishedAt, updatedAt:doc._updatedAt || doc.publishedAt, kicker:doc.kicker || '', coverCaption:doc.cover.caption || '', sortOrder:doc.sortOrder ?? 1000000, date:doc.displayDate || `${isoDate.slice(5,7)}-${isoDate.slice(8,10)}-${isoDate.slice(2,4)}`, image:url.href, alt:doc.cover.alt || '', width:dimensions.width, height:dimensions.height,
    seoTitle:doc.seoTitle || doc.title, seoDescription:doc.seoDescription || doc.subtitle || '', socialTitle:doc.socialTitle?.trim() || '', sources:doc.sources || [], blocks:[], body:doc.body,
    relatedArticles:(doc.related || []).filter(item => item && item.locale === doc.locale).map(item => item._id)};
  catalogs[doc.locale].push(article);
  socialCards.push({article, cover: doc.cover, override: doc.socialImage});
}
for (const catalog of Object.values(catalogs)) {
  catalog.sort((a,b) => b.isoDate.localeCompare(a.isoDate) || a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
  if (new Set(catalog.map(item => item.slug)).size !== catalog.length) throw Error('Duplicate article slug in the same language.');
}
if (!catalogs.en.length) throw Error('No English articles; refusing an empty build.');
const prepareImage = createSocialMediaCache(root, config);
for (let offset = 0; offset < socialCards.length; offset += 6) {
  await Promise.all(socialCards.slice(offset, offset + 6).map(async ({article, cover, override}) => {
    const preferred = await prepareImage(override);
    if (override?.asset && !preferred) console.warn(`Social image unavailable for ${article.locale}/${article.slug}; using cover if available.`);
    article.socialMedia = preferred || await prepareImage(cover);
    if (!article.socialMedia) console.warn(`Social card cover unavailable for ${article.locale}/${article.slug}; using branded text.`);
  }));
}
const target = path.join(root, '.build/content', preview ? 'drafts.json' : 'published.json');
await mkdir(path.dirname(target), {recursive:true});
await writeFile(target + '.tmp', JSON.stringify({schema:1, source:'sanity', perspective:preview?'drafts':'published', projectId:config.projectId, dataset:config.dataset, publicationRevision:revisionOf(documents.filter(doc => SITE.locales.includes(doc.locale))), catalogs, tags}) + '\n', {mode:0o600});
await rename(target + '.tmp', target);
console.log(`Prepared ${catalogs.en.length} English and ${catalogs.es.length} Spanish articles from Sanity.`);
