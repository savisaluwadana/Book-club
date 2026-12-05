-- Additive migration. No production database has been modified.
-- SECURITY INVOKER preserves caller RLS; the node and its edges commit atomically.
create function public.capture_knowledge(
 p_community uuid, p_kind text, p_title text, p_body text,
 p_source_type text, p_source_url text, p_locator text,
 p_targets uuid[], p_explanation text
) returns uuid language plpgsql security invoker set search_path='' as $$
declare nid uuid; target public.nodes%rowtype; target_id uuid; relation_type text;
begin
 if auth.uid() is null or not private.is_member(p_community) then raise exception 'Forbidden' using errcode='42501'; end if;
 if coalesce(cardinality(p_targets),0)>5 then raise exception 'At most five linked nodes'; end if;
 if coalesce(cardinality(p_targets),0)>0 and coalesce(length(trim(p_explanation)),0) not between 1 and 2000 then raise exception 'Explain the connection'; end if;
 insert into public.nodes(community_id,kind,title,body,source_type,source_url,locator,created_by)
 values(p_community,p_kind,case when p_kind='concept' then lower(regexp_replace(trim(p_title),'[[:space:]]+',' ','g')) else trim(p_title) end,coalesce(p_body,''),p_source_type,p_source_url,coalesce(p_locator,''),auth.uid()) returning id into nid;
 for target_id in select distinct unnest(coalesce(p_targets,'{}'::uuid[])) loop
  select * into target from public.nodes where community_id=p_community and id=target_id;
  if not found then raise exception 'Invalid linked node' using errcode='23503'; end if;
  relation_type:=case when p_kind='contribution' and target.kind='source' then 'DERIVED_FROM'
   when p_kind='perspective' and target.kind='question' then 'ANSWERS'
   when p_kind='publication' and target.kind='source' then 'REFERENCES'
   when p_kind='publication' and target.kind='research' then 'DERIVED_FROM'
   else 'RELATES_TO' end;
  insert into public.edges(community_id,from_id,to_id,relation,explanation,created_by)
  values(p_community,nid,target_id,relation_type,trim(p_explanation),auth.uid());
 end loop;
 return nid;
end $$;
revoke all on function public.capture_knowledge(uuid,text,text,text,text,text,text,uuid[],text) from public,anon;
grant execute on function public.capture_knowledge(uuid,text,text,text,text,text,text,uuid[],text) to authenticated;
