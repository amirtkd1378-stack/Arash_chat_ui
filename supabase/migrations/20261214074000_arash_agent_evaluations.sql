create table if not exists public.arash_agent_evaluations (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 suite_version text not null default '1.0.0',
 status text not null check (status in ('passed','partial','failed')),
 score numeric(5,2) not null check (score between 0 and 100),
 passed_count smallint not null default 0,
 total_count smallint not null default 0,
 results jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now(),
 completed_at timestamptz
);
create index if not exists arash_agent_evaluations_user_idx on public.arash_agent_evaluations(user_id,created_at desc);
alter table public.arash_agent_evaluations enable row level security;
revoke all on public.arash_agent_evaluations from anon,authenticated;
grant select on public.arash_agent_evaluations to authenticated;
grant select,insert,update on public.arash_agent_evaluations to service_role;
drop policy if exists "Users read own agent evaluations" on public.arash_agent_evaluations;
create policy "Users read own agent evaluations" on public.arash_agent_evaluations for select to authenticated using(auth.uid()=user_id);
