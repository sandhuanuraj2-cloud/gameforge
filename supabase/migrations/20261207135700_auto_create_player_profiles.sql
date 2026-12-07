-- Migration: automatically create a player profile after Auth registration.
-- Also backfills existing Auth users that do not yet have profiles.
-- Create a default public profile for every new Supabase Auth user.
-- The username is deterministic, lowercase-safe, and within the 24-character limit.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    'player_' || pg_catalog.substr(pg_catalog.replace(new.id::text, '-', ''), 1, 16),
    'New Player'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Backfill existing Auth accounts that currently have no public profile.
insert into public.profiles (id, username, display_name)
select
  u.id,
  'player_' || pg_catalog.substr(pg_catalog.replace(u.id::text, '-', ''), 1, 16),
  'New Player'
from auth.users as u
left join public.profiles as p on p.id = u.id
where p.id is null
on conflict (id) do nothing;
