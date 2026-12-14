create schema if not exists arash_private;
revoke all on schema arash_private from public, anon, authenticated;
create table if not exists arash_private.scheduler_secret (
 id smallint primary key default 1 check (id=1),
 token text not null
);
revoke all on table arash_private.scheduler_secret from public, anon, authenticated;
insert into arash_private.scheduler_secret(id,token)
values(1,encode(gen_random_bytes(32),'hex'))
on conflict(id) do nothing;

create or replace function public.arash_verify_scheduler_token(p_token text)
returns boolean language sql security definer
set search_path=public,arash_private,pg_temp
as $$
 select coalesce(p_token is not null and p_token<>'' and
   p_token=(select token from arash_private.scheduler_secret where id=1),false);
$$;
revoke all on function public.arash_verify_scheduler_token(text) from public,anon,authenticated;
grant execute on function public.arash_verify_scheduler_token(text) to service_role;

do $$
begin
 begin perform cron.unschedule('arash-agent-tick'); exception when others then null; end;
 perform cron.schedule(
  'arash-agent-tick',
  '*/5 * * * *',
  $job$
   select net.http_post(
    url := 'https://epfnpyynmyxgtndoncah.supabase.co/functions/v1/arash-agent',
    body := '{"action":"tick"}'::jsonb,
    params := '{}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'apikey','sb_publishable_1eOY-P7d2SAZvyzxcVcDOw_dRKOt3mh',
      'x-arash-scheduler-token',(select token from arash_private.scheduler_secret where id=1)
    ),
    timeout_milliseconds := 10000
   );
  $job$
 );
end $$;
