-- PROJ-1 BUG-5: a signup that fails the bot check (Turnstile) must not use up one of the five
-- signups per hour (AC-7, AC-8). record_signup_attempt counts before Supabase checks the
-- CAPTCHA, so it now returns the id of the event it wrote, and release_signup_attempt removes
-- exactly that event again when Supabase answers captcha_failed.
-- The first throttle migration has shipped to the hosted project, so it is corrected forward here.

create or replace function public.record_signup_attempt(p_source_hash text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_now timestamptz;
  v_count integer;
  v_oldest timestamptz;
  v_id bigint;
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
  values ('signup_source', p_source_hash, 'registrierung', v_now)
  returning id into v_id;

  return jsonb_build_object('status', 'allowed', 'event_id', v_id);
end;
$$;

-- Gives back one signup slot. Only a signup event younger than one minute can be removed, so the
-- function cannot be used to clear older history; the server calls it right after Supabase
-- answered (timeout 10 seconds).
create function public.release_signup_attempt(p_event_id bigint)
returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from public.auth_throttle_events e
   where e.id = p_event_id
     and e.scope = 'signup_source'
     and e.kind = 'registrierung'
     and e.created_at > pg_catalog.clock_timestamp() - interval '1 minute';
end;
$$;

revoke execute on function public.release_signup_attempt(bigint) from public, anon, authenticated;
grant execute on function public.release_signup_attempt(bigint) to service_role;
