-- =====================================================================
-- 0010 — stop deleting from storage.objects in SQL
-- =====================================================================
--
-- Supabase now refuses direct writes to the storage schema:
--
--   Direct deletion from storage tables is not allowed.
--   Use the Storage API instead.
--
-- 0009 did exactly that in two places, and both were broken by it:
--
--   1. delete_chat_message() tried to remove the image row. The DELETE
--      raised, the whole function aborted, and the tombstone UPDATE rolled
--      back with it — so "delete for everyone" failed outright and the
--      message stayed visible.
--
--   2. cleanup_ephemeral() swept three buckets the same way. The hourly
--      cron has therefore been failing on every single run, which also
--      means cleanup_chat() (called after those deletes) never executed.
--
-- The fix is the same in both cases: SQL only ever touches its OWN tables
-- and RECORDS what should be removed. Actual file deletion happens through
-- the Storage API, from the client or a scheduled function.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. A queue of files that should be deleted
--
-- SQL cannot remove a file, but it can say which files are dead. Whoever
-- next has a Storage API handle drains this list.
-- ---------------------------------------------------------------------
create table if not exists public.storage_gc (
  id         bigserial primary key,
  bucket     text not null,
  path       text not null,
  queued_at  timestamptz not null default now(),
  -- Set once the file is actually gone, so a retry is cheap and a failed
  -- pass does not lose the entry.
  deleted_at timestamptz
);

create index if not exists sgc_pending_idx
  on public.storage_gc(queued_at)
  where deleted_at is null;

-- A file only needs queueing once.
create unique index if not exists sgc_unique_pending
  on public.storage_gc(bucket, path)
  where deleted_at is null;

comment on table public.storage_gc is
  'Files that should be removed from storage. SQL cannot delete them '
  'directly, so the client or an edge function drains this via the Storage API.';

alter table public.storage_gc enable row level security;

-- Any signed-in member may read the queue and mark entries done. The paths
-- are not secret — they are already visible to whoever uploaded them — and
-- the RLS on storage itself still governs who can actually delete a file.
drop policy if exists sgc_select on public.storage_gc;
create policy sgc_select on public.storage_gc
  for select to authenticated using (true);

drop policy if exists sgc_update on public.storage_gc;
create policy sgc_update on public.storage_gc
  for update to authenticated using (true);


-- ---------------------------------------------------------------------
-- 2. delete_chat_message — no storage writes
--
-- Also accepts text rather than uuid. The client can hold an optimistic id
-- like `tmp-1740000000-a3f9x` for a message the server has not confirmed
-- yet, and passing that to a uuid parameter failed with
--
--   invalid input syntax for type uuid
--
-- Taking text lets the function recognise that case and return quietly
-- instead of throwing at the user.
-- ---------------------------------------------------------------------
drop function if exists public.delete_chat_message(uuid);

create or replace function public.delete_chat_message(p_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_msg   uuid;
  v_owner uuid;
  v_path  text;
  v_kind  text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  -- An unconfirmed optimistic id is not an error: the row does not exist
  -- server-side yet, so there is nothing to withdraw.
  begin
    v_msg := p_id::uuid;
  exception when invalid_text_representation then
    return;
  end;

  select user_id, body, kind into v_owner, v_path, v_kind
    from public.chat_messages
   where id = v_msg;

  if v_owner is null then
    return;                       -- already gone; deleting twice is fine
  end if;

  if v_owner <> v_uid then
    raise exception 'you can only delete your own messages';
  end if;

  update public.chat_messages
     set deleted_at = now(),
         body = null,
         caption = null
   where id = v_msg;

  -- Queue the file instead of deleting it here. This is the line that used
  -- to abort the whole function.
  if v_kind = 'image' and v_path is not null then
    insert into public.storage_gc (bucket, path)
    values ('chat', v_path)
    on conflict do nothing;
  end if;
end $$;

grant execute on function public.delete_chat_message(text) to authenticated;


-- ---------------------------------------------------------------------
-- 3. cleanup_ephemeral — queue, never delete
--
-- Every storage DELETE is replaced by an INSERT into storage_gc. The cron
-- job now completes, which also means cleanup_chat() finally runs.
-- ---------------------------------------------------------------------
create or replace function public.cleanup_ephemeral()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.realtime_events where created_at < now() - interval '1 hour';
  delete from public.reactions       where created_at < now() - interval '24 hours';
  delete from public.rooms           where expires_at < now() - interval '24 hours';

  update public.game_sessions
     set state = 'abandoned'
   where state = 'active' and started_at < now() - interval '7 days';

  -- Chat rows. Defined in 0007, wired into the cron path in 0009, and it
  -- only actually runs now that the storage deletes below cannot abort it.
  perform public.cleanup_chat();

  /*
   * Queue expired files rather than deleting them.
   *
   * storage.objects is readable from SQL, just not writable, so the SELECTs
   * that decide WHAT is expired still work.
   */

  -- Memory photos whose parent row is gone.
  insert into public.storage_gc (bucket, path)
  select 'memories', o.name
    from storage.objects o
   where o.bucket_id = 'memories'
     and o.created_at < now() - interval '1 day'
     and not exists (
       select 1 from public.memory_media mm where mm.storage_path = o.name
     )
  on conflict do nothing;

  /*
   * Puzzle photos get 24 hours, not 7 days.
   *
   * This shorter window comes from 0004 and is deliberate: a puzzle photo is
   * the most personal thing the app ever uploads. Folding 0004's rule in
   * here matters because cleanup_ephemeral is redefined by several
   * migrations and the LAST definition wins — dropping this would silently
   * extend those photos' life to a week.
   */
  insert into public.storage_gc (bucket, path)
  select 'drawings', o.name
    from storage.objects o
   where o.bucket_id = 'drawings'
     and o.name like '%/puzzle/%'
     and o.created_at < now() - interval '24 hours'
  on conflict do nothing;

  -- Everything else in drawings is a canvas export.
  insert into public.storage_gc (bucket, path)
  select 'drawings', o.name
    from storage.objects o
   where o.bucket_id = 'drawings'
     and o.name not like '%/puzzle/%'
     and o.created_at < now() - interval '7 days'
  on conflict do nothing;

  -- Chat images: temporary by design, matching the 7-day message sweep.
  insert into public.storage_gc (bucket, path)
  select 'chat', o.name
    from storage.objects o
   where o.bucket_id = 'chat'
     and o.created_at < now() - interval '7 days'
  on conflict do nothing;

  delete from public.push_subscriptions
   where last_seen < now() - interval '90 days';

  -- Keep the queue from growing forever once entries are handled.
  delete from public.storage_gc
   where deleted_at is not null
     and deleted_at < now() - interval '7 days';
end $$;


-- ---------------------------------------------------------------------
-- 4. Verification
-- ---------------------------------------------------------------------
do $$
declare
  n int;
  src text;
begin
  select count(*) into n
    from information_schema.tables
   where table_schema = 'public' and table_name = 'storage_gc';
  if n <> 1 then
    raise exception '0010: storage_gc missing';
  end if;

  -- Prove no function still writes to the storage schema, which is the
  -- whole point of this migration.
  select string_agg(p.proname, ', ') into src
    from pg_proc p
    join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public'
     and p.prosrc ~* 'delete\s+from\s+storage\.objects';
  if src is not null then
    raise exception '0010: these functions still delete from storage.objects: %', src;
  end if;

  /*
   * Check the function exists with a single text parameter.
   *
   * Do NOT compare against pg_get_function_identity_arguments = 'text'.
   * That function returns the parameter NAME too — the real value here is
   * 'p_id text', so the comparison was always false. The migration then
   * raised, and because the whole file runs in one transaction the
   * exception rolled back every good statement with it. The function was
   * being created correctly the entire time; only this check was wrong.
   *
   * to_regprocedure resolves a signature directly and is immune to naming.
   */
  if to_regprocedure('public.delete_chat_message(text)') is null then
    raise exception '0010: delete_chat_message(text) was not created';
  end if;

  -- The old uuid version must be gone, or PostgREST sees two candidates
  -- and refuses to pick (PGRST203) — the same trap as send_chat in 0009.
  if to_regprocedure('public.delete_chat_message(uuid)') is not null then
    raise exception '0010: the old delete_chat_message(uuid) still exists';
  end if;

  raise notice '0010 OK — storage deletes now go through the Storage API';
end $$;
