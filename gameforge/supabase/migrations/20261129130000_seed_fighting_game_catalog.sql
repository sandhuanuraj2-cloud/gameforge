-- Add a small, source-checked Fighting catalogue across PC and console.
-- Platform names are stored specifically; the games API normalizes them to broad filters.

insert into public.game_catalog (slug, name, platforms)
values
  ('tekken-8', 'TEKKEN 8', array['Windows', 'PlayStation 5', 'Xbox Series X|S']::text[]),
  ('street-fighter-6', 'Street Fighter 6', array['Windows', 'PlayStation 4', 'PlayStation 5', 'Xbox Series X|S', 'Nintendo Switch 2']::text[]),
  ('mortal-kombat-1', 'Mortal Kombat 1', array['Windows', 'PlayStation 5', 'Xbox Series X|S', 'Nintendo Switch']::text[])
on conflict (slug) do update
set
  name = excluded.name,
  platforms = excluded.platforms;

insert into public.game_genres (game_id, genre_id, is_primary)
select
  g.id,
  gc.id,
  true
from public.game_catalog g
join public.genre_catalog gc on gc.slug = 'fighting'
where g.slug in ('tekken-8', 'street-fighter-6', 'mortal-kombat-1')
on conflict (game_id, genre_id) do update
set is_primary = excluded.is_primary;
