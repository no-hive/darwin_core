import {expect, test} from '@playwright/test';
import {routes} from '../routes.mjs';

const publicRoutes = routes.filter(route => !/^\/(en|es)\/app\//.test(route));

for (const route of publicRoutes) {
  test(`public page fits a narrow screen: ${route}`, async ({page}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile coverage runs in the touch project.');
    await page.setViewportSize({width: 320, height: 700});
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth + 1));
    await expect(page.locator('main h1')).toBeVisible();
    const menu = page.locator('.redesign-header .menu-toggle');
    await menu.tap();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.redesign-header .panel')).toBeVisible();
  });
}

test('founder contact handles are visible on touch screens', async ({page}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile coverage runs in the touch project.');
  await page.setViewportSize({width: 320, height: 700});
  await page.goto('/en/about/');
  for (const text of ['no-hive@tutamail.com', '@no_hive']) {
    const label = page.locator('.about-social .social-label', {hasText: text});
    await expect(label).toHaveCSS('opacity', '1');
    const box = await label.boundingBox();
    expect(box.width).toBeGreaterThan(0);
    expect(box.x + box.width).toBeLessThanOrEqual(321);
  }
});
