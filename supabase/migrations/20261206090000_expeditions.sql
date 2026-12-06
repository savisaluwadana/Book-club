-- Additive migration: community learning journeys and private learner progress.
create table public.expeditions (
 id uuid primary key default gen_random_uuid(),
 community_id uuid not null references public.communities(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 200),
 description text not null default '' check(length(description)<=4000),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 unique(community_id,id)
);
create index expedition_community on public.expeditions(community_id,created_at desc,id);
create table public.expedition_steps (
 id uuid primary key default gen_random_uuid(),
 community_id uuid not null, expedition_id uuid not null,
 position integer not null check(position between 1 and 20),
 title text not null check(length(trim(title)) between 1 and 200),
 instructions text not null default '' check(length(instructions)<=4000),
 node_id uuid,
 foreign key(community_id,expedition_id) references public.expeditions(community_id,id) on delete cascade,
 foreign key(community_id,node_id) references public.nodes(community_id,id) on delete restrict,
 unique(community_id,expedition_id,id),
 unique(community_id,expedition_id,position)
);
create table public.expedition_enrollments (
 community_id uuid not null, expedition_id uuid not null, user_id uuid not null,
 joined_at timestamptz not null default now(),
 primary key(community_id,expedition_id,user_id),
 foreign key(community_id,expedition_id) references public.expeditions(community_id,id) on delete cascade,
 foreign key(community_id,user_id) references public.memberships(community_id,user_id) on delete cascade
);
create table public.expedition_progress (
 community_id uuid not null, expedition_id uuid not null, step_id uuid not null,user_id uuid not null,
 completed_at timestamptz,
 reflection text not null default '' check(length(reflection)<=4000),
 primary key(community_id,expedition_id,step_id,user_id),
 foreign key(community_id,expedition_id,step_id) references public.expedition_steps(community_id,expedition_id,id) on delete cascade,
 foreign key(community_id,expedition_id,user_id) references public.expedition_enrollments(community_id,expedition_id,user_id) on delete cascade
);
alter table public.expeditions enable row level security;
alter table public.expedition_steps enable row level security;
alter table public.expedition_enrollments enable row level security;
alter table public.expedition_progress enable row level security;
revoke all on public.expeditions,public.expedition_steps,public.expedition_enrollments,public.expedition_progress from public,anon,authenticated;
grant select,insert on public.expeditions,public.expedition_steps,public.expedition_enrollments,public.expedition_progress to authenticated;
grant update(completed_at,reflection) on public.expedition_progress to authenticated;
create policy expeditions_read on public.expeditions for select to authenticated using(private.is_member(community_id));
create policy expeditions_create on public.expeditions for insert to authenticated with check(private.is_member(community_id) and created_by=(select auth.uid()));
create policy expedition_steps_read on public.expedition_steps for select to authenticated using(private.is_member(community_id));
create policy expedition_steps_create on public.expedition_steps for insert to authenticated with check(private.is_member(community_id) and exists(select 1 from public.expeditions e where e.id=expedition_id and e.community_id=expedition_steps.community_id and e.created_by=(select auth.uid())));
create policy enrollment_read on public.expedition_enrollments for select to authenticated using(private.is_member(community_id) and user_id=(select auth.uid()));
create policy enrollment_create on public.expedition_enrollments for insert to authenticated with check(private.is_member(community_id) and user_id=(select auth.uid()));
create policy progress_read on public.expedition_progress for select to authenticated using(private.is_member(community_id) and user_id=(select auth.uid()));
create policy progress_create on public.expedition_progress for insert to authenticated with check(private.is_member(community_id) and user_id=(select auth.uid()));
create policy progress_update on public.expedition_progress for update to authenticated using(private.is_member(community_id) and user_id=(select auth.uid())) with check(private.is_member(community_id) and user_id=(select auth.uid()));
-- Invoker RPC: validates all targets and commits the ordered journey atomically.
create function public.create_expedition(p_community uuid,p_title text,p_description text,p_steps jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare eid uuid; step jsonb; pos integer:=0; nid uuid;
begin
 if auth.uid() is null or not private.is_member(p_community) then raise exception 'Forbidden' using errcode='42501'; end if;
 if jsonb_typeof(p_steps) is distinct from 'array' then raise exception 'Steps must be an array'; end if;
 if jsonb_array_length(p_steps) not between 1 and 20 then raise exception 'Choose 1 to 20 steps'; end if;
 insert into public.expeditions(community_id,title,description,created_by) values(p_community,trim(p_title),coalesce(p_description,''),auth.uid()) returning id into eid;
 for step in select value from jsonb_array_elements(p_steps) loop
  pos:=pos+1;
  if jsonb_typeof(step) is distinct from 'object' then raise exception 'Invalid step'; end if;
  nid:=nullif(step->>'node_id','')::uuid;
  if nid is not null and not exists(select 1 from public.nodes where community_id=p_community and id=nid) then raise exception 'Invalid step source' using errcode='23503'; end if;
  insert into public.expedition_steps(community_id,expedition_id,position,title,instructions,node_id)
   values(p_community,eid,pos,trim(step->>'title'),coalesce(step->>'instructions',''),nid);
 end loop;
 return eid;
end $$;
revoke all on function public.create_expedition(uuid,text,text,jsonb) from public,anon;
grant execute on function public.create_expedition(uuid,text,text,jsonb) to authenticated;
-- Single caller-owned progress mutation; no key updates or service-role access.
create function public.save_expedition_progress(p_community uuid,p_expedition uuid,p_step uuid,p_completed boolean,p_reflection text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or not private.is_member(p_community) then raise exception 'Forbidden' using errcode='42501'; end if;
 if p_completed is null then raise exception 'Completion flag required'; end if;
 insert into public.expedition_progress(community_id,expedition_id,step_id,user_id,completed_at,reflection)
 values(p_community,p_expedition,p_step,auth.uid(),case when p_completed then now() else null end,coalesce(p_reflection,''))
 on conflict(community_id,expedition_id,step_id,user_id) do update set completed_at=case when p_completed then coalesce(expedition_progress.completed_at,excluded.completed_at) else null end, reflection=excluded.reflection;
end $$;
revoke all on function public.save_expedition_progress(uuid,uuid,uuid,boolean,text) from public,anon;
grant execute on function public.save_expedition_progress(uuid,uuid,uuid,boolean,text) to authenticated;
