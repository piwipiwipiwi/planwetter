-- PROJ-1: profiles — one row per auth account, created by trigger, deleted with the account.
-- ACs: AC-2 (exactly one profile), AC-20/AC-21 (RLS: own row only, read only; nothing for anon),
--      AC-22 (cascade delete), EC-3 (primary key = account id).

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.profiles is
  'PROJ-1: minimal profile per account (account link + registration time). Read-only for its owner.';

alter table public.profiles enable row level security;

-- Supabase grants every new public table to anon/authenticated by default. Start from nothing,
-- then grant exactly the one operation the feature uses.
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;

create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- No insert/update/delete policy: users never write profiles. The trigger below inserts,
-- the foreign key cascade deletes.

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, created_at)
  values (new.id, coalesce(new.created_at, now()));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
