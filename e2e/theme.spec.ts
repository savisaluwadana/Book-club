import {test,expect} from '@playwright/test';

for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 test('white editorial landing theme at '+viewport.width+'px',async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Enter the society'})).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(page.locator('html')).toHaveCSS('color-scheme','light');
  await expect(page.getByLabel('Email',{exact:true})).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(page.getByRole('button',{name:'Sign in',exact:true})).toHaveCSS('background-color','rgb(191, 229, 124)');
  await page.getByLabel('Email',{exact:true}).focus();
  await expect(page.getByLabel('Email',{exact:true})).toHaveCSS('outline-color','rgb(82, 122, 43)');
  const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
  expect(fits).toBe(true);
 });
}
