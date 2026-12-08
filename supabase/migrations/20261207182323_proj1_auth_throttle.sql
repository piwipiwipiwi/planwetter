-- PROJ-1: login / signup throttle (AC-8, AC-11, AC-12, EC-5).
-- Counters keyed by SHA-256 hashes of the normalized e-mail or the source; no plaintext, no user FK.
-- Only service_role (the Next.js server) may call the functions; anon/authenticated get nothing.
-- See features/PROJ-1-user-accounts-login/design.md → "Behaviors & Access", "Parallele Anfragen",
-- "Aufräumen der Zählerdaten".

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

create table public.auth_throttle_events (
  id bigint generated always as identity primary key,
  scope text not null check (scope in ('login_account', 'login_source', 'signup_source')),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  -- laufend = reserved login attempt, Supabase answer pending
  -- fehlgeschlagen = counted failed login
  -- registrierung = signup attempt
  kind text not null check (kind in ('laufend', 'fehlgeschlagen', 'registrierung')),
  created_at timestamptz not null default now()
);

create index auth_throttle_events_key_idx
  on public.auth_throttle_events (scope, key_hash, created_at);
create index auth_throttle_events_cleanup_idx
  on public.auth_throttle_events (kind, created_at);

create table public.auth_throttle_locks (
  scope text not null check (scope in ('login_account', 'login_source')),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  locked_until timestamptz not null,
  primary key (scope, key_hash)
);

create index auth_throttle_locks_until_idx on public.auth_throttle_locks (locked_until);

comment on table public.auth_throttle_events is
  'PROJ-1: throttle counters (hashed keys only). Deleted by cron: login ≤ 20 min, signup ≤ 65 min.';
comment on table public.auth_throttle_locks is
  'PROJ-1: active login locks (hashed keys only). Deleted by cron ≤ 5 min after they end.';

-- RLS on, no policies: nobody but service_role (which bypasses RLS) can touch the rows.
alter table public.auth_throttle_events enable row level security;
alter table public.auth_throttle_locks enable row level security;

revoke all on table public.auth_throttle_events from public, anon, authenticated;
revoke all on table public.auth_throttle_locks from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------------------------

-- Transaction-scoped exclusive lock per key. Callers always take keys in a fixed order
-- (login_account before login_source), so two calls never wait on each other in a cycle.
create function public.auth_throttle_lock_key(p_scope text, p_key_hash text)
returns void
language sql
set search_path = ''
as $$
  select pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_scope || ':' || p_key_hash, 0)
  );
$$;

-- Failed attempts that count for one login key right now: inside the 15-minute window and
-- newer than the end of an earlier, already expired lock.
create function public.auth_throttle_failed_count(p_scope text, p_key_hash text, p_now timestamptz)
returns integer
language sql
stable
set search_path = ''
as $$
  select count(*)::integer
  from public.auth_throttle_events e
  where e.scope = p_scope
    and e.key_hash = p_key_hash
    and e.kind = 'fehlgeschlagen'
    and e.created_at > p_now - interval '15 minutes'
    and e.created_at >= coalesce(
      (select l.locked_until
         from public.auth_throttle_locks l
        where l.scope = p_scope and l.key_hash = p_key_hash and l.locked_until <= p_now),
      '-infinity'::timestamptz
    );
$$;

-- ---------------------------------------------------------------------------------------------
-- Anmeldeversuch beginnen
-- Returns one of:
--   {"status":"allowed","event_ids":[<account id>,<source id>]}
--   {"status":"locked","retry_after_seconds":n}   (an active lock; the longer one wins)
--   {"status":"busy"}                              (5 slots taken by failures + pending, no lock)
-- Nothing is written unless both keys are allowed.
-- ---------------------------------------------------------------------------------------------

create function public.begin_login_attempt(p_account_hash text, p_source_hash text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz;
  v_scope text;
  v_hash text;
  v_locked_until timestamptz;
  v_retry integer := 0;
  v_locked boolean := false;
  v_busy boolean := false;
  v_count integer;
  v_account_id bigint;
  v_source_id bigint;
begin
  if p_account_hash !~ '^[0-9a-f]{64}$' or p_source_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid key hash' using errcode = '22023';
  end if;

  -- fixed order: account first, then source
  perform public.auth_throttle_lock_key('login_account', p_account_hash);
  perform public.auth_throttle_lock_key('login_source', p_source_hash);

  v_now := pg_catalog.clock_timestamp();

  foreach v_scope in array array['login_account', 'login_source'] loop
    v_hash := case when v_scope = 'login_account' then p_account_hash else p_source_hash end;

    -- opportunistic cleanup of this key (the cron job is the guarantee)
    delete from public.auth_throttle_events e
     where e.scope = v_scope and e.key_hash = v_hash
       and ((e.kind = 'laufend' and e.created_at <= v_now - interval '30 seconds')
         or (e.kind = 'fehlgeschlagen' and e.created_at <= v_now - interval '15 minutes'));

    select l.locked_until into v_locked_until
      from public.auth_throttle_locks l
     where l.scope = v_scope and l.key_hash = v_hash;

    if v_locked_until is not null and v_locked_until > v_now then
      v_locked := true;
      v_retry := greatest(
        v_retry,
        ceil(extract(epoch from (v_locked_until - v_now)))::integer
      );
    else
      select public.auth_throttle_failed_count(v_scope, v_hash, v_now)
           + (select count(*)::integer
                from public.auth_throttle_events e
               where e.scope = v_scope and e.key_hash = v_hash
                 and e.kind = 'laufend'
                 and e.created_at > v_now - interval '30 seconds')
        into v_count;
      if v_count >= 5 then
        v_busy := true;
      end if;
    end if;
  end loop;

  if v_locked then
    return jsonb_build_object('status', 'locked', 'retry_after_seconds', greatest(v_retry, 1));
  end if;
  if v_busy then
    return jsonb_build_object('status', 'busy');
  end if;

  insert into public.auth_throttle_events (scope, key_hash, kind, created_at)
  values ('login_account', p_account_hash, 'laufend', v_now)
  returning id into v_account_id;

  insert into public.auth_throttle_events (scope, key_hash, kind, created_at)
  values ('login_source', p_source_hash, 'laufend', v_now)
  returning id into v_source_id;

  return jsonb_build_object('status', 'allowed', 'event_ids', jsonb_build_array(v_account_id, v_source_id));
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Anmeldeversuch abschließen
-- p_outcome: 'success' | 'not_counted' → reservations deleted (slot freed)
--            'failed'                  → reservations become failures; a key reaching 5 failures
--                                        without an active lock is locked until now + 15 minutes
-- Reservations that already expired (> 30 s) are ignored: they never count as failures.
-- ---------------------------------------------------------------------------------------------

create function public.finish_login_attempt(p_event_ids bigint[], p_outcome text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz;
  v_key record;
begin
  if p_outcome not in ('success', 'not_counted', 'failed') then
    raise exception 'invalid outcome' using errcode = '22023';
  end if;

  if p_outcome in ('success', 'not_counted') then
    delete from public.auth_throttle_events e
     where e.id = any (p_event_ids) and e.kind = 'laufend';
    return;
  end if;

  -- take the key locks in the same fixed order as begin_login_attempt
  for v_key in
    select distinct e.scope, e.key_hash
      from public.auth_throttle_events e
     where e.id = any (p_event_ids) and e.kind = 'laufend'
     order by e.scope, e.key_hash
  loop
    perform public.auth_throttle_lock_key(v_key.scope, v_key.key_hash);
  end loop;

  v_now := pg_catalog.clock_timestamp();

  for v_key in
    update public.auth_throttle_events e
       set kind = 'fehlgeschlagen', created_at = v_now
     where e.id = any (p_event_ids)
       and e.kind = 'laufend'
       and e.created_at > v_now - interval '30 seconds'
    returning e.scope, e.key_hash
  loop
    if public.auth_throttle_failed_count(v_key.scope, v_key.key_hash, v_now) >= 5
       and not exists (
         select 1 from public.auth_throttle_locks l
          where l.scope = v_key.scope and l.key_hash = v_key.key_hash and l.locked_until > v_now
       )
    then
      insert into public.auth_throttle_locks (scope, key_hash, locked_until)
      values (v_key.scope, v_key.key_hash, v_now + interval '15 minutes')
      on conflict (scope, key_hash) do update set locked_until = excluded.locked_until;
    end if;
  end loop;

  -- expired reservations in the list are simply dropped
  delete from public.auth_throttle_events e
   where e.id = any (p_event_ids) and e.kind = 'laufend';
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Registrierungsversuch verbuchen (AC-8: 5 per source per 60 minutes)
-- Returns {"status":"allowed"} or {"status":"limited","retry_after_seconds":n}
-- ---------------------------------------------------------------------------------------------

create function public.record_signup_attempt(p_source_hash text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz;
  v_count integer;
  v_oldest timestamptz;
begin
  if p_source_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid key hash' using errcode = '22023';
  end if;

  perform public.auth_throttle_lock_key('signup_source', p_source_hash);
  v_now := pg_catalog.clock_timestamp();

  delete from public.auth_throttle_events e
   where e.scope = 'signup_source' and e.key_hash = p_source_hash
     and e.created_at <= v_now - interval '60 minutes';

  select count(*)::integer, min(e.created_at)
    into v_count, v_oldest
    from public.auth_throttle_events e
   where e.scope = 'signup_source' and e.key_hash = p_source_hash
     and e.kind = 'registrierung'
     and e.created_at > v_now - interval '60 minutes';

  if v_count >= 5 then
    return jsonb_build_object(
      'status', 'limited',
      'retry_after_seconds',
      greatest(ceil(extract(epoch from (v_oldest + interval '60 minutes' - v_now)))::integer, 1)
    );
  end if;

  insert into public.auth_throttle_events (scope, key_hash, kind, created_at)
  values ('signup_source', p_source_hash, 'registrierung', v_now);

  return jsonb_build_object('status', 'allowed');
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Zähler aufräumen (cron, every 5 minutes) → effective maximum retention:
-- login counters ≤ 20 min, signup counters ≤ 65 min, locks ≤ 5 min after their end.
-- ---------------------------------------------------------------------------------------------

create function public.cleanup_auth_throttle()
returns void
language sql
set search_path = ''
as $$
  delete from public.auth_throttle_events
   where (kind = 'laufend' and created_at <= now() - interval '30 seconds')
      or (kind = 'fehlgeschlagen' and created_at <= now() - interval '15 minutes')
      or (kind = 'registrierung' and created_at <= now() - interval '60 minutes');
  delete from public.auth_throttle_locks
   where locked_until <= now();
$$;

-- ---------------------------------------------------------------------------------------------
-- Execute rights: service_role only
-- ---------------------------------------------------------------------------------------------

revoke execute on function public.auth_throttle_lock_key(text, text) from public, anon, authenticated;
revoke execute on function public.auth_throttle_failed_count(text, text, timestamptz) from public, anon, authenticated;
revoke execute on function public.begin_login_attempt(text, text) from public, anon, authenticated;
revoke execute on function public.finish_login_attempt(bigint[], text) from public, anon, authenticated;
revoke execute on function public.record_signup_attempt(text) from public, anon, authenticated;
revoke execute on function public.cleanup_auth_throttle() from public, anon, authenticated;

grant execute on function public.auth_throttle_lock_key(text, text) to service_role;
grant execute on function public.auth_throttle_failed_count(text, text, timestamptz) to service_role;
grant execute on function public.begin_login_attempt(text, text) to service_role;
grant execute on function public.finish_login_attempt(bigint[], text) to service_role;
grant execute on function public.record_signup_attempt(text) to service_role;
grant execute on function public.cleanup_auth_throttle() to service_role;

-- ---------------------------------------------------------------------------------------------
-- Scheduled cleanup (pg_cron, included in the Free plan)
-- ---------------------------------------------------------------------------------------------

create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.schedule(
  'proj1-auth-throttle-cleanup',
  '*/5 * * * *',
  $$ select public.cleanup_auth_throttle(); $$
);

-- cron.job_run_details is never pruned by Supabase; keep 7 days (timestamps and status only).
select cron.schedule(
  'proj1-cron-run-details-cleanup',
  '0 3 * * *',
  $$ delete from cron.job_run_details where end_time < now() - interval '7 days'; $$
);
