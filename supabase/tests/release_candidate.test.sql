begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,auth;
select plan(22);
insert into auth.users(id,email) values
 ('12000000-0000-4000-8000-000000000001','rc-owner@example.test'),
 ('12000000-0000-4000-8000-000000000002','rc-member@example.test'),
 ('12000000-0000-4000-8000-000000000003','rc-outsider@example.test');
insert into public.communities(id,name,created_by) values
 ('22000000-0000-4000-8000-000000000001','RC A','12000000-0000-4000-8000-000000000001'),
 ('22000000-0000-4000-8000-000000000002','RC B','12000000-0000-4000-8000-000000000003');
insert into public.memberships values
 ('22000000-0000-4000-8000-000000000001','12000000-0000-4000-8000-000000000001','owner'),
 ('22000000-0000-4000-8000-000000000001','12000000-0000-4000-8000-000000000002','member'),
 ('22000000-0000-4000-8000-000000000002','12000000-0000-4000-8000-000000000003','owner');
insert into public.nodes(id,community_id,kind,title,body,created_by) values
 ('32000000-0000-4000-8000-000000000001','22000000-0000-4000-8000-000000000001','publication','Original title','Private manuscript','12000000-0000-4000-8000-000000000001'),
 ('32000000-0000-4000-8000-000000000002','22000000-0000-4000-8000-000000000001','publication','Member publication','Member private text','12000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub='12000000-0000-4000-8000-000000000001';
select is(public.edit_knowledge('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000001',1,'Edited title','Private revised manuscript',''),2,'author edit increments revision');
select is((select body from public.node_revisions where node_id='32000000-0000-4000-8000-000000000001'),'Private manuscript','prior version retained');
select throws_ok($q$select public.edit_knowledge('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000001',1,'Conflict','','')$q$,'42501','Edit conflict or forbidden','stale edit refused');
select throws_ok($q$select public.edit_knowledge('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000002',1,'Unauthorized','','')$q$,'42501','Edit conflict or forbidden','owner cannot edit member manuscript');
select throws_ok($q$select public.release_article('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000002','Public','Text')$q$,'42501','Only an owner may release their own publication','owner cannot release another author');
select lives_ok($q$select public.release_article('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000001','Reviewed edition','Public text only')$q$,'owner releases separately reviewed copy');
select is((select body from public.public_articles),'Public text only','private content not copied');
set local role anon;
select is((select count(*) from public.public_articles),1::bigint,'anonymous can read released copy');
select throws_ok($q$select * from public.article_release_links$q$,'42501',null,'anonymous cannot access private mapping');
select throws_ok($q$select * from public.node_revisions$q$,'42501',null,'anonymous cannot read revisions');
set local role authenticated;
set local request.jwt.claim.sub='12000000-0000-4000-8000-000000000002';
select throws_ok($q$select public.release_article('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000002','Member release','Text')$q$,'42501','Forbidden','member cannot publish publicly');
select lives_ok($q$insert into public.knowledge_bookmarks(community_id,node_id,user_id) values('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000001',auth.uid())$q$,'member can bookmark');
select lives_ok($q$insert into public.knowledge_reports(community_id,node_id,reporter,reason) values('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000001',auth.uid(),'Review requested')$q$,'member can report');
select is((with changed as (update public.knowledge_reports set status='resolved' returning id) select count(*) from changed),0::bigint,'member cannot resolve reports');
select throws_ok($q$select public.revoke_pending_invites('22000000-0000-4000-8000-000000000001')$q$,'42501','Forbidden','member cannot revoke invitations');
set local request.jwt.claim.sub='12000000-0000-4000-8000-000000000003';
select is((select count(*) from public.node_revisions),0::bigint,'cross-tenant revision hidden');
select is((select count(*) from public.article_release_links),0::bigint,'cross-tenant private mapping hidden');
set local request.jwt.claim.sub='12000000-0000-4000-8000-000000000001';
select is((select count(*) from public.knowledge_bookmarks),0::bigint,'owner cannot read member bookmark');
select lives_ok($q$update public.knowledge_reports set status='resolved' where status='open'$q$,'owner resolves reports');
select is((select status from public.knowledge_reports),'resolved','moderation status persisted');
select lives_ok($q$select public.withdraw_article('22000000-0000-4000-8000-000000000001','32000000-0000-4000-8000-000000000001')$q$,'owner withdraws public copy');
select is((select count(*) from public.public_articles),0::bigint,'withdrawal removes public copy');
select * from finish();
rollback;
