import {createHash, randomUUID} from 'node:crypto';
import {mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createImageUrlBuilder} from '@sanity/image-url';
import {imageDimensions} from '../../src/lib/images.mjs';
import {OG_WIDTH, OG_HEIGHT} from '../../src/lib/og-images.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const maxBytes = 5 * 1024 * 1024;
const cropKeys = ['top', 'right', 'bottom', 'left'];
const hotspotKeys = ['x', 'y', 'width', 'height'];

function imageRegion(value, keys) {
  if (!value || !keys.every(key => Number.isFinite(value[key]) && value[key] >= 0 && value[key] <= 1)) return null;
  return Object.fromEntries(keys.map(key => [key, value[key]]));
}

function isCardImage(bytes) {
  try {
    const [width, height] = imageDimensions(bytes);
    return width === OG_WIDTH && height === OG_HEIGHT;
  } catch {
    return false;
  }
}

async function download(url) {
  try {
    const response = await fetch(url, {redirect: 'error', signal: AbortSignal.timeout(8000)});
    if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/webp' ||
        Number(response.headers.get('content-length')) > maxBytes) {
      await response.body?.cancel();
      return null;
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    return bytes.length <= maxBytes && isCardImage(bytes) ? bytes : null;
  } catch {
    return null;
  }
}

export function createSocialMediaCache(root, {projectId, dataset}) {
  const builder = createImageUrlBuilder({projectId, dataset});
  const directory = path.join(root, '.migration/og/media');
  const pending = new Map();

  async function cachedImage(url) {
    const file = hash(url) + '.webp';
    const target = path.join(directory, file);
    const cached = await readFile(target).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (cached && isCardImage(cached)) return {file, digest: hash(cached)};
    const bytes = await download(url);
    if (!bytes) return null;
    await mkdir(directory, {recursive: true});
    const temporary = target + '.' + randomUUID() + '.tmp';
    await writeFile(temporary, bytes);
    await rename(temporary, target);
    return {file, digest: hash(bytes)};
  }

  return async image => {
    const id = image?.asset?._id;
    if (!id) return null;
    const crop = imageRegion(image.crop, cropKeys);
    const hotspot = imageRegion(image.hotspot, hotspotKeys);
    let url;
    try {
      url = builder.image({asset: {_id: id}, crop, hotspot})
        .width(OG_WIDTH).height(OG_HEIGHT).fit('crop').format('webp').quality(95).url();
    } catch {
      return null;
    }
    if (!url.startsWith(`https://cdn.sanity.io/images/${projectId}/${dataset}/`)) return null;
    if (!pending.has(url)) pending.set(url, cachedImage(url));
    const local = await pending.get(url);
    return local ? {...local, id, crop, hotspot, alt: image.alt || ''} : null;
  };
}
