-- =====================================================================
-- 0004_puzzle_photos.sql — let Couple Puzzle share a photo in long distance.
--
-- The problem
-- -----------
-- Couple Puzzle let you use your own photo, but the image stayed a local
-- object URL. In long distance that means the partner solves a DIFFERENT
-- picture — the moves stay in sync while the two people look at unrelated
-- images, which is worse than not supporting it at all.
--
-- The approach
-- ------------
-- Reuse the existing `drawings` bucket rather than adding a fourth one: both
-- are transient, image-only, 2 MB, and already swept by the hourly cron. A
-- puzzle photo is exactly as disposable as a drawing.
--
-- Files land at drawings/<user_id>/puzzle/<room>.webp, which the storage
-- policies from 0003 already cover — owner writes, partner reads, owner
-- deletes. No new policy needed.
--
-- What this migration adds is the CLEANUP, because a shared puzzle photo is
-- the most private thing the app will ever upload and it must not linger.
-- Drawings already expire after 7 days; puzzle photos get 24 hours.
-- =====================================================================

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

  -- Puzzle photos are the most personal thing we ever upload. One day, then
  -- gone, regardless of whether the couple finished the puzzle.
  delete from storage.objects
   where bucket_id = 'drawings'
     and name like '%/puzzle/%'
     and created_at < now() - interval '24 hours';

  -- Everything else in drawings is a canvas export.
  delete from storage.objects
   where bucket_id = 'drawings'
     and name not like '%/puzzle/%'
     and created_at < now() - interval '7 days';
end $$;

-- =====================================================================
-- Verification
-- =====================================================================
do $$
declare n int;
begin
  select count(*) into n from pg_proc p
    join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and p.proname = 'cleanup_ephemeral';
  if n = 1 then
    raise notice 'cleanup_ephemeral updated — puzzle photos expire in 24h';
  else
    raise exception 'cleanup function missing';
  end if;

  select count(*) into n from cron.job where jobname = 'between-us-cleanup';
  raise notice 'cleanup cron scheduled: %', n = 1;
end $$;
