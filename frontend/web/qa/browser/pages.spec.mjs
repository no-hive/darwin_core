import { expect, test } from '@playwright/test';
import { routes, locales } from '../routes.mjs';
import { REDIRECTS } from '../../src/config/redirects.mjs';

for (const route of routes) {
  test(`page ${route} uses its expected shell`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('html')).toHaveAttribute('lang', route.split('/')[1]);
    const app = /^\/(en|es)\/app\//.test(route);
    await expect(page.locator(app ? 'body > .app-header' : 'body > .redesign-header')).toHaveCount(1);
    await expect(page.locator(app ? 'body > .site-footer' : 'body > .redesign-footer')).toHaveCount(1);
    await expect(page.locator(app ? '.redesign-header' : '.app-header')).toHaveCount(0);
  });
}

test('public navigation opens and closes with keyboard or touch', async ({ page }) => {
  await page.goto('/en/');
  const header = page.locator('.redesign-header');
  const panel = header.locator('.panel');
  const toggle = header.locator('.menu-toggle');
  if (await toggle.isVisible()) {
    await toggle.tap();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('link', { name: 'Vision', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
  } else {
    const explore = header.getByRole('button', { name: 'Explore' });
    await explore.focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel.getByRole('link', { name: 'Vision', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(explore).toBeFocused();
    await explore.hover();
    const unavailable = panel.locator('a[aria-disabled=true]').first();
    await unavailable.hover();
    await expect(unavailable).toHaveCSS('opacity', '1');
    expect(await unavailable.getAttribute('href')).toBeNull();
    await expect(unavailable).toHaveCSS('filter', 'brightness(1.22)');
    await unavailable.click({ force: true });
    await expect(page).toHaveURL(/\/en\/$/);
  }
});

for (const lang of locales) {
  test(`blog preview opens an article with the public shell (${lang})`, async ({ page }) => {
    await page.goto(`/${lang}/blog/`);
    const row = page.locator('.story-row').nth(1);
    const href = await row.getAttribute('data-url');
    const layout = await page.locator('.writing-layout').evaluate(element => (
      getComputedStyle(element).gridTemplateColumns
    ));
    const rowBefore = await row.boundingBox();
    await row.focus();
    expect((await row.boundingBox()).x).toBe(rowBefore.x);
    expect(await page.locator('.writing-layout').evaluate(element => (
      getComputedStyle(element).gridTemplateColumns
    ))).toBe(layout);
    const preview = page.locator('#featured-preview');
    await expect(preview).toHaveAttribute('href', href);
    await preview.click();
    await expect(page).toHaveURL(new RegExp(href + '$'));
    await expect(page.locator('.article-body')).toBeVisible();
    await expect(page.locator('body > .redesign-header')).toBeVisible();
  });
}

test('hover highlights the blog row and updates its preview', async ({ page }) => {
  await page.goto('/en/blog/');
  const preview = page.locator('#featured-preview');
  const originalHref = await preview.getAttribute('href');
  const row = page.locator('.story-row').nth(1);
  const originalBackground = await row.evaluate(element => getComputedStyle(element).backgroundColor);
  await row.hover();
  await expect(row).not.toHaveCSS('background-color', originalBackground);
  await expect(row).toHaveCSS('filter', 'none');
  await expect(row).toHaveCSS('animation-name', 'none');
  await expect(row).toHaveCSS('box-shadow', /rgb\(168, 232, 106\)/);
  const href = await row.getAttribute('data-url');
  expect(href).not.toBe(originalHref);
  await expect(preview).toHaveAttribute('href', href);
  await expect(preview.locator('h2')).toHaveText(await row.getAttribute('data-title'));
  await expect(preview.locator('img')).toHaveAttribute('src', await row.getAttribute('data-image'));
});

test('preview hover changes the image, surface and arrow without highlighting the frame', async ({ page }) => {
  await page.goto('/en/blog/');
  const preview = page.locator('.featured-card');
  const frame = await preview.evaluate(card => {
    const style = getComputedStyle(card);
    return { border: style.borderColor, shadow: style.boxShadow, background: style.backgroundColor };
  });
  const arrow = preview.locator('.featured-arrow');
  const arrowBackground = await arrow.evaluate(element => getComputedStyle(element).backgroundColor);
  await preview.hover();
  await expect(preview).toHaveCSS('border-color', frame.border);
  await expect(preview).toHaveCSS('box-shadow', frame.shadow);
  await expect(preview).toHaveCSS('filter', 'none');
  await expect(preview).not.toHaveCSS('background-color', frame.background);
  await expect(preview.locator('img')).toHaveCSS('filter', 'brightness(1.06)');
  await expect(arrow).not.toHaveCSS('background-color', arrowBackground);
});

test('public menu keeps the original accents by section', async ({ page }) => {
  await page.goto('/en/');
  const accents = await page.locator('.redesign-header .panel .card').evaluateAll(cards => (
    Object.fromEntries(cards.map(card => [card.id, getComputedStyle(card).getPropertyValue('--accent').trim()]))
  ));
  expect(accents).toEqual({
    'panel-explore': '#a8e86a',
    'panel-team': '#ffc247',
    'panel-scientists': '#a8e86a',
    'panel-organizations': '#ffc247',
    'panel-developers': '#6d91ff',
  });
});

for (const [from, to] of Object.entries(REDIRECTS)) {
  test('HTTP redirect ' + from, async ({ request, baseURL }) => {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(302);
    expect(response.headers().location).toBe(new URL(to, baseURL).href);
  });
}
