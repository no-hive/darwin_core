// Portable QA only. Managed Sites previews must use sites-preview.
import worker from '../src/worker.mjs';
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from './artifacts.mjs';
if (process.env.SITES_MANAGED_LINUX_CONTAINER === '1') throw Error('Use the supported Sites preview in managed Linux.');
const root = path.join(ROOT, 'dist');
const port = Number(process.env.QA_PORT || 4173);
const mime = { '.xml':'application/xml', '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
export const ASSETS = {
  async fetch(input) {
    const request = input instanceof Request ? input : new Request(input);
    try {
      const url = new URL(request.url);
      let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
      if (!file.startsWith(root + path.sep) && file !== root) return new Response(null,{status:403});
      if ((await stat(file)).isDirectory()) {
        if (!url.pathname.endsWith('/')) {
          url.pathname += '/';
          return Response.redirect(url,301);
        }
        file = path.join(file, 'index.html');
      }
      return new Response(request.method === 'HEAD' ? null : await readFile(file), {
        headers:{'Content-Type':mime[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-store'}
      });
    } catch { return new Response('Not found',{status:404}); }
  }
};
if (import.meta.main || process.argv[1]?.endsWith('/start-local.mjs')) {
  if(process.argv[1]?.endsWith('/start-local.mjs')) {
    try { process.loadEnvFile(path.join(ROOT,'.dev.vars')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  http.createServer(async (request, response) => {
    const url = new URL(request.url,'http://127.0.0.1:' + port);
    const options={method:request.method,headers:request.headers};
    if(request.method!=='GET' && request.method!=='HEAD'){options.body=request;options.duplex='half';}
    const result = await worker.fetch(new Request(url,options),{ASSETS,RESEND_API_KEY:process.env.RESEND_API_KEY,TURNSTILE_SECRET:process.env.TURNSTILE_SECRET,TURNSTILE_SITE_KEY:process.env.TURNSTILE_SITE_KEY});
    response.writeHead(result.status,Object.fromEntries(result.headers));
    response.end(Buffer.from(await result.arrayBuffer()));
  }).listen(port, '127.0.0.1', () => console.log(`QA preview: http://127.0.0.1:${port}`));
}
