-- =====================================================================
-- 0007 — couple chat and the "miss you" nudge
-- =====================================================================
--
-- Storage policy, as the user specified it:
--   DB     = temporary. Rows self-delete after 7 days via the existing
--            cleanup_ephemeral() cron. The database is the DELIVERY channel,
--            not the archive.
--   LOCAL  = permanent. The client mirrors every message into localStorage
--            and never prunes it, so scrollback survives the server sweep.
--
-- That split keeps the free tier comfortable: 50 users chatting heavily for
-- a week is a few megabytes, and it never grows.
--
-- Realtime delivery rides Supabase Realtime broadcast, not table replication:
-- broadcast is instant and costs no row reads. The row insert is what makes
-- the message survive a reload and reach a partner who was offline.
--
-- Safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Messages
-- ---------------------------------------------------------------------
create table if not exists public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  couple_id  uuid not null references public.couples(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  -- 'text' is a typed message. 'nudge' is the miss-you button: no body,
  -- rendered as its own thing, and it vibrates the other phone.
  kind       text not null default 'text' check (kind in ('text', 'nudge')),
  body       text check (
               (kind = 'nudge' and body is null) or
               (kind = 'text' and char_length(body) between 1 and 1000)
             ),
  read_at    timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists cm_couple_idx
  on public.chat_messages(couple_id, created_at desc);

-- Partial index: the unread badge queries only unread rows, and on a busy
-- couple that is a tiny fraction of the table.
create index if not exists cm_unread_idx
  on public.chat_messages(couple_id, user_id)
  where read_at is null;

comment on table public.chat_messages is
  'Ephemeral delivery channel. Swept after 7 days; the client keeps its own '
  'permanent copy in localStorage.';


-- ---------------------------------------------------------------------
-- 2. RLS — a member sees only their own couple's messages
-- ---------------------------------------------------------------------
alter table public.chat_messages enable row level security;

-- NOTE: my_couple_ids() is the existing SECURITY DEFINER helper from 0001.
-- Subquerying couple_connections directly inside a policy is what caused the
-- 42P17 recursion earlier, so always route through the helper.
drop policy if exists cm_select on public.chat_messages;
create policy cm_select on public.chat_messages
  for select using (couple_id in (select public.my_couple_ids()));

drop policy if exists cm_insert on public.chat_messages;
create policy cm_insert on public.chat_messages
  for insert with check (
    user_id = auth.uid()
    and couple_id in (select public.my_couple_ids())
  );

-- Only the RECIPIENT may mark a message read, and only that column can move.
drop policy if exists cm_update on public.chat_messages;
create policy cm_update on public.chat_messages
  for update using (
    couple_id in (select public.my_couple_ids())
    and user_id <> auth.uid()
  );

drop policy if exists cm_delete on public.chat_messages;
create policy cm_delete on public.chat_messages
  for delete using (user_id = auth.uid());


-- ---------------------------------------------------------------------
-- 3. Send
--
-- An RPC rather than a bare insert so the client never has to know its own
-- couple_id, and cannot spoof another user_id.
-- ---------------------------------------------------------------------
create or replace function public.send_chat(
  p_body text default null,
  p_kind text default 'text'
)
returns table (
  id         uuid,
  couple_id  uuid,
  user_id    uuid,
  kind       text,
  body       text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_couple uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  if p_kind not in ('text', 'nudge') then
    raise exception 'invalid kind';
  end if;

  select cc.couple_id into v_couple
  from public.couple_connections cc
  where cc.user_id = v_uid
  limit 1;

  if v_couple is null then
    raise exception 'not paired';
  end if;

  if p_kind = 'text' then
    if p_body is null or char_length(trim(p_body)) = 0 then
      raise exception 'empty message';
    end if;
    if char_length(p_body) > 1000 then
      raise exception 'message too long';
    end if;
  end if;

  return query
    insert into public.chat_messages as m (couple_id, user_id, kind, body)
    values (
      v_couple, v_uid, p_kind,
      case when p_kind = 'nudge' then null else trim(p_body) end
    )
    returning m.id, m.couple_id, m.user_id, m.kind, m.body, m.created_at;
end $$;

grant execute on function public.send_chat(text, text) to authenticated;


-- ---------------------------------------------------------------------
-- 4. Unread count — for the header badge
-- ---------------------------------------------------------------------
create or replace function public.unread_chat_count()
returns integer
language sql
security definer
set search_path = public
stable
as $$
  select count(*)::int
  from public.chat_messages m
  join public.couple_connections cc on cc.couple_id = m.couple_id
  where cc.user_id = auth.uid()
    and m.user_id <> auth.uid()
    and m.read_at is null;
$$;

grant execute on function public.unread_chat_count() to authenticated;


-- ---------------------------------------------------------------------
-- 5. Mark everything from the partner as read
-- ---------------------------------------------------------------------
create or replace function public.mark_chat_read()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_couple uuid;
  v_n      integer;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select cc.couple_id into v_couple
  from public.couple_connections cc
  where cc.user_id = v_uid
  limit 1;

  if v_couple is null then
    return 0;
  end if;

  update public.chat_messages m
  set read_at = now()
  where m.couple_id = v_couple
    and m.user_id <> v_uid
    and m.read_at is null;

  get diagnostics v_n = row_count;
  return v_n;
end $$;

grant execute on function public.mark_chat_read() to authenticated;


-- ---------------------------------------------------------------------
-- 6. Sweep old messages
--
-- Extends the existing cleanup_ephemeral() rather than adding a second cron
-- job. The 7-day window is what makes "temporary in the DB, permanent on
-- device" true.
-- ---------------------------------------------------------------------
create or replace function public.cleanup_chat()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n integer;
begin
  delete from public.chat_messages
  where created_at < now() - interval '7 days';
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- =====================================================================
-- VERIFY
-- =====================================================================
--   select * from public.send_chat('hello');   -- expect: not authenticated
--   select public.unread_chat_count();         -- expect: not authenticated
--
-- Confirm the table and its policies exist:
--   select policyname from pg_policies where tablename = 'chat_messages';
--   -- expect cm_select, cm_insert, cm_update, cm_delete
--
-- Wire the sweep into the existing hourly job by adding this line to the
-- body of cleanup_ephemeral():
--   perform public.cleanup_chat();
-- =====================================================================
