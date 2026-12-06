import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';

test('signed-in owner workspace fits narrow screens across all sections',async({browser})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,service=process.env.TEST_SERVICE_ROLE_KEY!;
 expect(url).toMatch(/^http:\/\/(127\.0\.0\.1|localhost):/);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const email='mobile-'+Date.now()+'@example.test',password='Test-only-mobile-password!';
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true});expect(created.error).toBeNull();
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 expect((await client.auth.signInWithPassword({email,password})).error).toBeNull();
 const name='Mobile community '+ 'LongName'.repeat(10);
 const community=await client.rpc('create_community',{p_name:name});expect(community.error).toBeNull();
 for(const [kind,title] of [['source','Source'+ 'LongWord'.repeat(19)],['concept','Feedback loops'],['research','Research question'],['publication','Community article']]){
  const r=await client.rpc('capture_knowledge',{p_community:community.data,p_kind:kind,p_title:title,p_body:'A long unbroken value '+ 'Unbroken'.repeat(100),p_source_type:kind==='source'?'book':null,p_source_url:null,p_locator:'',p_targets:[],p_explanation:''});expect(r.error).toBeNull();
 }
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
  const page=await context.newPage();await page.goto('/');
  await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('button',{name:'Sign out',exact:true})).toBeVisible();
  const nav=page.getByRole('navigation',{name:'Workspace'});
  await expect(nav).toBeVisible({timeout:15000});
  await expect(page.locator('.workspace-content > .eyebrow').first()).toHaveText(name+' / Home');
  const picker=nav.getByRole('combobox',{name:'Workspace section',exact:true});await expect(picker).toBeVisible();
  const sections=['Home','Universe','Discover','Library','Collider','Perspectives','Laboratory','Expeditions','Journal','My Mind','History','Saved','Admin'];
  for(const width of [320,390,768]){
   await page.setViewportSize({width,height:844});
   for(const section of sections){
    await picker.selectOption(section);await expect(page.locator('.workspace-content > .eyebrow').first()).toHaveText(name+' / '+section);
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),{message:section+' must fit '+width+'px'}).toBe(true);
   }
   await picker.selectOption('Universe');await expect(page.getByRole('button',{name:'Fit view',exact:true})).toBeEnabled();
   await page.getByRole('button',{name:'Fit view',exact:true}).click();
   const graph=page.locator('.graph').first();await expect(graph).toBeVisible();
   expect((await graph.boundingBox())!.width).toBeLessThanOrEqual(width);
   await page.getByRole('button',{name:'+ Contribute',exact:true}).click();
   await expect(page.getByRole('heading',{name:'Capture knowledge'})).toBeVisible();
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
   await page.getByRole('button',{name:'Close',exact:true}).click();
  }
  await page.setViewportSize({width:1280,height:900});
  await expect(picker).toBeHidden();
  await expect(page.getByRole('navigation',{name:'Workspace'}).getByRole('button',{name:'Universe',exact:true})).toBeVisible();
 }finally{await context.close()}
});
