begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;
select plan(14);
-- Isolated fixtures; rollback at end. Test as authenticated callers, not service role.
insert into auth.users(id,email) values
 ('10000000-0000-4000-8000-000000000001','owner-a@example.test'),
 ('10000000-0000-4000-8000-000000000002','member-a@example.test'),
 ('10000000-0000-4000-8000-000000000003','owner-b@example.test');
insert into public.communities(id,name,created_by) values
 ('20000000-0000-4000-8000-000000000001','Community A','10000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000002','Community B','10000000-0000-4000-8000-000000000003');
insert into public.memberships values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','owner'),
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','member'),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','owner');
insert into public.nodes(id,community_id,kind,title,source_type,created_by) values
 ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','source','Systems book','book','10000000-0000-4000-8000-000000000001'),
 ('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','source','Private B source','book','10000000-0000-4000-8000-000000000003');
insert into public.nodes(id,community_id,kind,title,created_by) values
 ('30000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000001','concept','feedback loops','10000000-0000-4000-8000-000000000001');
set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
select is((select count(*) from public.communities),1::bigint,'member sees only own community');
select is((select count(*) from public.nodes where community_id='20000000-0000-4000-8000-000000000002'),0::bigint,'other tenant nodes hidden');
select lives_ok($q$select public.capture_knowledge('20000000-0000-4000-8000-000000000001','contribution','Feedback insight','A member observation',null,null,'Chapter 1',array['30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000003']::uuid[],'Source and concept are related')$q$,'member captures linked insight');
select is((select count(*) from public.nodes where title='Feedback insight'),1::bigint,'insight persists once');
select is((select count(*) from public.edges where from_id=(select id from public.nodes where title='Feedback insight')),2::bigint,'both edges persisted');
select is((select relation from public.edges where to_id='30000000-0000-4000-8000-000000000001'),'DERIVED_FROM','source relationship typed');
select is((select count(*) from public.edges where status='proposed'),2::bigint,'new edges require review');
select throws_ok($q$select public.capture_knowledge('20000000-0000-4000-8000-000000000001','contribution','Must roll back','test',null,null,'',array['30000000-0000-4000-8000-000000000002']::uuid[],'invalid')$q$,'23503','Invalid linked node','cross-tenant capture rejected');
select is((select count(*) from public.nodes where title='Must roll back'),0::bigint,'failed capture rolls back node');
select throws_ok($q$select public.capture_knowledge('20000000-0000-4000-8000-000000000002','concept','Forbidden','',null,null,'','{}'::uuid[],'')$q$,'42501','Forbidden','nonmember capture rejected');
select throws_ok($q$select public.review_edge((select id from public.edges limit 1),'accepted')$q$,'P0001','Forbidden','member cannot approve edges');
select throws_ok($q$select public.issue_invite('20000000-0000-4000-8000-000000000001')$q$,'P0001','Forbidden','member cannot issue invitations');
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
select lives_ok($q$select public.review_edge((select id from public.edges where relation='DERIVED_FROM'),'accepted')$q$,'owner can approve source edge');
select is((select count(*) from public.edges where status='accepted'),1::bigint,'review changes status');
select * from finish();
rollback;
