-- PROJ-3 BUG-1: the last weather check is computed by the server, so only the server writes it.
-- Before, `authenticated` could insert/update its own row through the REST API with made-up days,
-- thresholds, extra JSON fields (e.g. coordinates, against AC-15) and any checked_at.
-- Now signed-in users may only read their own check (AC-9, AC-12); saveCheck writes it through the
-- server-only service-role client with the user id from requireUser() (design.md → BUG-1 fix).
-- Deleting still works through the cascades from saved_locations / the account (AC-13, AC-14):
-- referential actions do not need the user's table privileges.

revoke insert, update, delete on table public.weather_checks from authenticated;

drop policy "weather_checks_insert_own" on public.weather_checks;
drop policy "weather_checks_update_own" on public.weather_checks;
drop policy "weather_checks_delete_own" on public.weather_checks;

-- Table privileges are separate from RLS bypass: grant the server role exactly what the upsert needs.
grant select, insert, update on table public.weather_checks to service_role;
