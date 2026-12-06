begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,auth;
select plan(15);
insert into auth.users(id,email) values
 ('11000000-0000-4000-8000-000000000001','exp-owner@example.test'),
 ('11000000-0000-4000-8000-000000000002','exp-member@example.test'),
 ('11000000-0000-4000-8000-000000000003','exp-outsider@example.test');
insert into public.communities(id,name,created_by) values
 ('21000000-0000-4000-8000-000000000001','Expedition A','11000000-0000-4000-8000-000000000001'),
 ('21000000-0000-4000-8000-000000000002','Expedition B','11000000-0000-4000-8000-000000000003');
insert into public.memberships values
 ('21000000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','owner'),
 ('21000000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000002','member'),
 ('21000000-0000-4000-8000-000000000002','11000000-0000-4000-8000-000000000003','owner');
insert into public.nodes(id,community_id,kind,title,source_type,created_by) values
 ('31000000-0000-4000-8000-000000000001','21000000-0000-4000-8000-000000000001','source','Systems book','book','11000000-0000-4000-8000-000000000001'),
 ('31000000-0000-4000-8000-000000000002','21000000-0000-4000-8000-000000000002','source','Other community source','book','11000000-0000-4000-8000-000000000003');
set local role authenticated;
set local request.jwt.claim.sub='11000000-0000-4000-8000-000000000001';
select lives_ok($q$select public.create_expedition('21000000-0000-4000-8000-000000000001','Systems journey','Learn together','[{"title":"Read","node_id":"31000000-0000-4000-8000-000000000001"},{"title":"Reflect"}]'::jsonb)$q$,'member creates expedition atomically');
select is((select count(*) from public.expedition_steps),2::bigint,'two steps persisted');
select is((select title from public.expedition_steps where position=2),'Reflect','ordered steps persisted');
select throws_ok($q$select public.create_expedition('21000000-0000-4000-8000-000000000001','Invalid journey','','[{"title":"Read","node_id":"31000000-0000-4000-8000-000000000002"}]'::jsonb)$q$,'23503','Invalid step source','cross-community node rejected');
select is((select count(*) from public.expeditions where title='Invalid journey'),0::bigint,'invalid journey rolled back');
set local request.jwt.claim.sub='11000000-0000-4000-8000-000000000002';
select is((select count(*) from public.expeditions),1::bigint,'member can read community expedition');
select throws_ok($q$select public.save_expedition_progress('21000000-0000-4000-8000-000000000001',(select id from public.expeditions),(select id from public.expedition_steps where position=1),true,'private')$q$,'23503',null,'progress requires enrollment');
select lives_ok($q$insert into public.expedition_enrollments(community_id,expedition_id,user_id) select community_id,id,auth.uid() from public.expeditions$q$,'member enrolls');
select lives_ok($q$select public.save_expedition_progress('21000000-0000-4000-8000-000000000001',(select id from public.expeditions),(select id from public.expedition_steps where position=1),true,'private reflection')$q$,'member saves progress');
select is((select reflection from public.expedition_progress),'private reflection','own reflection visible');
select lives_ok($q$select public.save_expedition_progress('21000000-0000-4000-8000-000000000001',(select id from public.expeditions),(select id from public.expedition_steps where position=1),false,'revised reflection')$q$,'member can revise and reopen step');
select is((select count(*) from public.expedition_progress where completed_at is not null),0::bigint,'completion cleared');
set local request.jwt.claim.sub='11000000-0000-4000-8000-000000000001';
select is((select count(*) from public.expedition_progress),0::bigint,'owner cannot read another learner reflection');
select throws_ok($q$insert into public.expedition_enrollments(community_id,expedition_id,user_id) select community_id,id,'11000000-0000-4000-8000-000000000002' from public.expeditions$q$,'42501',null,'owner cannot impersonate learner');
set local request.jwt.claim.sub='11000000-0000-4000-8000-000000000003';
select is((select count(*) from public.expeditions),0::bigint,'other tenant cannot read expedition');
select * from finish();
rollback;
