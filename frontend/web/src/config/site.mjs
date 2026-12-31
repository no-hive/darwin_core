const configured = (typeof process !== 'undefined' && process.env?.DWC_PUBLIC_ORIGIN) || 'https://darwin-core.no-hive.workers.dev';
const publicURL = new URL(configured);
if (publicURL.protocol !== 'https:' || ![publicURL.origin, publicURL.origin + '/'].includes(configured)) {
  throw Error('DWC_PUBLIC_ORIGIN must be an HTTPS origin without credentials, path, query or fragment.');
}

/** Shared build configuration. Browser code receives only explicit public settings. */
export const SITE = Object.freeze({
  name: 'Darwin Core Protocol',
  origin: publicURL.origin,
  // Add 'es' here to publish Spanish pages again. Source translations remain intact.
  locales: ['en'],
  defaultLocale: 'en',
  // This static deployment has no collection API. Enable only with a real endpoint.
  metricsEndpoint: null,
  defaultImage: '/assets/blog-bird.webp',
  faviconVersion: 'homepage-logo-white-1',
  touchIconVersion: 'homepage-logo-white-1'
});

const repository = 'https://github.com/no-hive/darwin_core';
const docs = 'https://darwin-core.mintlify.site';
export const PROJECT_LINKS = Object.freeze({
  repository,
  docs,
  architecture: docs + '/architecture',
  deploymentStatus: docs + '/status',
  accessModel: docs + '/graphql',
  contribute: repository + '/blob/main/CONTRIBUTING.md',
  apiGuide: docs + '/api-reference',
  sdkGuide: docs + '/sdk',
  sdkPlans: docs + '/status',
  localSetup: repository + '/blob/staging/frontend/web/README-LOCAL.md',
  sdkSource: repository + '/tree/staging/sdk',
  subgraphSource: repository + '/tree/staging/subgraph',
  issues: repository + '/issues',
  standard: 'https://dwc.tdwg.org/'
});

export const PROJECT_DESCRIPTION = 'Darwin Core Protocol is a shared registry for biodiversity observations. It uses the Darwin Core standard maintained by Biodiversity Information Standards (TDWG).';

/** @type {Record<string, Record<string, string>>} */
export const PAGE_TITLES = {
  en: {'developers/':'Developer guides and integration status','brand-assets/':'Brand Kit','concept/':'A shared registry for biodiversity observations','community/':'Community','future/':'Future','tools/':'Tools','app/':'Main','app/intro/':'Intro','app/feed/':'Feed','app/records/':'Observations','app/records/new/':'Add an observation','app/records/view/':'Observation','app/search/':'Search','blog/':'Media','support/':'Donate','app/groups/':'Groups','app/profile/':'Profile'},
  es: {'developers/':'Desarrolladores','brand-assets/':'Kit de marca','concept/':'Concepto','community/':'Comunidad','future/':'Futuro','tools/':'Herramientas','app/':'Inicio','app/intro/':'Intro','app/feed/':'Feed','app/records/':'Hallazgos','app/records/new/':'Añadir un hallazgo','app/records/view/':'Hallazgo','app/search/':'Buscar','blog/':'Media','support/':'Donar','app/groups/':'Grupos','app/profile/':'Perfil'}
};

export const PAGE_DESCRIPTIONS = {
  en: {
    '': 'Darwin Core Protocol is building open infrastructure for biodiversity observations, scientific collaboration and contributor credit.',
    'vision/': 'Explore the idea behind Darwin Core Protocol, how it could support biodiversity research and its vision for decentralized science.',
    'about/': 'Meet no-hive, the developer behind Darwin Core Protocol, and learn why the project is being built.',
    'blog/': 'Explore practical articles on biodiversity data, the Darwin Core standard, decentralized science and research collaboration.',
    'support/': 'Explore ways to support the development of Darwin Core Protocol and its open biodiversity research infrastructure.',
    'concept/': PROJECT_DESCRIPTION,
    'developers/': 'Find the Darwin Core Protocol architecture, GraphQL and TypeScript SDK guides, local setup instructions and current testnet status.'
  },
  es: {
    'future/':'Explora el futuro de Darwin Core Protocol y de los hallazgos de biodiversidad conectados.',
    'concept/':'El concepto de Darwin Core Protocol: registra hallazgos de biodiversidad, conserva sus pruebas y colabora con la comunidad científica.',
    'community/':'Conoce la comunidad de Darwin Core Protocol y las distintas formas de contribuir al proyecto.',
    'tools/':'Herramientas gratuitas para mapear columnas, normalizar fechas y revisar duplicados en datos Darwin Core.',
    'blog/':'Artículos y notas sobre biodiversidad, datos y Darwin Core Protocol.',
    'support/':'Apoya Darwin Core Protocol con una donación en criptomonedas.',
    'app/':'Noticias, hallazgos, investigaciones y votaciones de tus grupos en Darwin Core Protocol.',
    'app/groups/':'Grupos de trabajo y colaboración de Darwin Core Protocol.',
    'app/profile/':'Perfil del participante, intereses de investigación y actividad en Darwin Core Protocol.'
  }
};
