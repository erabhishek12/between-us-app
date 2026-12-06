-- =====================================================================
-- 0002_fix_room_recursion.sql
--
-- Fixes: 42P17 "infinite recursion detected in policy for relation
--        room_members" (which also broke realtime_events).
--
-- What went wrong
-- ---------------
-- 0001 guarded couple_connections against self-referencing policies with a
-- SECURITY DEFINER helper, but then wrote room_members the naive way:
--
--     create policy rm_read on room_members for select using (
--       room_id in (select room_id from room_members where user_id = auth.uid())
--     );                        ^^^^^^^^^^^^ evaluates rm_read again
--
-- Postgres re-enters the same policy to satisfy the subquery, forever.
-- realtime_events inherited the fault because its policies also subquery
-- room_members.
--
-- The fix is the same pattern used for couples: resolve membership in a
-- SECURITY DEFINER function, which runs as the owner and therefore does not
-- re-trigger the caller's RLS.
--
-- Idempotent. Safe to run on top of 0001.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Membership helper (mirrors my_couple_ids)
-- ---------------------------------------------------------------------
create or replace function public.my_room_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select room_id from public.room_members where user_id = auth.uid();
$$;

revoke all on function public.my_room_ids() from public;
grant execute on function public.my_room_ids() to authenticated;

-- ---------------------------------------------------------------------
-- 2. Rewrite the offending policies
-- ---------------------------------------------------------------------
drop policy if exists rm_read   on public.room_members;
drop policy if exists rm_insert on public.room_members;
drop policy if exists rm_update on public.room_members;
drop policy if exists rm_delete on public.room_members;

-- Your own row is always visible without touching the helper at all, so the
-- common case costs nothing. The helper only runs for the partner's row.
create policy rm_read on public.room_members
  for select using (
    user_id = auth.uid()
    or room_id in (select public.my_room_ids())
  );

create policy rm_insert on public.room_members
  for insert with check (user_id = auth.uid());

create policy rm_update on public.room_members
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy rm_delete on public.room_members
  for delete using (user_id = auth.uid());

drop policy if exists re_read   on public.realtime_events;
drop policy if exists re_insert on public.realtime_events;

create policy re_read on public.realtime_events
  for select using (room_id in (select public.my_room_ids()));

create policy re_insert on public.realtime_events
  for insert with check (
    sender_id = auth.uid()
    and room_id in (select public.my_room_ids())
  );

-- rooms_update also subqueried room_members; route it through the helper too.
drop policy if exists rooms_update on public.rooms;

create policy rooms_update on public.rooms
  for update using (
    host_id = auth.uid() or id in (select public.my_room_ids())
  );

-- =====================================================================
-- 3. Verification
-- =====================================================================

-- (a) Structural: every public table must have RLS on AND at least one
--     policy. Expect ZERO rows.
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  count(p.policyname) as policy_count,
  case
    when not c.relrowsecurity then 'RLS OFF — world readable'
    when count(p.policyname) = 0 then 'RLS on but NO POLICY — unreachable'
  end as problem
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policies p on p.schemaname = n.nspname and p.tablename = c.relname
where n.nspname = 'public' and c.relkind = 'r'
group by c.relname, c.relrowsecurity
having not c.relrowsecurity or count(p.policyname) = 0;

-- (b) Behavioural: actually execute a select against every table as the
--     anon role. A recursive policy raises 42P17 here rather than hiding
--     until a user hits it. Expect every row to say 'ok'.
do $$
declare
  t text;
  n int;
  bad int := 0;
begin
  set local role anon;
  foreach t in array array[
    'profiles','couples','couple_connections','relationship_dates',
    'love_notes','memories','memory_media','game_sessions',
    'rooms','room_members','realtime_events','reactions',
    'user_settings','keepalive'
  ] loop
    begin
      execute format('select count(*) from public.%I', t) into n;
      raise notice '  ok        %', t;
    exception when others then
      bad := bad + 1;
      raise notice '  BROKEN    % -> % (%)', t, sqlerrm, sqlstate;
    end;
  end loop;
  reset role;

  if bad = 0 then
    raise notice 'ALL TABLES QUERYABLE — no recursion, no lockout';
  else
    raise exception '% table(s) still broken', bad;
  end if;
end $$;
