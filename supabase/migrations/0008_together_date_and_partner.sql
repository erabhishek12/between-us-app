-- =====================================================================
-- 0008 — together date in the database, and partner removal
--
-- PROBLEM 1: the together-since date lived only in localStorage. Set it on
-- your phone, sign in on a laptop, and the app asked for it again — the two
-- devices had no shared copy. It also could not be set by one partner and
-- seen by the other, which is the whole point of a shared date.
--
-- PROBLEM 2: there was no way to leave a couple. Once linked you were linked
-- forever; changing partner meant creating a new account.
--
-- Safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. The shared date
-- ---------------------------------------------------------------------
-- Stored on the COUPLE, not the user, so both sides read one value and
-- either side may write it.
--
-- `date` and not `timestamptz`: an anniversary is a calendar day, not an
-- instant. Storing it as a timestamp made the day shift across timezones —
-- a date set in IST could read as the previous day elsewhere.
alter table public.couples
  add column if not exists together_since date,
  add column if not exists date_set_by    uuid references auth.users(id) on delete set null,
  add column if not exists date_set_at    timestamptz;

-- ---------------------------------------------------------------------
-- 2. Read the date
-- ---------------------------------------------------------------------
create or replace function public.get_together_date()
returns table (together_since date, set_by uuid, set_at timestamptz)
language sql
security definer
set search_path = public
as $$
  select c.together_since, c.date_set_by, c.date_set_at
  from public.couples c
  join public.couple_connections cc on cc.couple_id = c.id
  where cc.user_id = auth.uid()
    and c.status <> 'ended'
  order by cc.joined_at desc
  limit 1;
$$;

grant execute on function public.get_together_date() to authenticated;

-- ---------------------------------------------------------------------
-- 3. Set the date — either partner may call this
-- ---------------------------------------------------------------------
create or replace function public.set_together_date(d date)
returns date
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
begin
  if d is null then
    raise exception 'date required';
  end if;

  -- A date in the future is always a mistake and would make the "days
  -- together" counter render a negative number.
  if d > current_date then
    raise exception 'together date cannot be in the future';
  end if;

  select c.id into target
  from public.couples c
  join public.couple_connections cc on cc.couple_id = c.id
  where cc.user_id = auth.uid()
    and c.status <> 'ended'
  order by cc.joined_at desc
  limit 1;

  if target is null then
    raise exception 'no active couple';
  end if;

  update public.couples
     set together_since = d,
         date_set_by    = auth.uid(),
         date_set_at    = now()
   where id = target;

  return d;
end $$;

grant execute on function public.set_together_date(date) to authenticated;

-- ---------------------------------------------------------------------
-- 4. Leave the couple
-- ---------------------------------------------------------------------
-- Removes the caller from their couple so they can link to someone else.
-- The couple row is marked ended rather than deleted, because memories,
-- notes and progress reference it and cascade-deleting would wipe the
-- other partner's history too.
create or replace function public.leave_couple()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  target    uuid;
  remaining int;
begin
  select c.id into target
  from public.couples c
  join public.couple_connections cc on cc.couple_id = c.id
  where cc.user_id = auth.uid()
    and c.status <> 'ended'
  order by cc.joined_at desc
  limit 1;

  if target is null then
    return false;
  end if;

  delete from public.couple_connections
   where couple_id = target and user_id = auth.uid();

  select count(*) into remaining
  from public.couple_connections where couple_id = target;

  -- Last one out ends the couple and frees the invite code for reuse.
  if remaining = 0 then
    update public.couples
       set status = 'ended', ended_at = now(), invite_code = null
     where id = target;
  else
    -- One partner left: drop back to pending so the remaining person can
    -- invite someone new with a fresh code.
    update public.couples
       set status = 'pending'
     where id = target;
  end if;

  return true;
end $$;

grant execute on function public.leave_couple() to authenticated;

-- ---------------------------------------------------------------------
-- 5. Who am I with?
-- ---------------------------------------------------------------------
-- The partner's display name and avatar, for the profile and partner
-- screens. SECURITY DEFINER because profiles RLS only exposes your own row.
create or replace function public.get_partner()
returns table (
  user_id       uuid,
  display_name  text,
  avatar_url    text,
  avatar_preset text,
  gender        text,
  joined_at     timestamptz
)
language sql
security definer
set search_path = public
as $$
  select p.user_id, p.display_name, p.avatar_url, p.avatar_preset,
         p.gender::text, cc.joined_at
  from public.couple_connections cc
  join public.couple_connections me
    on me.couple_id = cc.couple_id and me.user_id = auth.uid()
  join public.profiles p on p.user_id = cc.user_id
  join public.couples c  on c.id = cc.couple_id
  where cc.user_id <> auth.uid()
    and c.status <> 'ended'
  limit 1;
$$;

grant execute on function public.get_partner() to authenticated;
