-- Public author attribution and public player profile display fields.
-- Grant only the columns needed by the public profile and guide-author pages.
revoke select on table public.profiles from anon;
grant select (id, username, display_name, avatar_url, bio)
  on table public.profiles to anon;

drop policy if exists "Public can view player profiles" on public.profiles;
create policy "Public can view player profiles"
  on public.profiles for select to anon
  using (true);
