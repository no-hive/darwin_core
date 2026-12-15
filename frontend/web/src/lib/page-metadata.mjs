import {initialPaint} from './initial-paint.mjs';
import {SITE, PROJECT_LINKS, PROJECT_DESCRIPTION, PAGE_TITLES, PAGE_DESCRIPTIONS} from '../config/site.mjs';
import {createOgSpec, OG_WIDTH, OG_HEIGHT} from './og-images.mjs';
import {canonicalURL} from './routes.mjs';

/**
 * Pure metadata model shared by Astro and the legacy page adapter.
 * @param {{locale:string, route:string, article?:{title:string,dek:string,isoDate?:string,seoTitle?:string,seoDescription?:string,socialTitle?:string,socialMedia?:{file:string,digest:string,id:string,crop:object|null,hotspot:object|null,alt?:string}|null,image?:string,publishedAt?:string,updatedAt?:string}|null, fallbackTitle?:string, description?:string, classes?:string[]}} options
 */
export function pageMetadata({locale, route, article, fallbackTitle = '', description: sourceDescription, classes = []}) {
  const fallback = fallbackTitle.replace(/Quiet Light/g, SITE.name)
    .replace(/(?:\s*[—–|.-]\s*Darwin Core Protocol(?: App)?\.?)+$/, '').trim();
  const pageTitle = PAGE_TITLES[locale][route] || article?.seoTitle || article?.title || fallback;
  const title = pageTitle.replace(/\.+$/, '') + `. ${SITE.name}.`;
  const description = article?.seoDescription || article?.dek || PAGE_DESCRIPTIONS[locale]?.[route] || sourceDescription || pageTitle;
  const url = canonicalURL(locale, route);
  const spec = createOgSpec({title: pageTitle, lang: locale, route, classes, article});
  const image = SITE.origin + spec.file;
  const cardLabel = `${spec.title.replace(/[.!?]+$/, '')}. ${SITE.name}.`;
  const imageAlt = article?.socialMedia?.alt?.trim();
  const alt = imageAlt ? `${cardLabel} ${imageAlt}` : cardLabel;
  const openGraph = {
    type: article ? 'article' : 'website', title, description, url, image,
    site_name: SITE.name, locale: locale === 'es' ? 'es_ES' : 'en_US',
    'image:width': String(OG_WIDTH), 'image:height': String(OG_HEIGHT), 'image:type': 'image/png',
    'image:alt': alt
  };
  const twitter = {card: 'summary_large_image', title, description, image, 'image:alt': alt};
  const structured = [
    {'@context': 'https://schema.org', '@type': 'WebSite', '@id': canonicalURL(locale, 'concept/') + '#website', name: SITE.name, sameAs: [PROJECT_LINKS.repository], description: PROJECT_DESCRIPTION, url: canonicalURL(locale, 'concept/'), inLanguage: locale},
    {'@context': 'https://schema.org', '@type': 'WebPage', '@id': url + '#webpage', name: title, description, url, inLanguage: locale, isPartOf: {'@id': canonicalURL(locale, 'concept/') + '#website'}}
  ];
  if (route === 'developers/') structured.push({
    '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: SITE.name,
    codeRepository: PROJECT_LINKS.repository, url, description, programmingLanguage: ['TypeScript', 'Solidity']
  });
  if (article) structured.push({
    '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': url + '#article',
    headline: article.title, description, url, mainEntityOfPage: {'@id': url + '#webpage'},
    datePublished: article.publishedAt || article.isoDate,
    dateModified: article.updatedAt || article.publishedAt || article.isoDate,
    image: article.image ? [article.image, image] : [image],
    author: {'@type': 'Organization', name: SITE.name, url: SITE.origin},
    publisher: {'@type': 'Organization', name: SITE.name, url: SITE.origin},
    inLanguage: locale,
  });
  const availableLocales = (article?.availableLocales || SITE.locales).filter(lang => SITE.locales.includes(lang));
  const defaultLocale = availableLocales.includes(SITE.defaultLocale) ? SITE.defaultLocale : availableLocales[0];
  const alternates = [...availableLocales.map(lang => ({lang, href: canonicalURL(lang, route)})), {lang: 'x-default', href: canonicalURL(defaultLocale, route)}];
  return {pageTitle, title, description, url, spec, openGraph, twitter, structured, alternates,paint:initialPaint(route,classes)};
}
