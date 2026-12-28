import { expect, test } from '@playwright/test';

test('frozen tools and brand kit are absent from the public site', async ({ page, request }) => {
  for (const route of ['/en/data-tools/', '/en/tools/', '/en/tools/date-normalizer/']) {
    expect((await request.get(route)).status()).toBe(404);
  }
  const brandKit = await request.get('/en/brand-assets/', { maxRedirects: 0 });
  expect(brandKit.status()).toBe(302);
  expect((await request.get('/assets/redesign/workbench.js')).status()).toBe(404);
  await page.goto('/en/');
  const item = page.locator('.redesign-header a[aria-disabled=true]').filter({ hasText: 'Data Tools' });
  expect(await item.getAttribute('href')).toBeNull();
});
