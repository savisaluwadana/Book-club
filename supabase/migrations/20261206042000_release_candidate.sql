-- Additive release candidate migration. Validate against isolated Supabase before deployment.
alter table public.nodes add column revision integer not null default 1 check(revision>0);
alter table public.nodes add column updated_at timestamptz not null default now();
create table public.node_revisions(
 id uuid primary key default gen_random_uuid(),community_id uuid not null,node_id uuid not null,
 revision integer not null,title text not null,body text not null,locator text not null,
 edited_by uuid not null references auth.users(id),changed_at timestamptz not null default now(),
 foreign key(community_id,node_id) references public.nodes(community_id,id) on delete cascade,
 unique(community_id,node_id,revision)
);
alter table public.node_revisions enable row level security;
revoke all on public.node_revisions from public,anon,authenticated;
grant select on public.node_revisions to authenticated;
create policy revision_read on public.node_revisions for select to authenticated using(private.is_member(community_id));
grant update(title,body,locator) on public.nodes to authenticated;
create policy node_edit on public.nodes for update to authenticated using(private.is_member(community_id) and created_by=(select auth.uid())) with check(private.is_member(community_id) and created_by=(select auth.uid()));
create function private.record_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or old.created_by<>auth.uid() or not private.is_member(old.community_id) then raise exception 'Forbidden' using errcode='42501'; end if;
 if (new.title,new.body,new.locator) is distinct from (old.title,old.body,old.locator) then
  insert into public.node_revisions(community_id,node_id,revision,title,body,locator,edited_by) values(old.community_id,old.id,old.revision,old.title,old.body,old.locator,auth.uid());
  new.revision:=old.revision+1;new.updated_at:=now();
 end if;
 return new;
end $$;
revoke all on function private.record_revision() from public,anon,authenticated;
create trigger node_revision before update of title,body,locator on public.nodes for each row execute function private.record_revision();
create function public.edit_knowledge(p_community uuid,p_node uuid,p_revision integer,p_title text,p_body text,p_locator text) returns integer language plpgsql security invoker set search_path='' as $$
declare v integer;
begin
 update public.nodes set title=case when kind='concept' then lower(regexp_replace(trim(p_title),'[[:space:]]+',' ','g')) else trim(p_title) end,body=coalesce(p_body,''),locator=coalesce(p_locator,'') where community_id=p_community and id=p_node and revision=p_revision and created_by=auth.uid() returning revision into v;
 if not found then raise exception 'Edit conflict or forbidden' using errcode='42501'; end if;return v;
end $$;
revoke all on function public.edit_knowledge(uuid,uuid,integer,text,text,text) from public,anon;
grant execute on function public.edit_knowledge(uuid,uuid,integer,text,text,text) to authenticated;
-- Public projection contains ONLY the explicitly reviewed release copy, not private identifiers.
create table public.public_articles(
 id uuid primary key default gen_random_uuid(),title text not null check(length(trim(title)) between 1 and 200),
 body text not null check(length(trim(body)) between 1 and 20000),published_at timestamptz not null default now()
);
create table public.article_release_links(
 community_id uuid not null,node_id uuid not null,article_id uuid not null unique references public.public_articles(id) on delete cascade,
 primary key(community_id,node_id),
 foreign key(community_id,node_id) references public.nodes(community_id,id) on delete restrict
);
alter table public.public_articles enable row level security;
alter table public.article_release_links enable row level security;
revoke all on public.public_articles,public.article_release_links from public,anon,authenticated;
grant select on public.public_articles to anon,authenticated;
grant select on public.article_release_links to authenticated;
create policy public_article_read on public.public_articles for select to anon,authenticated using(true);
create policy article_links_read on public.article_release_links for select to authenticated using(private.is_owner(community_id));
create function private.release_article(cid uuid,nid uuid,public_title text,public_body text) returns uuid language plpgsql security definer set search_path='' as $$
declare aid uuid;
begin
 if auth.uid() is null or not private.is_owner(cid) then raise exception 'Forbidden' using errcode='42501';end if;
 perform 1 from public.nodes where community_id=cid and id=nid and kind='publication' and created_by=auth.uid() for update;
 if not found then raise exception 'Only an owner may release their own publication' using errcode='42501';end if;
 select article_id into aid from public.article_release_links where community_id=cid and node_id=nid;
 if aid is null then
  insert into public.public_articles(title,body) values(trim(public_title),trim(public_body)) returning id into aid;
  insert into public.article_release_links values(cid,nid,aid);
 else
  update public.public_articles set title=trim(public_title),body=trim(public_body),published_at=now() where id=aid;
 end if;
 return aid;
end $$;
create function private.withdraw_article(cid uuid,nid uuid) returns void language plpgsql security definer set search_path='' as $$
declare aid uuid;
begin
 if auth.uid() is null or not private.is_owner(cid) then raise exception 'Forbidden' using errcode='42501';end if;
 perform 1 from public.nodes where community_id=cid and id=nid for update;
 select article_id into aid from public.article_release_links where community_id=cid and node_id=nid;
 delete from public.public_articles where id=aid;
end $$;
revoke all on function private.release_article(uuid,uuid,text,text),private.withdraw_article(uuid,uuid) from public,anon;
grant execute on function private.release_article(uuid,uuid,text,text),private.withdraw_article(uuid,uuid) to authenticated;
create function public.release_article(p_community uuid,p_node uuid,p_title text,p_body text) returns uuid language sql security invoker set search_path='' as $$select private.release_article(p_community,p_node,p_title,p_body)$$;
create function public.withdraw_article(p_community uuid,p_node uuid) returns void language sql security invoker set search_path='' as $$select private.withdraw_article(p_community,p_node)$$;
revoke all on function public.release_article(uuid,uuid,text,text),public.withdraw_article(uuid,uuid) from public,anon;
grant execute on function public.release_article(uuid,uuid,text,text),public.withdraw_article(uuid,uuid) to authenticated;
-- Private bookmarks.
create table public.knowledge_bookmarks(
 community_id uuid not null,node_id uuid not null,user_id uuid not null,created_at timestamptz not null default now(),
 primary key(community_id,node_id,user_id),
 foreign key(community_id,node_id) references public.nodes(community_id,id) on delete cascade,
 foreign key(community_id,user_id) references public.memberships(community_id,user_id) on delete cascade
);
alter table public.knowledge_bookmarks enable row level security;
revoke all on public.knowledge_bookmarks from public,anon,authenticated;
grant select,insert,delete on public.knowledge_bookmarks to authenticated;
create policy bookmark_read on public.knowledge_bookmarks for select to authenticated using(private.is_member(community_id) and user_id=(select auth.uid()));
create policy bookmark_insert on public.knowledge_bookmarks for insert to authenticated with check(private.is_member(community_id) and user_id=(select auth.uid()));
create policy bookmark_delete on public.knowledge_bookmarks for delete to authenticated using(private.is_member(community_id) and user_id=(select auth.uid()));
-- Owners may remove ordinary members, never themselves/another owner.
grant delete on public.memberships to authenticated;
create policy membership_remove on public.memberships for delete to authenticated using(private.is_owner(community_id) and role='member' and user_id<>(select auth.uid()));
create function private.revoke_pending_invites(cid uuid) returns integer language plpgsql security definer set search_path='' as $$
declare affected integer;
begin
 if auth.uid() is null or not private.is_owner(cid) then raise exception 'Forbidden' using errcode='42501'; end if;
 update public.invitations set revoked_at=now() where community_id=cid and used_at is null and revoked_at is null and expires_at>now();
 get diagnostics affected=row_count;return affected;
end $$;
revoke all on function private.revoke_pending_invites(uuid) from public,anon;
grant execute on function private.revoke_pending_invites(uuid) to authenticated;
create function public.revoke_pending_invites(p_community uuid) returns integer language sql security invoker set search_path='' as $$select private.revoke_pending_invites(p_community)$$;
revoke all on function public.revoke_pending_invites(uuid) from public,anon;
grant execute on function public.revoke_pending_invites(uuid) to authenticated;
create table public.knowledge_reports(
 id uuid primary key default gen_random_uuid(),community_id uuid not null,node_id uuid not null,reporter uuid not null references auth.users(id),
 reason text not null check(length(trim(reason)) between 1 and 2000),status text not null default 'open' check(status in ('open','resolved','dismissed')),created_at timestamptz not null default now(),
 foreign key(community_id,node_id) references public.nodes(community_id,id) on delete cascade
);
create index report_scope on public.knowledge_reports(community_id,status,created_at);
alter table public.knowledge_reports enable row level security;
revoke all on public.knowledge_reports from public,anon,authenticated;
grant select,insert on public.knowledge_reports to authenticated;
grant update(status) on public.knowledge_reports to authenticated;
create policy reports_read on public.knowledge_reports for select to authenticated using(private.is_member(community_id) and (reporter=(select auth.uid()) or private.is_owner(community_id)));
create policy reports_create on public.knowledge_reports for insert to authenticated with check(private.is_member(community_id) and reporter=(select auth.uid()) and status='open');
create policy reports_review on public.knowledge_reports for update to authenticated using(private.is_owner(community_id)) with check(private.is_owner(community_id) and status in ('resolved','dismissed'));
