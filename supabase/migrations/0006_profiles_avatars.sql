-- =====================================================================
-- 0006 — editable profiles, built-in avatars, partner visibility
-- =====================================================================
--
-- What this adds
-- --------------
--   1. `gender` on profiles, so a member who uploads nothing still gets a
--      sensible built-in avatar instead of an empty circle.
--   2. `avatar_preset` — the id of one of the shipped chibi avatars. Kept
--      separate from `avatar_url` so choosing a preset does not destroy an
--      uploaded photo, and clearing an upload falls back to the preset
--      rather than to nothing.
--   3. An RPC to read the PARTNER's profile. RLS correctly stops a member
--      reading arbitrary rows in `profiles`, but a couple must be able to
--      see each other's name and picture. A SECURITY DEFINER function with
--      an explicit couple check is the narrow hole — never a broader policy.
--
-- Avatar precedence, decided here and mirrored in the client:
--      avatar_url  (their own upload)
--   -> avatar_preset (a chibi they picked)
--   -> gender default (chibi chosen for them)
--   -> neutral default
--
-- Safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------
alter table public.profiles
  add column if not exists gender text
    check (gender in ('feminine', 'masculine', 'other', 'unset'))
    default 'unset';

alter table public.profiles
  add column if not exists avatar_preset text;

-- A short bio the partner can see. Optional, capped so it cannot become a
-- storage problem.
alter table public.profiles
  add column if not exists tagline text
    check (tagline is null or char_length(tagline) <= 120);

comment on column public.profiles.gender is
  'Only used to pick a default avatar when none is set. Never shown as a label.';
comment on column public.profiles.avatar_preset is
  'Id of a built-in chibi avatar, e.g. av-f-01. Lower priority than avatar_url.';


-- ---------------------------------------------------------------------
-- 2. Update own profile
--
-- A single RPC rather than a table UPDATE policy, so the client cannot
-- write columns it has no business writing (created_at, user_id).
-- Every argument is optional: pass null to leave a field untouched.
-- ---------------------------------------------------------------------
create or replace function public.update_my_profile(
  p_display_name  text default null,
  p_avatar_url    text default null,
  p_avatar_preset text default null,
  p_gender        text default null,
  p_tagline       text default null,
  p_clear_avatar  boolean default false
)
returns table (
  display_name  text,
  avatar_url    text,
  avatar_preset text,
  gender        text,
  tagline       text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  -- Names are trimmed and length-checked here so the rule holds no matter
  -- which client is calling.
  if p_display_name is not null then
    if char_length(trim(p_display_name)) = 0 then
      raise exception 'name cannot be empty';
    end if;
    if char_length(trim(p_display_name)) > 32 then
      raise exception 'name is too long';
    end if;
  end if;

  if p_gender is not null
     and p_gender not in ('feminine', 'masculine', 'other', 'unset') then
    raise exception 'invalid gender value';
  end if;

  insert into public.profiles as pr (user_id, display_name)
  values (v_uid, coalesce(trim(p_display_name), 'You'))
  on conflict (user_id) do nothing;

  update public.profiles pr
  set
    display_name  = coalesce(trim(p_display_name), pr.display_name),
    -- p_clear_avatar wins, so "remove my photo" is expressible without
    -- overloading null (which means "leave unchanged" everywhere else).
    avatar_url    = case
                      when p_clear_avatar then null
                      else coalesce(p_avatar_url, pr.avatar_url)
                    end,
    avatar_preset = coalesce(p_avatar_preset, pr.avatar_preset),
    gender        = coalesce(p_gender, pr.gender),
    tagline       = coalesce(p_tagline, pr.tagline),
    updated_at    = now()
  where pr.user_id = v_uid;

  return query
    select pr.display_name, pr.avatar_url, pr.avatar_preset, pr.gender, pr.tagline
    from public.profiles pr
    where pr.user_id = v_uid;
end $$;

grant execute on function public.update_my_profile(
  text, text, text, text, text, boolean
) to authenticated;


-- ---------------------------------------------------------------------
-- 3. Read the partner's profile
--
-- Deliberately returns ONLY the display fields. No email, no birthday,
-- no timezone — a partner has no need for those and this function is the
-- one place the data crosses between accounts.
-- ---------------------------------------------------------------------
create or replace function public.get_partner_profile()
returns table (
  display_name  text,
  avatar_url    text,
  avatar_preset text,
  gender        text,
  tagline       text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_couple  uuid;
  v_partner uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select cc.couple_id into v_couple
  from public.couple_connections cc
  where cc.user_id = v_uid
  limit 1;

  if v_couple is null then
    return;                       -- not paired: empty result, not an error
  end if;

  select cc.user_id into v_partner
  from public.couple_connections cc
  where cc.couple_id = v_couple
    and cc.user_id <> v_uid
  limit 1;

  if v_partner is null then
    return;                       -- invite not accepted yet
  end if;

  return query
    select pr.display_name, pr.avatar_url, pr.avatar_preset, pr.gender, pr.tagline
    from public.profiles pr
    where pr.user_id = v_partner;
end $$;

grant execute on function public.get_partner_profile() to authenticated;


-- =====================================================================
-- VERIFY
-- =====================================================================
-- Run in the SQL editor. Both should raise P0001 'not authenticated',
-- which is the PASS: it proves they compiled and the auth guard is live.
--
--   select * from public.update_my_profile('Test');
--   select * from public.get_partner_profile();
--
-- Confirm the columns landed:
--   select column_name, data_type
--   from information_schema.columns
--   where table_name = 'profiles'
--     and column_name in ('gender','avatar_preset','tagline');
-- =====================================================================
