import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
test('two members capture knowledge, review a link and release a separate public copy',async({browser})=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL!,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,service=process.env.TEST_SERVICE_ROLE_KEY!;
 expect(url).toMatch(/^http:\/\/(127\.0\.0\.1|localhost):/);
 const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const suffix=Date.now().toString();const password='Test-only-password-2026!';
 const emails=['owner','member','outsider'].map(x=>x+'-'+suffix+'@example.test');
 for(const email of emails){const r=await admin.auth.admin.createUser({email,password,email_confirm:true});expect(r.error).toBeNull()}
 const clients=await Promise.all(emails.map(async email=>{const c=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const r=await c.auth.signInWithPassword({email,password});expect(r.error).toBeNull();return c}));
 const [a,b,c]=clients;
 const ownerContext=await browser.newContext(),memberContext=await browser.newContext(),guestContext=await browser.newContext();
 try{
  const owner=await ownerContext.newPage(),member=await memberContext.newPage(),guest=await guestContext.newPage();
  async function signIn(page:typeof owner,email:string){await page.goto('/');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByRole('button',{name:'Sign out'})).toBeVisible()}
  await signIn(owner,emails[0]);await owner.getByText('Create or join a private community',{exact:true}).click();await owner.getByLabel('Community name').fill('Curious Minds '+suffix);await owner.getByRole('button',{name:'Create community',exact:true}).click();await expect(owner.getByRole('button',{name:'Generate invitation'})).toBeVisible();
  await owner.getByRole('button',{name:'Generate invitation'}).click();const invite=owner.getByLabel(/Single-use token/);await expect(invite).not.toHaveValue('');const token=await invite.inputValue();
  await signIn(member,emails[1]);await member.getByText('Create or join a private community',{exact:true}).click();await member.getByLabel('Invitation token').fill(token);await member.getByRole('button',{name:'Join community',exact:true}).click();await expect(member.getByRole('navigation',{name:'Workspace'})).toBeVisible();
  await member.getByRole('navigation').getByRole('button',{name:'Library',exact:true}).click();await member.getByRole('button',{name:'Add source',exact:true}).click();await member.getByLabel('Title',{exact:true}).fill('Systems book '+suffix);await member.getByRole('button',{name:'Save to community'}).click();await expect(member.getByText('Knowledge captured. Explore it in Universe.')).toBeVisible();
  await member.getByRole('navigation').getByRole('button',{name:'Library',exact:true}).click();await member.getByRole('button',{name:'Capture insight'}).click();await member.getByLabel('Title',{exact:true}).fill('Feedback insight '+suffix);await member.getByLabel('Why are these connected?').fill('Insight derived from source');await member.getByRole('button',{name:'Save to community'}).click();await expect(member.getByText('Knowledge captured with proposed connections.',{exact:false})).toBeVisible();
  const scope=await a.from('communities').select('id').single();expect(scope.error).toBeNull();const cid=scope.data!.id;
  const proposed=await a.from('edges').select('id,status').eq('community_id',cid).single();expect(proposed.error).toBeNull();expect(proposed.data!.status).toBe('proposed');
  expect((await b.rpc('review_edge',{p_edge:proposed.data!.id,p_status:'accepted'})).error).not.toBeNull();
  expect((await a.rpc('review_edge',{p_edge:proposed.data!.id,p_status:'accepted'})).error).toBeNull();
  const hidden=await c.from('nodes').select('id').eq('community_id',cid);expect(hidden.error).toBeNull();expect(hidden.data).toEqual([]);
  const pub=await a.rpc('capture_knowledge',{p_community:cid,p_kind:'publication',p_title:'Private draft '+suffix,p_body:'Private text',p_source_type:null,p_source_url:null,p_locator:'',p_targets:[],p_explanation:''});expect(pub.error).toBeNull();
  expect((await b.rpc('release_article',{p_community:cid,p_node:pub.data,p_title:'Unauthorized',p_body:'No'})).error).not.toBeNull();
  const release=await a.rpc('release_article',{p_community:cid,p_node:pub.data,p_title:'Public edition '+suffix,p_body:'Reviewed public text'});expect(release.error).toBeNull();
  await guest.goto('/read/'+release.data);await expect(guest.getByRole('heading',{name:'Public edition '+suffix})).toBeVisible();await expect(guest.getByText('Private text',{exact:true})).toHaveCount(0);
  expect((await a.rpc('withdraw_article',{p_community:cid,p_node:pub.data})).error).toBeNull();await guest.reload();await expect(guest.getByRole('heading',{name:'Public edition '+suffix})).toHaveCount(0);
 }finally{await ownerContext.close();await memberContext.close();await guestContext.close()}
});
