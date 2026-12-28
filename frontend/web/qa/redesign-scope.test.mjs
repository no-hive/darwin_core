import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/worker.mjs';

test('home serves its Markdown when requested', async () => {
  const origin = 'https://example.test';
  const assets = [];
  const env = { ASSETS: {
    async fetch(request) {
      const { pathname } = new URL(request.url);
      assets.push(pathname);
      const file = pathname === '/en/' ? '/en/index.html' : pathname;
      return new Response(await readFile('dist' + file, 'utf8'));
    },
  } };
  const response = await worker.fetch(new Request(origin + '/en/', {
    headers: { Accept: 'text/markdown' },
  }), env);
  assert.equal(response.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.match(await response.text(), /^# .*Darwin Core Protocol/);
  assert.deepEqual(assets, ['/en/', '/en/index.md']);
});
