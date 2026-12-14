create or replace function public.arash_claim_agent_tasks(p_limit integer default 2)
returns setof public.arash_agent_tasks
language plpgsql security definer
set search_path=public,pg_temp
as $$
begin
 if auth.role()<>'service_role' then raise exception 'service_role_required'; end if;

 update public.arash_agent_tasks
 set status=case when attempts>=3 then 'failed' else 'queued' end,
     last_error=case when attempts>=3 then coalesce(last_error,'اجرای عامل پس از پایان مهلت متوقف شد؛ سقف تلاش پر شده است.')
                     else coalesce(last_error,'اجرای قبلی مهلت را از دست داد و دوباره در صف قرار گرفت.') end,
     lease_until=null,updated_at=now()
 where status='running' and lease_until is not null and lease_until<now();

 return query
 with picked as (
  select id from public.arash_agent_tasks
  where status='queued' and scheduled_at<=now() and (lease_until is null or lease_until<now())
  order by priority desc,scheduled_at,created_at
  for update skip locked
  limit greatest(1,least(coalesce(p_limit,2),5))
 )
 update public.arash_agent_tasks t
 set status='running',lease_until=now()+interval '4 minutes',
     started_at=coalesce(t.started_at,now()),attempts=t.attempts+1,updated_at=now()
 from picked where t.id=picked.id returning t.*;
end;
$$;
revoke all on function public.arash_claim_agent_tasks(integer) from public,anon,authenticated;
grant execute on function public.arash_claim_agent_tasks(integer) to service_role;
