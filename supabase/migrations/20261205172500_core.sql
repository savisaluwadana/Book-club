-- Draft migration: run against an isolated database and test RLS before deployment.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
create table public.communities (
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 1 and 120),
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table public.memberships (
 community_id uuid not null references public.communities(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','member')), primary key(community_id,user_id)
);
create table public.invitations (
 id uuid primary key default gen_random_uuid(), community_id uuid not null references public.communities(id) on delete cascade,
 token_hash bytea not null unique, expires_at timestamptz not null default (now()+interval '7 days'),
 used_at timestamptz, revoked_at timestamptz
);
create table public.nodes (
 id uuid primary key default gen_random_uuid(), community_id uuid not null references public.communities(id) on delete cascade,
 kind text not null check(kind in ('source','concept','contribution','question','perspective','research','publication')),
 title text not null check(length(trim(title)) between 1 and 200),
 body text not null default '' check(length(body)<=20000),
 source_type text check(source_type in ('book','video','podcast','article','paper','course','lecture','documentation','discussion','observation','other')),
 source_url text check(length(source_url)<=2048 and source_url ~ '^https?://'),
 locator text not null default '' check(length(locator)<=300),
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 unique(community_id,id),
 check((kind='source' and source_type is not null) or (kind<>'source' and source_type is null)),
 check(kind='source' or source_url is null)
);
create unique index concept_name on public.nodes(community_id,lower(trim(title))) where kind='concept';
create index nodes_scope on public.nodes(community_id,created_at desc,id);
create table public.edges (
 id uuid primary key default gen_random_uuid(), community_id uuid not null references public.communities(id) on delete cascade,
 from_id uuid not null, to_id uuid not null,
 relation text not null check(relation in ('RELATES_TO','SUPPORTS','CONTRADICTS','EXTENDS','REFERENCES','APPLIES_TO','PART_OF','DERIVED_FROM','ANSWERS','QUESTIONS','COMPARES_WITH')),
 explanation text not null check(length(trim(explanation)) between 1 and 2000),
 status text not null default 'proposed' check(status in ('proposed','accepted','disputed','rejected')),
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(),
 foreign key(community_id,from_id) references public.nodes(community_id,id) on delete cascade,
 foreign key(community_id,to_id) references public.nodes(community_id,id) on delete cascade,
 check(from_id<>to_id), unique(community_id,from_id,to_id,relation)
);
create index edges_scope_to on public.edges(community_id,to_id);
create index edges_scope_from on public.edges(community_id,from_id);
create table public.edge_reviews (
 id uuid primary key default gen_random_uuid(), edge_id uuid not null references public.edges(id) on delete cascade,
 reviewer uuid not null references auth.users(id), status text not null check(status in ('accepted','disputed','rejected')),
 created_at timestamptz not null default now()
);
create function private.is_member(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.memberships where community_id=cid and user_id=(select auth.uid()))
$$;
create function private.is_owner(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.memberships where community_id=cid and user_id=(select auth.uid()) and role='owner')
$$;
revoke all on function private.is_member(uuid),private.is_owner(uuid) from public;
grant execute on function private.is_member(uuid),private.is_owner(uuid) to authenticated;
alter table public.communities enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.nodes enable row level security;
alter table public.edges enable row level security;
alter table public.edge_reviews enable row level security;
revoke all on public.communities,public.memberships,public.invitations,public.nodes,public.edges,public.edge_reviews from anon,authenticated;
grant select on public.communities,public.memberships,public.nodes,public.edges,public.edge_reviews to authenticated;
grant insert on public.nodes,public.edges to authenticated;
create policy community_read on public.communities for select to authenticated using(private.is_member(id));
create policy membership_read on public.memberships for select to authenticated using(private.is_member(community_id));
create policy node_read on public.nodes for select to authenticated using(private.is_member(community_id));
create policy node_create on public.nodes for insert to authenticated with check(private.is_member(community_id) and created_by=(select auth.uid()));
create policy edge_read on public.edges for select to authenticated using(private.is_member(community_id));
create policy edge_create on public.edges for insert to authenticated with check(private.is_member(community_id) and created_by=(select auth.uid()) and status='proposed');
create policy review_read on public.edge_reviews for select to authenticated using(exists(select 1 from public.edges e where e.id=edge_id and private.is_member(e.community_id)));
-- Narrow RPCs perform atomic privileged mutations; no direct membership or invite writes.
create function public.create_community(p_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare cid uuid; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Authentication required'; end if;
 insert into public.communities(name,created_by) values(trim(p_name),uid) returning id into cid;
 insert into public.memberships values(cid,uid,'owner'); return cid;
end $$;
create function public.issue_invite(p_community uuid) returns text language plpgsql security definer set search_path='' as $$
declare token text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
begin
 if auth.uid() is null or not private.is_owner(p_community) then raise exception 'Forbidden'; end if;
 insert into public.invitations(community_id,token_hash) values(p_community,sha256(convert_to(token,'UTF8')));
 return token;
end $$;
create function public.join_community(p_token text) returns uuid language plpgsql security definer set search_path='' as $$
declare inv public.invitations%rowtype; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Authentication required'; end if;
 if p_token is null or length(p_token)<>64 then raise exception 'Invalid invitation'; end if;
 select * into inv from public.invitations where token_hash=sha256(convert_to(p_token,'UTF8')) and used_at is null and revoked_at is null and expires_at>now() for update;
 if not found then raise exception 'Invalid or expired invitation'; end if;
 insert into public.memberships values(inv.community_id,uid,'member') on conflict do nothing;
 update public.invitations set used_at=now() where id=inv.id;
 return inv.community_id;
end $$;
create function public.review_edge(p_edge uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
 select community_id into cid from public.edges where id=p_edge for update;
 if auth.uid() is null or cid is null or not private.is_owner(cid) then raise exception 'Forbidden'; end if;
 if p_status is null or p_status not in ('accepted','disputed','rejected') then raise exception 'Invalid review'; end if;
 update public.edges set status=p_status where id=p_edge;
 insert into public.edge_reviews(edge_id,reviewer,status) values(p_edge,auth.uid(),p_status);
end $$;
revoke all on function public.create_community(text),public.issue_invite(uuid),public.join_community(text),public.review_edge(uuid,text) from public,anon;
grant execute on function public.create_community(text),public.issue_invite(uuid),public.join_community(text),public.review_edge(uuid,text) to authenticated;
