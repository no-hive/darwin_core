import {test, expect} from './helpers.mjs';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'App desktop interaction coverage'));

test('dashboard controls remain usable across the main workspaces', async ({page}) => {
  await page.goto('/en/app/feed/');
  await expect(page.getByRole('heading', {name: 'Research activity'})).toBeVisible();
  const firstDate = page.locator('.main-activity-record time').first();
  const latest = await firstDate.getAttribute('datetime');
  await page.getByText('Oldest', {exact: true}).click();
  await expect(firstDate).not.toHaveAttribute('datetime', latest);

  await page.goto('/en/app/search/');
  const search = page.locator('[data-scan-query]');
  await search.fill('maya');
  await expect(page.locator('[data-suggestion]').first()).toBeVisible();
  await search.press('Escape');
  await expect(page.locator('#scan-suggestions')).toBeHidden();
  await search.fill('');
  await page.locator('[data-category="groups"]').click();
  await expect(page.locator('.catalog-table')).toBeVisible();

  await page.goto('/en/app/records/new/');
  await page.getByText('Test finding', {exact: true}).click();
  await page.locator('.mantine-Radio-radio[value="certain"]').check();
  await expect(page.locator('.mantine-Radio-radio[value="certain"]')).toBeChecked();
  await page.getByPlaceholder('Scientific name or demo taxon ID').fill('Poa annua');
  await expect(page.getByPlaceholder('Scientific name or demo taxon ID')).toHaveValue('Poa annua');

  await page.goto('/en/app/profile/');
  await page.locator('.profile-settings-button').click();
  await page.locator('#edit-name').fill('PreviewResearcher');
  await page.getByRole('button', {name: 'Cancel', exact: true}).click();
  await expect(page.locator('#profile-name')).not.toHaveText('PreviewResearcher');
});

test('App stays dark with a previously saved light preference', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('dwc-app-theme', 'light'));
  await page.goto('/en/app/feed/');
  await expect(page.locator('body')).toHaveAttribute('data-app-theme', 'dark');
  await expect(page.locator('.app-theme-toggle, [data-theme-choice], .lang-dropdown')).toHaveCount(0);
  await expect(page.locator('.main-activity-record').first()).toHaveCSS('background-color', 'rgb(21, 26, 23)');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-app-theme', 'dark');
});

test('App controls and tables share the scientific dashboard palette', async ({page}) => {
  await page.goto('/en/app/feed/');
  const chip = page.locator('.feed-filter-chips .mantine-Chip-label').first();
  await expect(chip).toHaveCSS('border-radius', '0px');
  await expect(chip).toHaveCSS('background-color', 'rgb(49, 68, 56)');
  const record = page.locator('.main-activity-record').first();
  await record.hover();
  await expect(record).toHaveCSS('background-color', 'rgb(43, 56, 46)');

  await page.goto('/en/app/records/new/');
  await expect(page.locator('.publication-actions button')).toHaveCSS('background-color', 'rgb(168, 232, 106)');
  await expect(page.locator('.materials-actions button').first()).toHaveCSS('border-radius', '0px');
  await page.goto('/en/app/groups/');
  const cell = page.locator('tbody td').first();
  await expect(cell).toHaveCSS('background-color', 'rgb(21, 26, 23)');
  await cell.hover();
  await expect(cell).toHaveCSS('background-color', 'rgb(43, 56, 46)');
});

test('publication preview highlights empty values until they are entered', async ({page}) => {
  await page.goto('/en/app/records/new/');
  const preview = page.locator('.publication-paragraph');
  await expect(preview.locator('[data-empty]')).toHaveCount(3);
  await expect(preview.getByText('[scientific name]')).toHaveCSS('color', 'rgb(212, 156, 116)');
  await expect(preview.getByText('Darwin Core Protocol')).toHaveCSS('color', 'rgb(183, 220, 167)');
  await page.locator('#finding-scientificName').fill('Poa annua');
  await expect(preview.getByText('Poa annua')).toHaveCSS('color', 'rgb(183, 220, 167)');
  await page.locator('#finding-eventDate input[type=date]').fill('2026-12-29');
  await page.locator('#finding-locality').fill('River bank');
  await expect(preview.locator('[data-empty]')).toHaveCount(0);
  await page.locator('#finding-scientificName').fill('   ');
  await expect(preview.getByText('[scientific name]')).toHaveCSS('color', 'rgb(212, 156, 116)');
});

test('related activities open in a new tab and preserve the group context', async ({page}) => {
  await page.goto('/en/app/groups/pacific/');
  const links = page.locator('.related-activity-link');
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link.locator('.related-activity-arrow')).toBeVisible();
  }
  const publish = page.getByRole('link', {name: 'Publish finding here'});
  await expect(publish).toHaveAttribute('href', '/en/app/records/new/?group=pacific');
  const [tab] = await Promise.all([page.waitForEvent('popup'), publish.click()]);
  await expect(tab).toHaveURL(/\/en\/app\/records\/new\/\?group=pacific/);
  await expect(tab.locator('#finding-groupId')).toHaveValue('Pacific Field Collective');
});

test('search combines removable author, journal and date filters', async ({page}) => {
  await page.goto('/en/app/search/');
  const search = page.locator('[data-scan-query]');
  await search.fill('maya');
  await page.getByRole('button', {name: /From: Maya/i}).first().click();
  await expect(page.locator('.search-filter-chip').filter({hasText: /From: Maya/i})).toBeVisible();
  await expect(page).toHaveURL(/author=/);
  await page.locator('.catalog-advanced summary').click();
  await page.getByLabel('From', {exact: true}).fill('2020-01-01');
  await page.locator('.group-filter-dropdown summary').click();
  const group = page.locator('.group-filter-options input[type="checkbox"]').first();
  await group.check();
  await page.getByRole('button', {name: 'Apply filters'}).click();
  await expect(page.locator('.search-filter-chip').filter({hasText: 'After: 2020-01-01'})).toBeVisible();
  await expect(page.locator('.search-filter-chip').filter({hasText: 'Journal:'})).toBeVisible();
  await expect(page.locator('.search-filter-chip').filter({hasText: /From: Maya/i})).toBeVisible();
  const saved = page.url();
  await page.reload();
  await expect(page).toHaveURL(saved);
  await expect(page.locator('.search-filter-chip').filter({hasText: /From: Maya/i})).toBeVisible();
  await page.getByRole('button', {name: /Remove filter: From: Maya/i}).click();
  await expect(page.locator('.search-filter-chip').filter({hasText: /From: Maya/i})).toHaveCount(0);
  await expect(page.locator('.search-filter-chip').filter({hasText: 'After: 2020-01-01'})).toBeVisible();
});
