-- =====================================================================
-- 0003_storage_policies.sql — make the three buckets usable.
--
-- Why this is needed
-- ------------------
-- The buckets (avatars, memories, drawings) exist but have ZERO policies.
-- storage.objects has RLS on by default, so zero policies means nobody can
-- upload — not even a signed-in user. Right now uploads fail with
-- "new row violates row-level security policy", which looks like a bug in
-- the app but is actually a missing grant.
--
-- The path convention
-- -------------------
-- Every object is stored under the owner's user id as the first folder:
--
--     avatars/<user_id>/photo.webp
--     memories/<user_id>/<memory_id>/01.webp
--     drawings/<user_id>/<room_id>.webp
--
-- That makes ownership checkable from the path alone:
--   (storage.foldername(name))[1] = auth.uid()::text
--
-- This is the standard Supabase pattern and it is why the client MUST always
-- prefix uploads with the user id. A file saved anywhere else is rejected.
--
-- Partners can READ each other's files (they are a couple, that is the
-- point) but can only WRITE their own. Deletes are owner-only, so nobody can
-- wipe their partner's memories in an argument.
--
-- Idempotent.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Bucket configuration
--
-- Private, with sane size caps and image-only MIME types. 5 MB for memories
-- because that is a compressed phone photo; 2 MB is plenty for an avatar or
-- a drawing export.
-- ---------------------------------------------------------------------
update storage.buckets
   set public = false,
       file_size_limit = 2 * 1024 * 1024,
       allowed_mime_types = array['image/webp','image/jpeg','image/png']
 where id = 'avatars';

update storage.buckets
   set public = false,
       file_size_limit = 5 * 1024 * 1024,
       allowed_mime_types = array['image/webp','image/jpeg','image/png']
 where id = 'memories';

update storage.buckets
   set public = false,
       file_size_limit = 2 * 1024 * 1024,
       allowed_mime_types = array['image/webp','image/png']
 where id = 'drawings';

-- ---------------------------------------------------------------------
-- 2. Helper: is this object owned by someone in my couple?
--
-- SECURITY DEFINER for the same reason as my_couple_ids — it must read
-- couple_connections without re-entering the caller's RLS.
-- ---------------------------------------------------------------------
create or replace function public.is_partner(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.couple_connections mine
    join public.couple_connections theirs on theirs.couple_id = mine.couple_id
    where mine.user_id = auth.uid()
      and theirs.user_id = target
  );
$$;

revoke all on function public.is_partner(uuid) from public;
grant execute on function public.is_partner(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Policies on storage.objects
-- ---------------------------------------------------------------------
drop policy if exists "own files read"       on storage.objects;
drop policy if exists "partner files read"   on storage.objects;
drop policy if exists "own files insert"     on storage.objects;
drop policy if exists "own files update"     on storage.objects;
drop policy if exists "own files delete"     on storage.objects;

-- Read your own, in any of our three buckets.
create policy "own files read" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('avatars','memories','drawings')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Read your partner's. Ownership comes from the path, then is_partner()
-- confirms you are actually paired with that user.
create policy "partner files read" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('avatars','memories','drawings')
    and public.is_partner(((storage.foldername(name))[1])::uuid)
  );

-- Write only inside your own folder.
create policy "own files insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars','memories','drawings')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "own files update" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars','memories','drawings')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('avatars','memories','drawings')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owner-only delete: a partner can look, never erase.
create policy "own files delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars','memories','drawings')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------
-- 4. Orphan sweep
--
-- A memory row can be deleted while its files linger, which quietly eats the
-- 1 GB storage quota. Fold this into the existing hourly cleanup.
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

  -- Storage rows whose parent memory no longer exists.
  delete from storage.objects o
   where o.bucket_id = 'memories'
     and o.created_at < now() - interval '1 day'
     and not exists (
       select 1 from public.memory_media mm where mm.storage_path = o.name
     );

  -- Drawings are transient by nature.
  delete from storage.objects
   where bucket_id = 'drawings' and created_at < now() - interval '7 days';
end $$;

-- =====================================================================
-- 5. Verification
-- =====================================================================
do $$
declare
  n int;
  b record;
begin
  raise notice '';
  raise notice '=== BUCKETS ===';
  for b in select id, public, file_size_limit from storage.buckets order by id loop
    raise notice '  %  public=%  limit=% MB',
      rpad(b.id, 10), b.public, round(b.file_size_limit / 1024.0 / 1024.0, 1);
    if b.public then
      raise notice '     WARNING: % is PUBLIC — anyone with the URL can read it', b.id;
    end if;
  end loop;

  select count(*) into n from pg_policies
   where schemaname = 'storage' and tablename = 'objects';
  raise notice '';
  raise notice '=== STORAGE POLICIES ===';
  raise notice '  % policies on storage.objects', n;
  if n >= 5 then
    raise notice '  uploads will work for signed-in users';
  else
    raise notice '  PROBLEM: expected at least 5';
  end if;
  raise notice '';
end $$;

select bucket_id, count(*) as policies
from pg_policies p
cross join lateral (select 'storage.objects'::text as bucket_id) x
where p.schemaname = 'storage' and p.tablename = 'objects'
group by bucket_id;
