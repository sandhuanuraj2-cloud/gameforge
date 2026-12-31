-- Public author attribution for published guides and public player profile pages.
-- Profile fields (username, display_name, avatar_url, bio) are intended for public display.
grant select on table public.profiles to anon;
drop policy if exists "Public can view player profiles" on public.profiles;
create policy "Public can view player profiles"
  on public.profiles for select to anon, authenticated
  using (true);
