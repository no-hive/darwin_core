import {test,expect} from './helpers.mjs';

test.beforeEach(({},info) => test.skip(info.project.name !== 'desktop','Explicit viewport matrix'));

test('HTTP homepage keeps query and fragment', async ({page}) => {
  await page.goto('/?source=test#top');
  await expect(page).toHaveURL(/\/en\/concept\/\?source=test#top$/);
  await expect(page.locator('main h1')).toBeVisible();
});

test('Research and search stay reachable across tablet breakpoints', async ({page}) => {
  await page.goto('/en/app/research/pacific-atlas/');
  const search = page.locator('.app-search-link');
  for (const width of [701,800,801,1024,1050,1051,1100,1101,1280,1440]) {
    await page.setViewportSize({width,height:960});
    await search.click({trial:true,timeout:3000});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('Explorer keeps its banner height and shows results directly after filters',async ({page}) => {
  await page.setViewportSize({width:1440,height:960});
  await page.goto('/en/app/search/');
  await page.evaluate(()=>document.fonts.ready);
  const banner = page.locator('.explorer-banner');
  const height = (await banner.boundingBox()).height;
  for(const category of ['profiles','groups','research','records']){
    await page.locator('[data-category="'+category+'"]').click();
    await expect(page.locator('.catalog-advanced + .search-results-area .catalog-table')).toBeVisible();
    await expect(page.locator('.search-results-area h2')).toHaveCount(0);
    expect((await banner.boundingBox()).height).toBe(height);
  }
  await page.screenshot({path:'qa/results/explorer.png'});
  const input = page.locator('#app-search-query');
  await input.fill('a');
  const panel = page.locator('.search-suggestion-panel');
  await expect(panel).toBeVisible();
  await input.press('Escape');
  await expect(panel).toBeHidden();
  await expect(input).toBeFocused();
});

test('Workspace smoke test across desktop, tablet and mobile gate',async ({page}) => {
  for(const width of [1280,820,390]) {
    await page.setViewportSize({width,height:900});
    for(const route of ['', 'records/', 'records/new/', 'records/view/', 'records/reef-coral/', 'groups/', 'groups/mollusks/?tab=members', 'groups/mollusks/?tab=journal', 'groups/mollusks/?tab=voting', 'groups/mollusks/?tab=rulesets', 'profile/', 'search/?q=qzxwzz']) {
      await page.goto('/en/app/' + route);
      await page.evaluate(()=>document.fonts.ready);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth),route).toBeLessThanOrEqual(width);
    }
  }
});

test('Long nicknames wrap below the avatar and settings',async ({page}) => {
  await page.setViewportSize({width:1280,height:960});
  await page.goto('/en/app/profile/');
  const settings = page.locator('.profile-settings-button');
  await settings.click();
  const name = 'A'.repeat(96);
  await page.locator('#edit-name').fill(name);
  await page.locator('#profile-editor button[type=submit]').click();
  const heading = page.locator('#profile-name');
  await expect(heading).toHaveText(name);
  await expect(settings).toBeInViewport();
  await page.screenshot({path:'qa/results/nickname.png'});
  await expect(settings).toBeVisible();
  expect((await heading.boundingBox()).y).toBeGreaterThan((await settings.boundingBox()).y);
  expect(await heading.evaluate(node=>node.scrollWidth<=node.clientWidth)).toBeTruthy();
});
