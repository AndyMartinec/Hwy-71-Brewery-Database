-- Highway 71 Ops — link taproom beer names to Brewfather recipes (Dec 7, 2026).
-- Run once in the Supabase SQL Editor. Idempotent — safe to re-run.
--
-- Kegs are named the way the taproom sells them ("La Brisa"); Brewfather
-- names the recipe ("HWY 71 Mexican Lager"). Without a link the app can't
-- cost those kegs, value them, or compute COGS. One row per beer name;
-- several beer names may point at the same recipe. Set them on the
-- Finished Beer page. Racking a tank then files kegs under the beer name.

create table if not exists beer_recipe_links (
  beer_name text primary key,
  recipe_id uuid not null references recipes(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index if not exists idx_beer_links_recipe on beer_recipe_links(recipe_id);

alter table beer_recipe_links enable row level security;
drop policy if exists "temp open access" on beer_recipe_links;
create policy "temp open access" on beer_recipe_links
  for all to anon, authenticated using (true) with check (true);
