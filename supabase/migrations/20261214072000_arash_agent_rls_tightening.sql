revoke insert,update on public.arash_agent_tasks from authenticated;
drop policy if exists "Users create own agent tasks" on public.arash_agent_tasks;
drop policy if exists "Users update own agent tasks" on public.arash_agent_tasks;
revoke insert,update on public.arash_agent_schedules from authenticated;
drop policy if exists "Users create own agent schedules" on public.arash_agent_schedules;
drop policy if exists "Users update own agent schedules" on public.arash_agent_schedules;
