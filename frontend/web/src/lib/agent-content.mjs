import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseHTML} from 'linkedom';
import {PROJECT_LINKS as links, PROJECT_DESCRIPTION, SITE} from '../config/site.mjs';

const clean = value => value.replace(/\s+/g, ' ').trim();
const label = value => clean(value).replace(/[\[\]\\]/g, '\\$&');
function inline(node, url) {
  if (node.nodeType === 3) return node.textContent;
  const text = Array.from(node.childNodes, child => inline(child, url)).join('');
  if (node.localName === 'a' && node.getAttribute('href') && clean(text)) {
    const href = new URL(node.getAttribute('href'), url);
    if (['https:', 'http:'].includes(href.protocol)) return '[' + label(text) + '](<' + href.href + '>)';
  }
  return text;
}

export async function generateAgentContent({output, origin, urls}) {
  const index = ['# ' + SITE.name, '> ' + PROJECT_DESCRIPTION, '## When to use this',
    'Use these pages to interpret an occurrence field, prepare a biodiversity CSV or explore the proposed registry. App examples are local fixtures. No public testnet endpoint or hosted API is advertised here.',
    '## Examples', '- How do I normalize eventDate? See [Date normalizer](' + origin + '/en/tools/date-normalizer.md).\n- How do I query findings locally? See [GraphQL examples](' + links.apiGuide + ') and [local setup](' + links.localSetup + ').',
    '## Developer resources', ['docs','deploymentStatus','accessModel','sdkGuide','sdkPlans','repository'].map((key,i) =>
      '- [' + ['Documentation','Deployment status','Read access','TypeScript SDK','SDK plans','GitHub'][i] + '](' + links[key] + ')').join('\n'), '## Pages and articles'];
  const pages = [];
  for (const url of urls) {
    const route = new URL(url).pathname;
    const html = path.join(output, route, 'index.html');
    const {document} = parseHTML(await readFile(html, 'utf8'));
    const md = route === '/en/' ? '/en/index.md' : route.slice(0,-1) + '.md';
    const title = clean(document.title);
    const main = document.querySelector('main') || document.body;
    const blocks = ['# ' + title, '[View the page](' + url + ')', document.querySelector('meta[name="description"]').content];
    for (const row of main.querySelectorAll('.story-row[data-url]')) {
      const link = document.createElement('a');
      link.href = row.dataset.url;
      link.textContent = row.querySelector('span')?.textContent || row.textContent;
      row.replaceWith(link);
    }
    main.querySelectorAll('script,style,nav:not(.developer-links),form,dialog,button,svg,[hidden],.newsletter-signup').forEach(n => n.remove());
    for (const node of main.querySelectorAll('h2,h3,h4,p,li,blockquote,pre,dt,dd,a')) {
      if (node.parentElement.closest('p,li,blockquote,pre,dt,dd,h2,h3,h4,a')) continue;
      const text = clean(inline(node, url));
      if (!text) continue;
      const tag = node.localName;
      blocks.push(tag === 'pre' ? '```\n' + node.textContent + '\n```' :
        (/^h/.test(tag) ? '#'.repeat(Number(tag[1])) + ' ' : tag === 'li' ? '- ' : '') + text);
    }
    const body = blocks.join('\n\n') + '\n';
    await writeFile(path.join(output, md), body);
    if (route === '/en/') await writeFile(path.join(output,'index.md'), body);
    pages.push('- [' + label(title) + '](' + origin + md + ')');
    const source = await readFile(html,'utf8');
    await writeFile(html, source.replace('</head>', '<link rel="alternate" type="text/markdown" href="' + origin + md + '"></head>'));
  }
  await writeFile(path.join(output,'llms.txt'), index.join('\n\n') + '\n\n' + pages.join('\n') + '\n');
}
