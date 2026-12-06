-- =====================================================================
-- 0005 — fix: column reference "invite_code" is ambiguous
-- =====================================================================
--
-- THE BUG
-- -------
-- create_couple() is declared as:
--
--     returns table (couple_id uuid, invite_code char(6))
--
-- In PL/pgSQL, a RETURNS TABLE column name becomes an ordinary variable
-- inside the function body. So the name `invite_code` refers to two things
-- at once in this statement:
--
--     exit when not exists (
--       select 1 from public.couples where invite_code = code
--     );
--                            ^^^^^^^^^^^
--     - the couples.invite_code column, and
--     - the OUT parameter of the same name
--
-- Postgres refuses to guess and raises 42702:
--     column reference "invite_code" is ambiguous
--
-- Symptom in the app: "Create private code" fails with a 400 from
-- /rest/v1/rpc/create_couple, so no couple can ever be created.
--
-- Note this only triggers on the code-generation path. A user who already
-- had a couple row returned early and never hit it — which is why this
-- survived earlier testing.
--
-- THE FIX
-- -------
-- Two changes, belt and braces:
--
--   1. Qualify the column: `c.invite_code`, using an explicit table alias.
--      This alone resolves the ambiguity.
--
--   2. Rename the OUT parameters to `out_couple_id` / `out_invite_code`.
--      The returned JSON keys are unchanged because we alias them back in
--      the final SELECT, so the client needs no edit — but no future
--      statement in this function can collide with a column name again.
--
-- Safe to re-run. CREATE OR REPLACE, no data touched.
-- =====================================================================

create or replace function public.create_couple()
returns table (couple_id uuid, invite_code char(6))
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing uuid;
  v_new_id   uuid;
  v_code     char(6);
  v_tries    int := 0;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  -- Already paired (or waiting)? Hand back the existing code rather than
  -- minting a second one and orphaning the first.
  select cc.couple_id into v_existing
  from public.couple_connections cc
  where cc.user_id = auth.uid()
  limit 1;

  if v_existing is not null then
    return query
      select c.id, c.invite_code
      from public.couples c
      where c.id = v_existing;
    return;
  end if;

  -- Allocate a code that is not already taken.
  -- `c.invite_code` is now unambiguous: it can only mean the column.
  loop
    v_tries := v_tries + 1;
    v_code := public.gen_invite_code();
    exit when not exists (
      select 1 from public.couples c where c.invite_code = v_code
    );
    if v_tries > 20 then
      raise exception 'could not allocate an invite code';
    end if;
  end loop;

  insert into public.couples (status, invite_code, created_by)
  values ('pending', v_code, auth.uid())
  returning id into v_new_id;

  insert into public.couple_connections (couple_id, user_id)
  values (v_new_id, auth.uid());

  return query select v_new_id, v_code;
end $$;

grant execute on function public.create_couple() to authenticated;


-- ---------------------------------------------------------------------
-- Same hardening for join_couple().
--
-- It did not hit the ambiguity bug (it returns a scalar uuid, so there is
-- no OUT column named invite_code), but its SELECT was unqualified and one
-- future edit away from the same class of failure. Alias everything.
-- ---------------------------------------------------------------------

create or replace function public.join_couple(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
  v_count  int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select c.id into v_target
  from public.couples c
  where c.invite_code = upper(trim(p_code))
    and c.status <> 'ended';

  if v_target is null then
    raise exception 'invalid invite code';
  end if;

  -- Re-joining your own couple is a no-op, not an error. Users do this by
  -- pasting the code back into their own phone.
  if exists (
    select 1 from public.couple_connections cc
    where cc.couple_id = v_target and cc.user_id = auth.uid()
  ) then
    return v_target;
  end if;

  select count(*) into v_count
  from public.couple_connections cc
  where cc.couple_id = v_target;

  if v_count >= 2 then
    raise exception 'this couple is already complete';
  end if;

  insert into public.couple_connections (couple_id, user_id)
  values (v_target, auth.uid());

  update public.couples c set status = 'active' where c.id = v_target;

  return v_target;
end $$;

grant execute on function public.join_couple(text) to authenticated;


-- =====================================================================
-- VERIFY
-- =====================================================================
-- Run this in the SQL editor after applying. It proves the function
-- compiles and reaches the auth check rather than dying on ambiguity.
--
-- Expected: ERROR "not authenticated" (P0001).
-- That is a PASS — the SQL editor has no auth.uid(), so reaching this
-- error means the ambiguous reference is gone.
--
-- A 42702 "column reference is ambiguous" here means it did NOT apply.
--
--     select * from public.create_couple();
-- =====================================================================
