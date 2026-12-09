-- PROJ-3: weather_thresholds (one set of limits per account) and weather_checks (the last check).
-- ACs: AC-12 (own row only, nothing for anon), AC-13 (deleted with the account via profiles /
--      saved_locations cascade), AC-14 (the check hangs on the saved place and goes with it),
--      AC-15 (no coordinates, e-mail or IP in the check), EC-3 (primary key = user id: one row per
--      user, saving is an upsert), AC-3 (ranges, decimals and yellow-milder-than-red also enforced here).

create table public.weather_thresholds (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  max_temp_yellow numeric not null check (max_temp_yellow between -40 and 50 and max_temp_yellow = round(max_temp_yellow, 1)),
  max_temp_red numeric not null check (max_temp_red between -40 and 50 and max_temp_red = round(max_temp_red, 1)),
  min_temp_yellow numeric not null check (min_temp_yellow between -40 and 50 and min_temp_yellow = round(min_temp_yellow, 1)),
  min_temp_red numeric not null check (min_temp_red between -40 and 50 and min_temp_red = round(min_temp_red, 1)),
  precip_prob_yellow smallint not null check (precip_prob_yellow between 0 and 100),
  precip_prob_red smallint not null check (precip_prob_red between 0 and 100),
  precip_sum_yellow numeric not null check (precip_sum_yellow between 0 and 200 and precip_sum_yellow = round(precip_sum_yellow, 1)),
  precip_sum_red numeric not null check (precip_sum_red between 0 and 200 and precip_sum_red = round(precip_sum_red, 1)),
  wind_yellow smallint not null check (wind_yellow between 0 and 200),
  wind_red smallint not null check (wind_red between 0 and 200),
  updated_at timestamptz not null default now(),
  -- Yellow is strictly milder than red: lower for upper limits, warmer for the minimum temperature.
  constraint weather_thresholds_max_temp_order check (max_temp_yellow < max_temp_red),
  constraint weather_thresholds_min_temp_order check (min_temp_yellow > min_temp_red),
  constraint weather_thresholds_precip_prob_order check (precip_prob_yellow < precip_prob_red),
  constraint weather_thresholds_precip_sum_order check (precip_sum_yellow < precip_sum_red),
  constraint weather_thresholds_wind_order check (wind_yellow < wind_red)
);

comment on table public.weather_thresholds is
  'PROJ-3: the user''s ten limits (yellow/red for five rules). Replaced on save, deleted with the profile.';

create table public.weather_checks (
  -- Hangs on the saved place, not on the profile: removing the place removes the check (AC-14).
  user_id uuid primary key references public.saved_locations (user_id) on delete cascade,
  checked_at timestamptz not null,
  source text not null check (source = 'Open-Meteo'),
  name text not null check (char_length(name) between 1 and 200),
  region text check (region is null or char_length(region) between 1 and 200),
  country text not null check (char_length(country) between 1 and 100),
  -- Snapshot of the three rated days (values, day colour, reasons); checked in full by the server.
  days jsonb not null check (jsonb_typeof(days) = 'array' and jsonb_array_length(days) = 3),
  -- Snapshot of the ten limits used for this check.
  thresholds jsonb not null check (jsonb_typeof(thresholds) = 'object')
);

comment on table public.weather_checks is
  'PROJ-3: the user''s last weather check (snapshot, no coordinates). Replaced by the next check, deleted with the saved place.';

-- Supabase grants every new public table to anon/authenticated by default. Start from nothing,
-- then grant exactly the operations the feature uses, to signed-in users only.
alter table public.weather_thresholds enable row level security;
alter table public.weather_checks enable row level security;

revoke all on table public.weather_thresholds from public, anon, authenticated;
revoke all on table public.weather_checks from public, anon, authenticated;
grant select, insert, update, delete on table public.weather_thresholds to authenticated;
grant select, insert, update, delete on table public.weather_checks to authenticated;

create policy "weather_thresholds_select_own"
  on public.weather_thresholds for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "weather_thresholds_insert_own"
  on public.weather_thresholds for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "weather_thresholds_update_own"
  on public.weather_thresholds for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "weather_thresholds_delete_own"
  on public.weather_thresholds for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "weather_checks_select_own"
  on public.weather_checks for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "weather_checks_insert_own"
  on public.weather_checks for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "weather_checks_update_own"
  on public.weather_checks for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "weather_checks_delete_own"
  on public.weather_checks for delete to authenticated
  using ((select auth.uid()) = user_id);
