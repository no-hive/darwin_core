import {test,expect} from '@playwright/test';
test('public navigation, Discord and the mobile menu remain usable',async({page,isMobile})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://subscribe-forms.beehiiv.com/**',route=>route.abort());
  await page.goto('/en/');
  if(isMobile) await page.locator('.menu-toggle').click();
  else await page.getByRole('button',{name:'Community',exact:true}).click();
  const discord=page.getByRole('link',{name:'Join Discord'});
  await expect(discord).toBeVisible();
  await expect(discord).toHaveAttribute('href','https://discord.gg/73Y4r2X7X');
  await expect(discord).not.toContainText('Soon');
  await page.goto('/en/vision/');
  await expect(page.locator('h1')).toBeVisible();
  expect(errors).toEqual([]);
});
test('App search filters and observation preview respond to input',async({page})=>{
  await page.goto('/en/app/search/');
  const field=page.locator('[data-scan-query]');await field.fill('maya');
  await expect(page.locator('[data-suggestion]').first()).toBeVisible();
  await page.goto('/en/app/records/new/');
  await page.locator('#finding-scientificName').fill('Poa annua');
  await expect(page.locator('.publication-paragraph')).toContainText('Poa annua');
});
