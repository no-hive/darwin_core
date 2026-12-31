import {test,expect} from '@playwright/test';

const pages=[
  ['Home','/en/'],['Vision','/en/vision/'],['About','/en/about/'],
  ['Media','/en/blog/'],['Donate','/en/support/'],['Developers','/en/developers/'],
];

test('public pages share the compact heading scale without changing navigation',async({page,isMobile})=>{
  await page.route('https://subscribe-forms.beehiiv.com/**',route=>route.abort());
  let article;
  for(const [name,url] of pages){
    await page.goto(url);
    await page.evaluate(()=>document.fonts.ready);
    const h1=page.locator('main h1');
    await expect(h1).toHaveCSS('font-size',`${isMobile?(name==='Home'?32:36):48}px`);
    await expect(h1).toHaveCSS('font-weight','600');
    expect(await h1.evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Work Sans');
    const footer=page.locator('.redesign-footer .footer-columns a').first();
    await expect(footer).toHaveCSS('font-size','14px');
    if(!isMobile)await expect(page.locator('.redesign-header .trigger').first()).toHaveCSS('font-size','14px');
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
    expect(overflow,name+' must fit the viewport').toBe(false);
    if(name==='Media'){
      article=await page.locator('#featured-preview').getAttribute('href');
      await expect(page.locator('.story-row > span').first()).toHaveCSS('font-size','16px');
    }
    if(name==='Home'||name==='Vision'){
      const title=page.locator(name==='Home'?'.updates-content h2':'.vision-cta h2');
      await expect(title).toHaveCSS('font-size',`${isMobile?28:40}px`);
      await expect(title).toHaveCSS('font-weight','600');
    }
    if(name==='Developers'){
      await expect(page.locator('.developer-links a > span').first()).toHaveCSS('font-size',`${isMobile?20:24}px`);
      await expect(page.locator('.developer-copy h1 span')).toHaveCSS('font-size',`${isMobile?36:48}px`);
    }
  }
  expect(article).toBeTruthy();
  await page.goto(article);
  await page.evaluate(()=>document.fonts.ready);
  await expect(page.locator('main h1')).toHaveCSS('font-size',`${isMobile?36:48}px`);
  await expect(page.locator('.article-body p').first()).toHaveCSS('font-size',`${isMobile?16:18}px`);
  await expect(page.locator('.article-body h2').first()).toHaveCSS('font-weight','600');
});

test('App retains its own typography',async({page})=>{
  await page.goto('/en/app/search/');
  expect(await page.locator('body').evaluate(el=>el.classList.contains('public-site'))).toBe(false);
  expect(await page.locator('link[href="/assets/redesign/typography.css"]').count()).toBe(0);
  await expect(page.locator('main.mantine-app')).toBeVisible();
});
