import {PROJECT_LINKS} from '../config/site.mjs';

/** Resolve the same project links in the static assembler and Astro shell. */
export function bindProjectLinks(markup) {
  return markup.replace(/<a\b[^>]*\bdata-project-link="[^"]+"[^>]*>/g, tag => {
    const key = tag.match(/\bdata-project-link="([^"]+)"/)[1];
    if (!Object.hasOwn(PROJECT_LINKS, key)) throw new Error(`Unknown project link: ${key}`);
    return tag.replace(/\bhref="[^"]*"/, `href="${PROJECT_LINKS[key]}"`)
      .replace(/\sdata-project-link="[^"]+"/, '');
  });
}
