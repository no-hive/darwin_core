import {test,expect} from './helpers.mjs';

test.beforeEach(({},info)=>test.skip(info.project.name!=='desktop','Explicit viewport matrix'));
const root='/en/app/groups/darwin-core-protocol/';
const rules=root+'?tab=rulesets';

test('Groups keep previews closed and expose a single metrics row',async ({page})=>{
  await page.goto('/en/app/groups/');
  await expect(page.getByText(/Read more|Show less/)).toHaveCount(0);
  await expect(page.locator('.groups-directory .identity-mark')).toHaveCount(0);
  await page.goto('/en/app/search/?types=groups');
  await expect(page.locator('.catalog-table tbody tr').first()).toBeVisible();
  await expect(page.locator('.catalog-table .identity-mark')).toHaveCount(0);
  await page.goto(root);
  await expect(page.locator('.group-page-header .identity-mark')).toHaveCount(0);
  await expect(page.locator('.overview-facts tbody tr').nth(1).locator('th,td')).toHaveCount(6);
  await expect(page.locator('#group-research')).toHaveCount(0);
});

test('Group filter closes when the pointer moves away',async ({page})=>{
  await page.goto('/en/app/feed/');
  const menu=page.locator('.main-feed-sidebar details.group-filter-dropdown');
  await menu.locator('summary').click();
  await menu.locator('label').first().click();
  await expect(menu).toHaveAttribute('open','');
  await page.mouse.move(50,200);
  await expect(menu).not.toHaveAttribute('open','');
});

test('Rules draft survives navigation and can be discarded',async ({page})=>{
  await page.goto(rules);
  const action=(name)=>page.getByRole('button',{name,exact:true});
  await action('Propose changes').click();
  const toggle=page.locator('.rules-control .mantine-Switch-input:enabled').first();
  const initial=await toggle.isChecked();
  await toggle.locator('+ .mantine-Switch-track').click();
  expect(await toggle.isChecked()).toBe(!initial);
  const reason=page.locator('.rules-draft-actions textarea');
  await reason.fill('Test proposed policy');
  const overview=page.locator('.work-context-body a').first();
  await overview.click();
  await action('Keep editing').click();
  await expect(reason).toHaveValue('Test proposed policy');
  await overview.click();
  await action('Save and leave').click();
  await expect(page.locator('.overview-facts')).toBeVisible();
  await page.goto(rules);
  await action('Resume draft').click();
  expect(await toggle.isChecked()).toBe(!initial);
  await expect(reason).toHaveValue('Test proposed policy');
  await action('Discard draft').click();
  await expect(action('Propose changes')).toBeVisible();
});

test('Rules guard handles browser back and header navigation',async ({page})=>{
  await page.goto(root);
  await page.locator('.work-context-body a[href*="tab=rulesets"]').click();
  await page.getByText('Propose changes',{exact:true}).click();
  await page.locator('.rules-draft-actions textarea').fill('Unsaved note');
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByText('Keep editing',{exact:true}).click();
  await expect(page).toHaveURL(/tab=rulesets/);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.locator('.app-search-link').click();
  await page.getByText('Leave without saving',{exact:true}).click();
  await expect(page).toHaveURL(/app\/search/);
});

test('Decisions and Research fit the viewport',async ({page})=>{
  for(const width of [701,1024,1051,1280,1440]){
    await page.setViewportSize({width,height:940});
    for(const route of ['groups/mollusks/proposals/specimen-review/','groups/pacific/proposals/evidence-format/','groups/pacific/?tab=voting&proposal=evidence-format','research/pacific-atlas/']){
      await page.goto('/en/app/'+route);
      await page.evaluate(()=>document.fonts.ready);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth),route).toBeLessThanOrEqual(width);
      if(route.startsWith('groups')){
        const summary=await page.locator('.proposal-summary').boundingBox();
        const totals=await page.locator('.proposal-vote-aside').boundingBox();
        expect(summary.width).toBeGreaterThan(width*0.38);
        expect(totals.x>=summary.x+summary.width-1||totals.y>=summary.y+summary.height-1).toBeTruthy();
      }
    }
  }
});

test('Profile avatars have square backgrounds at each size',async ({page})=>{
  for (const [path,size] of [[root+'?tab=members',32],['/en/app/profile/',80],['/en/app/groups/pacific/proposals/evidence-format/',40]]) {
    await page.goto(path);
    const mark=page.locator('.identity-mark').first();
    await expect(mark).toBeVisible();
    await expect(mark).toHaveAttribute('viewBox','0 0 5 5');
    for (const element of [mark,mark.locator('rect').first()]) {
      const bounds=await element.boundingBox();
      expect([bounds.width,bounds.height]).toEqual([size,size]);
    }
  }
});
