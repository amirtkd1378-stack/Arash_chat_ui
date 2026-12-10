-- Arash agent platform foundation (additive, no existing data rewritten)
-- Apply only after reviewing this migration. All tenant-owned rows are scoped by auth.uid().
create extension if not exists pgcrypto;

create table if not exists public.arash_agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.arash_conversations(id) on delete set null,
  task_kind text not null check (task_kind in ('conversation','reasoning','coding','research','vision','specialist','project','execution','evaluation')),
  complexity text not null check (complexity in ('low','medium','high')),
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','cancelled')),
  plan jsonb not null default '{}'::jsonb,
  provider_trace jsonb not null default '[]'::jsonb,
  result_summary text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.arash_agent_specialists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  domain text not null,
  display_name text not null,
  credentials_note text,
  status text not null default 'draft' check (status in ('draft','active','paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, domain, display_name)
);

create table if not exists public.arash_agent_lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  specialist_id uuid not null references public.arash_agent_specialists(id) on delete cascade,
  title text not null,
  content text not null,
  learning_objectives jsonb not null default '[]'::jsonb,
  source_note text,
  review_status text not null default 'pending' check (review_status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.arash_agent_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  goal text not null,
  status text not null default 'active' check (status in ('active','paused','blocked','completed','archived')),
  current_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.arash_agent_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.arash_agent_projects(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  depends_on uuid[] not null default '{}',
  requires_approval boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.arash_agent_approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  run_id uuid references public.arash_agent_runs(id) on delete cascade,
  action_name text not null,
  action_hash text not null,
  permission_level text not null check (permission_level in ('external_action','destructive','financial','security')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired')),
  decision_note text,
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.arash_agent_evaluations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  run_id uuid references public.arash_agent_runs(id) on delete cascade,
  suite_name text not null,
  case_name text not null,
  score numeric(5,2) not null check (score between 0 and 100),
  passed boolean not null,
  checks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.arash_agent_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.arash_conversations(id) on delete set null,
  message_id bigint references public.arash_conversation_messages(id) on delete set null,
  rating smallint check (rating between 1 and 5),
  feedback_type text not null,
  user_note text,
  corrected_answer text,
  created_at timestamptz not null default now()
);

create table if not exists public.arash_agent_knowledge (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  specialist_id uuid references public.arash_agent_specialists(id) on delete set null,
  domain text not null,
  title text not null,
  content text not null,
  source_name text,
  source_url text,
  confidence numeric(4,3) not null default 0.5 check (confidence between 0 and 1),
  status text not null default 'pending' check (status in ('pending','approved','rejected','superseded')),
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists arash_agent_runs_user_created_idx on public.arash_agent_runs(user_id, created_at desc);
create index if not exists arash_agent_lessons_user_specialist_idx on public.arash_agent_lessons(user_id, specialist_id, created_at desc);
create index if not exists arash_agent_projects_user_status_idx on public.arash_agent_projects(user_id, status, updated_at desc);
create index if not exists arash_agent_tasks_user_project_idx on public.arash_agent_tasks(user_id, project_id, status);
create index if not exists arash_agent_approvals_user_status_idx on public.arash_agent_approvals(user_id, status, created_at desc);
create index if not exists arash_agent_feedback_user_created_idx on public.arash_agent_feedback(user_id, created_at desc);
create index if not exists arash_agent_knowledge_user_domain_idx on public.arash_agent_knowledge(user_id, domain, status);

alter table public.arash_agent_runs enable row level security;
alter table public.arash_agent_specialists enable row level security;
alter table public.arash_agent_lessons enable row level security;
alter table public.arash_agent_projects enable row level security;
alter table public.arash_agent_tasks enable row level security;
alter table public.arash_agent_approvals enable row level security;
alter table public.arash_agent_evaluations enable row level security;
alter table public.arash_agent_feedback enable row level security;
alter table public.arash_agent_knowledge enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'arash_agent_runs','arash_agent_specialists','arash_agent_lessons',
    'arash_agent_projects','arash_agent_tasks','arash_agent_approvals',
    'arash_agent_feedback','arash_agent_knowledge'
  ] loop
    execute format('drop policy if exists tenant_select on public.%I', t);
    execute format('create policy tenant_select on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('drop policy if exists tenant_insert on public.%I', t);
    execute format('create policy tenant_insert on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('drop policy if exists tenant_update on public.%I', t);
    execute format('create policy tenant_update on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('drop policy if exists tenant_delete on public.%I', t);
    execute format('create policy tenant_delete on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

drop policy if exists tenant_select on public.arash_agent_evaluations;
create policy tenant_select on public.arash_agent_evaluations for select to authenticated
using (user_id = (select auth.uid()));
-- Evaluations are written only by trusted server code; no client insert/update/delete policy.
