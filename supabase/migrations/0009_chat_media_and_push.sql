-- =====================================================================
-- 0009 — chat images, chat stickers, and web-push subscriptions
-- =====================================================================
--
-- Three things, all additive and safe to re-run:
--
--   1. chat_messages gains 'image' and 'sticker' kinds.
--   2. A private `chat` storage bucket with a 7-day sweep, matching the
--      user's rule: images are TEMPORARY on the server, and the recipient
--      saves anything they want to keep to their own device.
--   3. push_subscriptions, so a phone can be woken by a real notification
--      even when the app is closed.
--
-- Also fixes a live gap: cleanup_ephemeral() never called cleanup_chat(),
-- so the 7-day chat sweep defined in 0007 was never actually running. The
-- cron job calls cleanup_ephemeral, and nothing called cleanup_chat.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. New message kinds
--
-- 'image'   -> body holds the storage path inside the `chat` bucket.
-- 'sticker' -> body holds the sticker id (e.g. "romantic/kiss__किस").
--              Sticker FILES are shipped with the app, never uploaded, so
--              this costs no storage at all.
-- ---------------------------------------------------------------------
/*
 * Same treatment for the kind constraint. It IS single-column so the
 * conventional name is right, but discovering it is free and removes the
 * assumption entirely.
 */
do $$
declare
  c record;
begin
  for c in
    select conname
      from pg_constraint
     where conrelid = 'public.chat_messages'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%kind%'
       and pg_get_constraintdef(oid) not ilike '%body%'
  loop
    execute format('alter table public.chat_messages drop constraint %I', c.conname);
    raise notice '0009: dropped stale kind constraint %', c.conname;
  end loop;
end $$;

alter table public.chat_messages
  add constraint chat_messages_kind_check
  check (kind in ('text', 'nudge', 'image', 'sticker'));

/*
 * Replace the body constraint.
 *
 * DO NOT guess its name. In 0007 the check is written on the `body` column
 * but its expression references BOTH `kind` and `body`. PostgreSQL names a
 * single-column check `{table}_{column}_check`, but a check spanning two or
 * more columns gets `{table}_check`. So the real name is
 * `chat_messages_check`, not `chat_messages_body_check`.
 *
 * My first version of this migration dropped `chat_messages_body_check`.
 * That name never existed, IF EXISTS swallowed it with only a NOTICE, and
 * the original text/nudge-only constraint stayed on the table. The migration
 * reported "Success. No rows returned" while every sticker and image insert
 * kept failing with:
 *
 *   new row for relation "chat_messages" violates check constraint
 *   "chat_messages_check"
 *
 * Rather than hardcode a name again, drop EVERY check constraint on this
 * table that mentions `body`, whatever it happens to be called. That is
 * correct regardless of how the table was originally created.
 */
do $$
declare
  c record;
begin
  for c in
    select conname
      from pg_constraint
     where conrelid = 'public.chat_messages'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%body%'
  loop
    execute format('alter table public.chat_messages drop constraint %I', c.conname);
    raise notice '0009: dropped stale body constraint %', c.conname;
  end loop;
end $$;

alter table public.chat_messages
  add constraint chat_messages_body_check
  check (
    (kind = 'nudge'   and body is null) or
    (kind = 'text'    and char_length(body) between 1 and 1000) or
    -- A storage path or a sticker id. 400 is far more than either needs.
    (kind in ('image', 'sticker') and char_length(body) between 1 and 400)
  );

-- Optional caption on an image, so a photo can carry a line of text.
alter table public.chat_messages
  add column if not exists caption text
  check (caption is null or char_length(caption) <= 300);

comment on column public.chat_messages.caption is
  'Optional caption for an image message.';


-- ---------------------------------------------------------------------
-- 2. send_chat() accepts the new kinds
-- ---------------------------------------------------------------------
/*
 * DROP THE OLD TWO-ARGUMENT VERSION FIRST.
 *
 * `create or replace function` only replaces when the argument list matches
 * EXACTLY. 0007 defined send_chat(text, text); adding a third parameter here
 * created an OVERLOAD rather than replacing it, so the database ended up with
 * both. A call with two named arguments then matched both candidates (the
 * third has a default) and PostgREST refused to pick:
 *
 *   PGRST203: Could not choose the best candidate function between
 *     public.send_chat(p_body => text, p_kind => text),
 *     public.send_chat(p_body => text, p_kind => text, p_caption => text)
 *
 * The visible symptom was that EVERY message failed to send, including plain
 * text, with an error mentioning a constraint violation. Dropping the old
 * signature leaves exactly one candidate.
 */
drop function if exists public.send_chat(text, text);

create or replace function public.send_chat(
  p_body    text default null,
  p_kind    text default 'text',
  p_caption text default null
)
returns table (
  id         uuid,
  couple_id  uuid,
  user_id    uuid,
  kind       text,
  body       text,
  caption    text,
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

  if p_kind not in ('text', 'nudge', 'image', 'sticker') then
    raise exception 'invalid kind';
  end if;

  select cc.couple_id into v_couple
    from public.couple_connections cc
   where cc.user_id = v_uid
   limit 1;

  if v_couple is null then
    raise exception 'not in a couple';
  end if;

  return query
  insert into public.chat_messages (couple_id, user_id, kind, body, caption)
  values (
    v_couple,
    v_uid,
    p_kind,
    case when p_kind = 'nudge' then null else p_body end,
    case when p_kind = 'image' then p_caption else null end
  )
  returning
    chat_messages.id,
    chat_messages.couple_id,
    chat_messages.user_id,
    chat_messages.kind,
    chat_messages.body,
    chat_messages.caption,
    chat_messages.created_at;
end $$;

grant execute on function public.send_chat(text, text, text) to authenticated;


-- ---------------------------------------------------------------------
-- 2b. Delete for everyone
--
-- WhatsApp-style: the sender can unsend. The row is kept as a tombstone
-- rather than removed, so the message visibly becomes "deleted" on both
-- devices instead of silently vanishing — a message that just disappears
-- reads like a bug or a sync failure.
-- ---------------------------------------------------------------------
alter table public.chat_messages
  add column if not exists deleted_at timestamptz;

comment on column public.chat_messages.deleted_at is
  'Set by delete_chat_message(). The row stays as a tombstone so both '
  'devices agree the message was withdrawn.';

create or replace function public.delete_chat_message(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_path text;
  v_kind text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select user_id, body, kind into v_owner, v_path, v_kind
    from public.chat_messages
   where id = p_id;

  if v_owner is null then
    return;                      -- already gone; deleting twice is fine
  end if;

  -- Only the sender may unsend. Letting the recipient delete the other
  -- person's message would be a way to erase evidence of what was said.
  if v_owner <> v_uid then
    raise exception 'you can only delete your own messages';
  end if;

  update public.chat_messages
     set deleted_at = now(),
         body = null,
         caption = null
   where id = p_id;

  -- Drop the image too, otherwise an "unsent" photo is still sitting in
  -- storage behind a signed URL the partner may already hold.
  if v_kind = 'image' and v_path is not null then
    delete from storage.objects
     where bucket_id = 'chat' and name = v_path;
  end if;
end $$;

grant execute on function public.delete_chat_message(uuid) to authenticated;

-- The body constraint must tolerate a tombstone (null body, any kind).
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.chat_messages'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%body%'
  loop
    execute format('alter table public.chat_messages drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.chat_messages
  add constraint chat_messages_body_check
  check (
    deleted_at is not null                                   -- tombstone
    or (kind = 'nudge'   and body is null)
    or (kind = 'text'    and char_length(body) between 1 and 1000)
    or (kind in ('image', 'sticker') and char_length(body) between 1 and 400)
  );


-- ---------------------------------------------------------------------
-- 3. The `chat` storage bucket
--
-- Private, image-only, 3 MB. The client compresses to WebP before upload,
-- so 3 MB is a ceiling nothing should ever approach.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('chat', 'chat', false)
on conflict (id) do nothing;

update storage.buckets
   set public = false,
       file_size_limit = 3 * 1024 * 1024,
       allowed_mime_types = array['image/webp','image/jpeg','image/png']
 where id = 'chat';

-- Same path convention as every other bucket: <uid>/... so the existing
-- ownership checks work unchanged.
drop policy if exists "chat files read"    on storage.objects;
drop policy if exists "chat files insert"  on storage.objects;
drop policy if exists "chat files delete"  on storage.objects;

-- Read your own chat images, and your partner's — they were sent TO you,
-- so being unable to open them would defeat the point.
create policy "chat files read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_partner(((storage.foldername(name))[1])::uuid)
    )
  );

create policy "chat files insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "chat files delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- ---------------------------------------------------------------------
-- 4. Push subscriptions
--
-- One row per device. A person can be signed in on a phone and a laptop and
-- should be reachable on both, so the key is the endpoint, not the user.
-- ---------------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  -- The browser's push endpoint. Unique: re-subscribing must update, not
  -- duplicate, or one message would fire several notifications.
  endpoint   text not null unique,
  p256dh     text not null,
  auth_key   text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);

create index if not exists ps_user_idx on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists ps_own_select on public.push_subscriptions;
create policy ps_own_select on public.push_subscriptions
  for select using (user_id = auth.uid());

drop policy if exists ps_own_insert on public.push_subscriptions;
create policy ps_own_insert on public.push_subscriptions
  for insert with check (user_id = auth.uid());

drop policy if exists ps_own_update on public.push_subscriptions;
create policy ps_own_update on public.push_subscriptions
  for update using (user_id = auth.uid());

drop policy if exists ps_own_delete on public.push_subscriptions;
create policy ps_own_delete on public.push_subscriptions
  for delete using (user_id = auth.uid());

-- Upsert helper: the browser hands back the same endpoint after a refresh,
-- and inserting again would violate the unique index.
create or replace function public.save_push_subscription(
  p_endpoint   text,
  p_p256dh     text,
  p_auth       text,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth_key, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, p_user_agent)
  on conflict (endpoint) do update
    set user_id    = excluded.user_id,
        p256dh     = excluded.p256dh,
        auth_key   = excluded.auth_key,
        user_agent = excluded.user_agent,
        last_seen  = now();
end $$;

grant execute on function public.save_push_subscription(text, text, text, text)
  to authenticated;

-- Look up where to send a notification for a given user's PARTNER.
-- SECURITY DEFINER because the edge function runs as the service role but
-- this keeps the couple logic in one place.
create or replace function public.partner_push_targets()
returns table (endpoint text, p256dh text, auth_key text)
language sql
security definer
set search_path = public
stable
as $$
  select ps.endpoint, ps.p256dh, ps.auth_key
    from public.couple_connections mine
    join public.couple_connections theirs
      on theirs.couple_id = mine.couple_id
     and theirs.user_id <> mine.user_id
    join public.push_subscriptions ps
      on ps.user_id = theirs.user_id
   where mine.user_id = auth.uid();
$$;

grant execute on function public.partner_push_targets() to authenticated;


-- ---------------------------------------------------------------------
-- 5. Sweeps
--
-- THE FIX: cleanup_ephemeral() is what the cron job calls, but it never
-- called cleanup_chat(). The 7-day chat sweep defined in 0007 has therefore
-- never run. Chat images are added to the same sweep.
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

  delete from storage.objects o
   where o.bucket_id = 'memories'
     and o.created_at < now() - interval '1 day'
     and not exists (
       select 1 from public.memory_media mm where mm.storage_path = o.name
     );

  delete from storage.objects
   where bucket_id = 'drawings' and created_at < now() - interval '7 days';

  -- Chat text/rows. Defined in 0007 but never wired into the cron path.
  perform public.cleanup_chat();

  -- Chat images are temporary by design: the recipient saves what they
  -- want to keep. Seven days matches the message sweep, so an image never
  -- outlives the message that carried it.
  delete from storage.objects
   where bucket_id = 'chat' and created_at < now() - interval '7 days';

  -- Push endpoints go stale when an app is uninstalled. A subscription not
  -- refreshed in 90 days is dead weight.
  delete from public.push_subscriptions
   where last_seen < now() - interval '90 days';
end $$;


-- =====================================================================
-- 6. Verification
-- =====================================================================
do $$
declare
  n int;
begin
  select count(*) into n from storage.buckets where id = 'chat';
  if n <> 1 then
    raise exception '0009: chat bucket missing';
  end if;

  select count(*) into n
    from information_schema.columns
   where table_schema = 'public'
     and table_name = 'chat_messages'
     and column_name = 'caption';
  if n <> 1 then
    raise exception '0009: caption column missing';
  end if;

  -- Prove the constraints actually accept the new kinds. A migration that
  -- reports success while the app still cannot insert is worse than one
  -- that fails loudly.
  begin
    insert into public.chat_messages (couple_id, user_id, kind, body)
    values ('00000000-0000-0000-0000-000000000000',
            '00000000-0000-0000-0000-000000000000',
            'sticker', 'selftest/x');
    raise exception 'unreachable';
  exception
    when check_violation then
      raise exception '0009 FAILED: chat_messages still rejects sticker rows. %', sqlerrm;
    when foreign_key_violation then
      -- Expected: the fake couple/user ids do not exist. Reaching the FK
      -- check means the CHECK constraints passed, which is what we test.
      null;
    when others then
      if sqlstate = 'P0001' and sqlerrm = 'unreachable' then
        null;  -- inserted cleanly, also fine
      else
        raise;
      end if;
  end;

  raise notice '0009 OK — chat media, push subscriptions, sweeps wired';
end $$;
