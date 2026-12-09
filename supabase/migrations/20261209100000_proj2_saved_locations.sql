-- PROJ-2: saved_locations — at most one saved place per account, deleted with the profile.
-- ACs: AC-17 (own row only, all four operations), AC-18 (nothing for anon), AC-19 (cascade from
--      profiles, which cascades from auth.users), AC-21 (only name, region, country, coordinates),
--      EC-2 (primary key = user id: one row per user, save is an upsert).

create table public.saved_locations (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  region text check (region is null or char_length(region) between 1 and 200),
  country text not null check (char_length(country) between 1 and 100),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180)
);

comment on table public.saved_locations is
  'PROJ-2: the one saved place of a user (selected search hit). No search term, no forecast, no timestamps.';

alter table public.saved_locations enable row level security;

-- Supabase grants every new public table to anon/authenticated by default. Start from nothing,
-- then grant exactly the operations the feature uses, to signed-in users only.
revoke all on table public.saved_locations from public, anon, authenticated;
grant select, insert, update, delete on table public.saved_locations to authenticated;

create policy "saved_locations_select_own"
  on public.saved_locations for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "saved_locations_insert_own"
  on public.saved_locations for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "saved_locations_update_own"
  on public.saved_locations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "saved_locations_delete_own"
  on public.saved_locations for delete to authenticated
  using ((select auth.uid()) = user_id);
