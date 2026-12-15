import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const rendererFiles = [
  'src/render-og.py',
  'src/site/assets/dwc-crab-crystal-v2.png',
  'src/site/assets/fonts/albert-sans-500.ttf',
  'src/site/assets/fonts/cormorant-garamond-400.ttf',
];
let rendererRevision;

function templateRevision() {
  if (!rendererRevision) {
    const root = path.resolve(process.env.DWC_SOURCE_ROOT || process.cwd());
    const hash = createHash('sha256');
    for (const file of rendererFiles) hash.update(readFileSync(path.join(root, file)));
    rendererRevision = hash.digest('hex');
  }
  return rendererRevision;
}

export function createOgSpec({title: pageTitle, lang, route, classes = [], article}) {
  const has = name => classes.includes(name);
  const [bg, ink, accent] = has('brand-assets-page') ? ['#101114','#f2f4ed','#627eea']
    : has('app-page') ? ['#020f08','#efffe8','#c7ff00']
    : has('ember-page') ? ['#1b0b06','#f2dfc7','#ed7b2d']
    : has('ocean-page') ? ['#000000','#e1f2ff','#51baff']
    : has('tool-detail-page') ? ['#f2f0e9','#292827','#4b4946']
    : has('tools-page') ? ['#f2f0e9','#1d282d','#2d5664']
    : ['#08150d','#e3e6d5','#bacb79'];
  const title = (article?.socialTitle?.trim() || article?.title || pageTitle).normalize('NFC').replace(/\s+/g, ' ').trim();
  const source = article?.socialMedia;
  const media = source ? {file: source.file, digest: source.digest, id: source.id, crop: source.crop, hotspot: source.hotspot} : null;
  const spec = {title, bg, ink, accent, media};
  const id = createHash('sha256').update(JSON.stringify({
    ...spec, lang, route, width: OG_WIDTH, height: OG_HEIGHT, revision: templateRevision(),
  })).digest('hex').slice(0, 20);
  return {...spec, file: `/assets/og/${lang}-${id}.png`};
}

export function renderOgImages(specs, root, output) {
  const unique = [...new Map(specs.map(spec => [spec.file, spec])).values()];
  const result = spawnSync('python', ['src/render-og.py'], {
    cwd: root, input: JSON.stringify({specs: unique, root, output, width: OG_WIDTH, height: OG_HEIGHT}), encoding: 'utf8',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(`OG image rendering failed: ${result.stderr}`);
}
