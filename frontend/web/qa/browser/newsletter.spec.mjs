import { expect, test } from '@playwright/test';

test('updates section links to the project', async ({ page }) => {
  await page.goto('/en/');
  const section = page.locator('.updates-cta');
  await expect(section.getByRole('link', { name: /Follow on GitHub/ })).toHaveAttribute('href', 'https://github.com/no-hive/darwin_core');
});
