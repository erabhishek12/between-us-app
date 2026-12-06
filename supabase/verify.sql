-- =====================================================================
-- verify.sql — run this any time to confirm the database is healthy.
--
-- Not part of the migration chain. Read-only. Paste into the SQL editor
-- whenever you want reassurance, especially after changing policies.
--
-- Everything below prints a verdict. Look at the Messages/Notices tab.
-- =====================================================================

do $$
declare
  t          text;
  n          int;
  bad        int := 0;
  tbl_count  int;
  pol_count  int;
  cron_count int;
  trg_count  int;
  fn_count   int;
begin
  raise notice '';
  raise notice '=== 1. TABLES ===';
  select count(*) into tbl_count
    from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
   where ns.nspname = 'public' and c.relkind = 'r';
  raise notice '  % tables in public', tbl_count;

  raise notice '';
  raise notice '=== 2. RLS COVERAGE ===';
  select count(*) into n
    from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
   where ns.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
  if n = 0 then
    raise notice '  every table has RLS enabled';
  else
    raise notice '  PROBLEM: % table(s) with RLS OFF', n;
    bad := bad + n;
  end if;

  select count(*) into pol_count from pg_policies where schemaname = 'public';
  raise notice '  % policies defined', pol_count;

  select count(*) into n
    from pg_class c
    join pg_namespace ns on ns.oid = c.relnamespace
    left join pg_policies p on p.schemaname = ns.nspname and p.tablename = c.relname
   where ns.nspname = 'public' and c.relkind = 'r'
   group by c.relname having count(p.policyname) = 0 limit 1;
  if n is null then
    raise notice '  every table has at least one policy';
  else
    raise notice '  PROBLEM: some table has RLS on but no policy';
    bad := bad + 1;
  end if;

  -- The check that actually matters. Metadata can look perfect while a
  -- recursive policy makes the table raise 42P17 on every real query.
  raise notice '';
  raise notice '=== 3. EVERY TABLE ACTUALLY QUERYABLE (as anon) ===';
  set local role anon;
  foreach t in array array[
    'profiles','couples','couple_connections','relationship_dates',
    'love_notes','memories','memory_media','game_sessions',
    'rooms','room_members','realtime_events','reactions',
    'user_settings','keepalive'
  ] loop
    begin
      execute format('select count(*) from public.%I', t) into n;
      raise notice '  ok       %', t;
    exception when others then
      bad := bad + 1;
      raise notice '  BROKEN   % -> % (%)', t, sqlerrm, sqlstate;
    end;
  end loop;
  reset role;

  raise notice '';
  raise notice '=== 4. HELPERS AND TRIGGERS ===';
  select count(*) into fn_count from pg_proc p
    join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public'
     and p.proname in ('my_couple_ids','my_room_ids','create_couple',
                       'join_couple','handle_new_user','cleanup_ephemeral');
  if fn_count = 6 then
    raise notice '  all 6 functions present';
  else
    raise notice '  PROBLEM: only % of 6 functions found', fn_count;
    bad := bad + 1;
  end if;

  select count(*) into trg_count from pg_trigger
   where tgname = 'on_auth_user_created' and not tgisinternal;
  if trg_count = 1 then
    raise notice '  signup trigger installed';
  else
    raise notice '  PROBLEM: signup trigger missing — new users get no profile';
    bad := bad + 1;
  end if;

  raise notice '';
  raise notice '=== 5. CLEANUP CRON ===';
  begin
    select count(*) into cron_count from cron.job where jobname = 'between-us-cleanup';
    if cron_count = 1 then
      raise notice '  hourly cleanup scheduled';
    else
      raise notice '  PROBLEM: cleanup job not scheduled';
      bad := bad + 1;
    end if;
  exception when others then
    raise notice '  could not read cron.job (%). Check the Integrations tab.', sqlerrm;
  end;

  raise notice '';
  raise notice '=====================================================';
  if bad = 0 then
    raise notice '  ALL CHECKS PASSED — database is healthy';
  else
    raise notice '  % PROBLEM(S) FOUND — see above', bad;
  end if;
  raise notice '=====================================================';
  raise notice '';
end $$;

-- A compact table you can eyeball in the Results pane.
select
  c.relname                                    as table_name,
  c.relrowsecurity                             as rls,
  count(p.policyname)                          as policies
from pg_class c
join pg_namespace ns on ns.oid = c.relnamespace
left join pg_policies p on p.schemaname = ns.nspname and p.tablename = c.relname
where ns.nspname = 'public' and c.relkind = 'r'
group by c.relname, c.relrowsecurity
order by c.relname;
