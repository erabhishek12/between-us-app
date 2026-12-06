-- =====================================================================
-- 0001_init.sql — Between Us: full schema, RLS, and cleanup jobs.
--
-- Run this ONCE in the Supabase SQL editor.
-- It is idempotent: every object uses IF NOT EXISTS or is dropped first,
-- so re-running it is safe.
--
-- Design notes that matter:
--
--  * RLS is enabled on EVERY table, and every table has explicit policies.
--    A table with RLS on and no policy is invisible; a table with RLS off is
--    world-readable through the anon key. Both are bugs. There is a
--    verification query at the bottom that fails loudly if either happens.
--
--  * Membership is resolved through a SECURITY DEFINER helper, not through a
--    subquery on couple_connections inside its own policy. Doing the latter
--    causes infinite recursion, which is the single most common way a
--    Supabase couple-app schema breaks.
--
--  * Everything that is ephemeral (rooms, events, reactions) carries an
--    expiry column and is swept by pg_cron. Nothing accumulates silently on
--    a 500 MB free-tier database.
-- =====================================================================

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ---------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------
do $$ begin
  create type couple_status   as enum ('pending','active','paused','ended');
  create type play_mode       as enum ('together','long-distance');
  create type session_state   as enum ('active','paused','completed','abandoned');
  create type room_status     as enum ('waiting','active','closed');
  create type date_kind       as enum ('anniversary','first_meeting','first_chat',
                                       'first_date','birthday','custom');
  create type recurrence_kind as enum ('none','yearly','monthly');
  create type note_mood       as enum ('love','thanks','sorry','miss','proud','silly');
exception when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------
-- 2. profiles — one row per auth user
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'You',
  avatar_url   text,
  accent_glyph text default 'ui-heart-outline',
  birthday     date,
  timezone     text default 'Asia/Kolkata',
  locale       text default 'en',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. couples + connections
-- ---------------------------------------------------------------------
create table if not exists public.couples (
  id          uuid primary key default gen_random_uuid(),
  status      couple_status not null default 'pending',
  invite_code char(6) unique,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  ended_at    timestamptz
);

create table if not exists public.couple_connections (
  id                uuid primary key default gen_random_uuid(),
  couple_id         uuid not null references public.couples(id) on delete cascade,
  user_id           uuid not null references auth.users(id) on delete cascade,
  partner_nickname  text,
  joined_at         timestamptz not null default now(),
  unique (couple_id, user_id)
);

create index if not exists cc_user_idx   on public.couple_connections(user_id);
create index if not exists cc_couple_idx on public.couple_connections(couple_id);

-- ---------------------------------------------------------------------
-- 4. Membership helper
--
-- SECURITY DEFINER so it can read couple_connections without being subject
-- to that table's own RLS. Without this, "policy on couple_connections that
-- queries couple_connections" recurses forever.
-- ---------------------------------------------------------------------
create or replace function public.my_couple_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select couple_id from public.couple_connections where user_id = auth.uid();
$$;

revoke all on function public.my_couple_ids() from public;
grant execute on function public.my_couple_ids() to authenticated;

-- ---------------------------------------------------------------------
-- 5. relationship_dates
-- ---------------------------------------------------------------------
create table if not exists public.relationship_dates (
  id         uuid primary key default gen_random_uuid(),
  couple_id  uuid not null references public.couples(id) on delete cascade,
  kind       date_kind not null default 'custom',
  label      text,
  date       date not null,
  recurrence recurrence_kind not null default 'yearly',
  timezone   text default 'Asia/Kolkata',
  notify     boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists rd_couple_idx on public.relationship_dates(couple_id);

-- ---------------------------------------------------------------------
-- 6. love_notes
--
-- `open_at` is the sealed-until date. It is enforced in the SELECT policy,
-- so a sealed note written by the partner is not merely hidden in the UI —
-- the database refuses to return it. The author can always read their own.
-- ---------------------------------------------------------------------
create table if not exists public.love_notes (
  id         text primary key,
  couple_id  uuid references public.couples(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  body       text not null check (char_length(body) <= 2000),
  mood       note_mood not null default 'love',
  pinned     boolean not null default false,
  open_at    timestamptz,
  read_at    timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ln_couple_idx on public.love_notes(couple_id, created_at desc);
create index if not exists ln_user_idx   on public.love_notes(user_id, created_at desc);

-- ---------------------------------------------------------------------
-- 7. memories + media
-- ---------------------------------------------------------------------
create table if not exists public.memories (
  id          uuid primary key default gen_random_uuid(),
  couple_id   uuid references public.couples(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 80),
  description text check (char_length(description) <= 2000),
  place       text,
  occurred_on date not null default current_date,
  favourite   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists mem_couple_idx on public.memories(couple_id, occurred_on desc);

create table if not exists public.memory_media (
  id         uuid primary key default gen_random_uuid(),
  memory_id  uuid not null references public.memories(id) on delete cascade,
  storage_path text not null,
  width      int,
  height     int,
  bytes      int,
  position   int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists mm_memory_idx on public.memory_media(memory_id, position);

-- ---------------------------------------------------------------------
-- 8. game_sessions + results
-- ---------------------------------------------------------------------
create table if not exists public.game_sessions (
  id               uuid primary key default gen_random_uuid(),
  couple_id        uuid references public.couples(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  game_id          text not null,
  play_mode        play_mode not null default 'together',
  band             text,
  config           jsonb not null default '{}'::jsonb,
  seed             bigint,
  state            session_state not null default 'active',
  progress_current int not null default 0,
  progress_total   int,
  started_at       timestamptz not null default now(),
  ended_at         timestamptz,
  duration_ms      int
);
create index if not exists gs_couple_idx on public.game_sessions(couple_id, started_at desc);
create index if not exists gs_user_idx   on public.game_sessions(user_id, started_at desc);
create index if not exists gs_active_idx on public.game_sessions(state) where state = 'active';

-- ---------------------------------------------------------------------
-- 9. rooms + members + events (all ephemeral)
-- ---------------------------------------------------------------------
create table if not exists public.rooms (
  id         uuid primary key default gen_random_uuid(),
  code       char(6) not null unique,
  couple_id  uuid references public.couples(id) on delete cascade,
  game_id    text not null,
  config     jsonb not null default '{}'::jsonb,
  seed       bigint,
  host_id    uuid references auth.users(id) on delete cascade,
  status     room_status not null default 'waiting',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 hours'
);
create index if not exists rooms_code_idx    on public.rooms(code);
create index if not exists rooms_expires_idx on public.rooms(expires_at);

create table if not exists public.room_members (
  room_id      uuid not null references public.rooms(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null default 'guest',
  joined_at    timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table if not exists public.realtime_events (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references public.rooms(id) on delete cascade,
  seq        bigint not null,
  type       text not null,
  sender_id  uuid,
  payload    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists re_room_seq_idx on public.realtime_events(room_id, seq);
create index if not exists re_created_idx  on public.realtime_events(created_at);

-- ---------------------------------------------------------------------
-- 10. reactions — deliberately short-lived
-- ---------------------------------------------------------------------
create table if not exists public.reactions (
  id         uuid primary key default gen_random_uuid(),
  couple_id  uuid references public.couples(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  emoji      text not null,
  context    text,
  created_at timestamptz not null default now()
);
create index if not exists rx_created_idx on public.reactions(created_at);

-- ---------------------------------------------------------------------
-- 11. user_settings
-- ---------------------------------------------------------------------
create table if not exists public.user_settings (
  user_id            uuid primary key references auth.users(id) on delete cascade,
  sfx_enabled        boolean not null default true,
  sfx_volume         numeric(3,2) not null default 0.70,
  haptics_enabled    boolean not null default true,
  reduced_motion     text not null default 'system',
  lang_mode          text not null default 'en',
  store_card_history boolean not null default false,
  age_tier1          boolean not null default false,
  age_tier2          boolean not null default false,
  age_tier3          boolean not null default false,
  disclaimer_ack     boolean not null default false,
  updated_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 12. keepalive — defeats the 7-day free-tier auto-pause
-- ---------------------------------------------------------------------
create table if not exists public.keepalive (
  id         int primary key default 1,
  pinged_at  timestamptz not null default now(),
  constraint keepalive_single_row check (id = 1)
);
insert into public.keepalive (id) values (1) on conflict (id) do nothing;

-- =====================================================================
-- 13. ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles           enable row level security;
alter table public.couples            enable row level security;
alter table public.couple_connections enable row level security;
alter table public.relationship_dates enable row level security;
alter table public.love_notes         enable row level security;
alter table public.memories           enable row level security;
alter table public.memory_media       enable row level security;
alter table public.game_sessions      enable row level security;
alter table public.rooms              enable row level security;
alter table public.room_members       enable row level security;
alter table public.realtime_events    enable row level security;
alter table public.reactions          enable row level security;
alter table public.user_settings      enable row level security;
alter table public.keepalive          enable row level security;

-- Drop first so the migration can be re-run cleanly.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on %I.%I',
                   r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- ---- profiles: own row full access; partner may read ----------------
create policy profiles_own on public.profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy profiles_partner_read on public.profiles
  for select using (
    user_id in (
      select cc.user_id from public.couple_connections cc
      where cc.couple_id in (select public.my_couple_ids())
    )
  );

-- ---- couples --------------------------------------------------------
create policy couples_member_read on public.couples
  for select using (id in (select public.my_couple_ids()) or created_by = auth.uid());

create policy couples_insert on public.couples
  for insert with check (created_by = auth.uid());

create policy couples_member_update on public.couples
  for update using (id in (select public.my_couple_ids()))
  with check (id in (select public.my_couple_ids()));

-- ---- couple_connections --------------------------------------------
-- Read uses the helper (no recursion). Insert is restricted to your own
-- user_id, so you can join a couple but never enrol someone else.
create policy cc_read on public.couple_connections
  for select using (
    user_id = auth.uid() or couple_id in (select public.my_couple_ids())
  );

create policy cc_insert_self on public.couple_connections
  for insert with check (user_id = auth.uid());

create policy cc_update_self on public.couple_connections
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy cc_delete_self on public.couple_connections
  for delete using (user_id = auth.uid());

-- ---- couple-scoped tables ------------------------------------------
create policy rd_all on public.relationship_dates
  for all using (couple_id in (select public.my_couple_ids()))
  with check (couple_id in (select public.my_couple_ids()));

-- love_notes: author always; partner only once unsealed.
create policy ln_select on public.love_notes
  for select using (
    user_id = auth.uid()
    or (
      couple_id in (select public.my_couple_ids())
      and (open_at is null or open_at <= now())
    )
  );

create policy ln_insert on public.love_notes
  for insert with check (user_id = auth.uid());

create policy ln_update on public.love_notes
  for update using (
    user_id = auth.uid()
    or (couple_id in (select public.my_couple_ids())
        and (open_at is null or open_at <= now()))
  )
  with check (
    user_id = auth.uid() or couple_id in (select public.my_couple_ids())
  );

create policy ln_delete on public.love_notes
  for delete using (user_id = auth.uid());

create policy mem_all on public.memories
  for all using (
    user_id = auth.uid() or couple_id in (select public.my_couple_ids())
  )
  with check (
    user_id = auth.uid() or couple_id in (select public.my_couple_ids())
  );

create policy mm_all on public.memory_media
  for all using (
    memory_id in (
      select id from public.memories
      where user_id = auth.uid() or couple_id in (select public.my_couple_ids())
    )
  )
  with check (
    memory_id in (
      select id from public.memories
      where user_id = auth.uid() or couple_id in (select public.my_couple_ids())
    )
  );

create policy gs_all on public.game_sessions
  for all using (
    user_id = auth.uid() or couple_id in (select public.my_couple_ids())
  )
  with check (
    user_id = auth.uid() or couple_id in (select public.my_couple_ids())
  );

create policy rx_all on public.reactions
  for all using (
    user_id = auth.uid() or couple_id in (select public.my_couple_ids())
  )
  with check (user_id = auth.uid());

-- ---- rooms ----------------------------------------------------------
-- A room must be findable BY CODE before you are a member, otherwise
-- joining is impossible. Codes are 6 chars from a 32-symbol alphabet
-- (about 1e9 combinations) and rooms expire, so this is an acceptable
-- trade. Nothing sensitive lives on the row.
create policy rooms_read on public.rooms
  for select using (auth.uid() is not null and expires_at > now());

create policy rooms_insert on public.rooms
  for insert with check (host_id = auth.uid());

create policy rooms_update on public.rooms
  for update using (
    host_id = auth.uid()
    or id in (select room_id from public.room_members where user_id = auth.uid())
  );

create policy rooms_delete on public.rooms
  for delete using (host_id = auth.uid());

create policy rm_read on public.room_members
  for select using (
    user_id = auth.uid()
    or room_id in (select room_id from public.room_members where user_id = auth.uid())
  );

create policy rm_insert on public.room_members
  for insert with check (user_id = auth.uid());

create policy rm_update on public.room_members
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy rm_delete on public.room_members
  for delete using (user_id = auth.uid());

create policy re_read on public.realtime_events
  for select using (
    room_id in (select room_id from public.room_members where user_id = auth.uid())
  );

create policy re_insert on public.realtime_events
  for insert with check (
    sender_id = auth.uid()
    and room_id in (select room_id from public.room_members where user_id = auth.uid())
  );

-- ---- user_settings --------------------------------------------------
create policy us_own on public.user_settings
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---- keepalive: readable by anyone, writable by no one --------------
create policy ka_read on public.keepalive for select using (true);

-- =====================================================================
-- 14. New-user bootstrap
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(coalesce(new.email, 'You'), '@', 1)
    )
  )
  on conflict (user_id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- 15. Invite code + pairing
-- =====================================================================
-- Unambiguous alphabet: no O/0, no I/1, matching makeRoomCode() in the client.
create or replace function public.gen_invite_code()
returns char(6)
language plpgsql
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  out text := '';
  i int;
begin
  for i in 1..6 loop
    out := out || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return out;
end $$;

-- Create (or reuse) the caller's couple and return its invite code.
create or replace function public.create_couple()
returns table (couple_id uuid, invite_code char(6))
language plpgsql
security definer
set search_path = public
as $$
declare
  existing uuid;
  new_id   uuid;
  code     char(6);
  tries    int := 0;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select cc.couple_id into existing
  from public.couple_connections cc
  where cc.user_id = auth.uid()
  limit 1;

  if existing is not null then
    return query
      select c.id, c.invite_code from public.couples c where c.id = existing;
    return;
  end if;

  loop
    tries := tries + 1;
    code := public.gen_invite_code();
    exit when not exists (select 1 from public.couples where invite_code = code);
    if tries > 20 then
      raise exception 'could not allocate an invite code';
    end if;
  end loop;

  insert into public.couples (status, invite_code, created_by)
  values ('pending', code, auth.uid())
  returning id into new_id;

  insert into public.couple_connections (couple_id, user_id)
  values (new_id, auth.uid());

  return query select new_id, code;
end $$;

grant execute on function public.create_couple() to authenticated;

-- Join by code. Refuses a full couple and refuses self-pairing.
create or replace function public.join_couple(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
  n      int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select id into target
  from public.couples
  where invite_code = upper(trim(p_code)) and status <> 'ended';

  if target is null then
    raise exception 'invalid invite code';
  end if;

  if exists (select 1 from public.couple_connections
             where couple_id = target and user_id = auth.uid()) then
    return target;
  end if;

  select count(*) into n from public.couple_connections where couple_id = target;
  if n >= 2 then
    raise exception 'this couple is already complete';
  end if;

  insert into public.couple_connections (couple_id, user_id)
  values (target, auth.uid());

  update public.couples set status = 'active' where id = target;
  return target;
end $$;

grant execute on function public.join_couple(text) to authenticated;

-- =====================================================================
-- 16. Cleanup (pg_cron)
-- =====================================================================
create extension if not exists pg_cron;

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
end $$;

do $$ begin
  perform cron.unschedule('between-us-cleanup');
exception when others then null;
end $$;

select cron.schedule('between-us-cleanup', '17 * * * *',
                     $$select public.cleanup_ephemeral()$$);

-- =====================================================================
-- 17. Verification — this SHOULD return zero rows.
-- Any row here is a table that is either unprotected or unreachable.
-- =====================================================================
select
  c.relname                                as table_name,
  c.relrowsecurity                         as rls_enabled,
  count(p.policyname)                      as policy_count,
  case
    when not c.relrowsecurity then 'RLS OFF — table is world readable'
    when count(p.policyname) = 0 then 'RLS on but NO POLICY — table unreachable'
  end                                      as problem
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policies p
       on p.schemaname = n.nspname and p.tablename = c.relname
where n.nspname = 'public' and c.relkind = 'r'
group by c.relname, c.relrowsecurity
having not c.relrowsecurity or count(p.policyname) = 0;
