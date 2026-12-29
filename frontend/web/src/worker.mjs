import {REDIRECTS} from './config/redirects.mjs';
import {subscribe,turnstileConfig} from './newsletter-api.mjs';

function wantsMarkdown(accept) {
  const weights = new Map();
  for (const part of (accept || '').toLowerCase().split(',')) {
    const [type,...params] = part.trim().split(/\s*;\s*/);
    const q = params.find(value => value.startsWith('q='));
    weights.set(type, q ? Number(q.slice(2)) : 1);
  }
  return (weights.get('text/markdown') || 0) > (weights.get('text/html') || 0);
}

function redirect(target, url) {
  const next = new URL(target, url);
  if (url.origin === next.origin) next.search = url.search;
  return Response.redirect(next, 302);
}

async function serve(request, env) {
  const {ASSETS}=env;
  const url = new URL(request.url);
  const route = url.pathname;
  if (route === '/api/subscribe' || route === '/api/subscribe/') return subscribe(request, env);
  if (route === '/api/turnstile-config') return turnstileConfig(request, env);
  const key = route.endsWith('/') ? route : route + '/';
  if (Object.hasOwn(REDIRECTS,key)) return redirect(REDIRECTS[key],url);
  const explicit = route.endsWith('.md');
  const markdown = explicit || wantsMarkdown(request.headers.get('accept'));
  const home = route === '/en/';
  const page = home || /^\/(en|es)\/(?!app\/)[a-zA-Z0-9_/-]+\/$/.test(route);
  const twin = home ? '/en/index.md' : route.slice(0,-1) + '.md';
  let response = await ASSETS.fetch(request);
  if (response.status === 404 && /^\/(en|es)\/blog\/[\w-]+\/?$/.test(route)) {
    const state = await ASSETS.fetch(new URL('/publication.json',url));
    const target = state.ok && (await state.json()).redirects?.[key];
    if (target && /^\/(en|es)\/blog\/[\w-]+\/$/.test(target)) return redirect(target,url);
  }
  if (response.ok && page && markdown) {
    const alternate = new URL(url);
    alternate.pathname = twin;
    response = await ASSETS.fetch(new Request(alternate,request));
  }
  const headers = new Headers(response.headers);
  if (page || response.status === 404) {
    headers.append('Vary','Accept');
    headers.set('Cache-Control','no-cache');
  }
  if (response.status === 404 && markdown) {
    return new Response(request.method === 'HEAD' ? null : '# Page not found\n\nFind available resources in the [site index](/llms.txt).\n',
      {status:404,headers:{'Content-Type':'text/markdown; charset=utf-8',Vary:'Accept','Cache-Control':'no-cache'}});
  }
  if (response.ok && page) {
    headers.append('Link','</sitemap.xml>; rel="sitemap", <' + twin + '>; rel="alternate"; type="text/markdown"');
  }
  if (response.ok && (explicit || (page && markdown))) headers.set('Content-Type','text/markdown; charset=utf-8');
  if (route === '/llms.txt') headers.set('Content-Type','text/plain; charset=utf-8');
  if (route === '/publication.json') headers.set('Cache-Control','no-store');
  return new Response(response.body,{status:response.status,headers});
}
export default {
  async fetch(request,env) {
    const response = await serve(request,env);
    if (env.PUBLIC_ORIGIN && new URL(request.url).origin !== env.PUBLIC_ORIGIN) {
      const preview = new Response(response.body,response);
      preview.headers.set('X-Robots-Tag','noindex');
      return preview;
    }
    return response;
  }
};
