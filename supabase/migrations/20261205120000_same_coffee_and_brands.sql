-- Bags of the same coffee, and a summary of brands (roasters).
--
-- A "coffee" is a group of bags: every bag has a coffee_id, which is the id of the first bag
-- of that coffee. Opening another bag of a coffee you already had reuses its coffee_id, so two
-- different coffees from the same brand stay apart. No separate table: a coffee is only a key.

alter table public.bags add column coffee_id uuid;
update public.bags set coffee_id = id;
alter table public.bags alter column coffee_id set not null;
create index bags_user_coffee_idx on public.bags (user_id, coffee_id, opened_at);

-- A new bag (or one taken out of its group, coffee_id = null) starts its own coffee.
create function public.bags_set_coffee()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.coffee_id := coalesce(new.coffee_id, new.id);
  return new;
end;
$$;

create trigger bags_set_coffee before insert or update of coffee_id on public.bags
  for each row execute function public.bags_set_coffee();

-- When the first bag of a coffee (the one whose id is the key) joins another coffee, the rest
-- of its bags go with it: they were all the same coffee.
create function public.bags_move_coffee()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.bags set coffee_id = new.coffee_id
  where user_id = new.user_id and coffee_id = old.id and id <> new.id;
  return null;
end;
$$;

create trigger bags_move_coffee after update of coffee_id on public.bags
  for each row
  when (old.coffee_id = old.id and new.coffee_id is distinct from old.coffee_id)
  execute function public.bags_move_coffee();

-- bag_summary gains the coffee group: which bag of the coffee this is (1, 2, …) and how many
-- bags the coffee has. search_bags returns this view's row type, so it's recreated with it.
drop function public.search_bags(text);
drop view public.bag_summary;

create view public.bag_summary
with (security_invoker = true)
as
select
  b.id, b.user_id, b.name, b.photo_path, b.roaster_id, r.name as roaster_name,
  b.origin_country, b.origin_region, b.farm, b.varieties, b.process, b.roast_level, b.altitude_m,
  b.label_notes, b.opened_at, b.finished_at, b.finish_prompt_snoozed_until,
  b.rating, b.flavor_tags, b.notes, b.would_buy_again, b.created_at, b.updated_at,
  coalesce(c.cup_count, 0) as cup_count,
  coalesce(c.tasting_count, 0) as tasting_count,
  c.last_cup_at,
  b.coffee_id,
  g.coffee_bag_number,
  g.coffee_bag_count
from public.bags b
left join public.roasters r on r.id = b.roaster_id
left join lateral (
  select count(*)::int as cup_count,
         (count(*) filter (where cu.is_tasting))::int as tasting_count,
         max(cu.drunk_at) as last_cup_at
  from public.cups cu
  where cu.bag_id = b.id
) c on true
cross join lateral (
  select (count(*) filter (where (s.opened_at, s.id) <= (b.opened_at, b.id)))::int as coffee_bag_number,
         count(*)::int as coffee_bag_count
  from public.bags s
  where s.user_id = b.user_id and s.coffee_id = b.coffee_id
) g;

create function public.search_bags(q text)
returns setof public.bag_summary
language sql
stable
security invoker
set search_path = ''
as $$
  select s.*
  from public.bag_summary s
  join public.bags b on b.id = s.id
  where coalesce(btrim(q), '') = ''
     or b.search @@ websearch_to_tsquery('public.es_unaccent', q)
     or public.normalize_name(q) operator(extensions.<%) b.search_text;
$$;

-- Brands: each roaster with what you've had from it.
create view public.roaster_summary
with (security_invoker = true)
as
select
  r.id, r.user_id, r.name, r.country, r.city, r.website, r.created_at,
  coalesce(b.bag_count, 0) as bag_count,
  coalesce(b.coffee_count, 0) as coffee_count,
  b.avg_rating,
  b.last_opened_at,
  coalesce(v.visit_count, 0) as visit_count
from public.roasters r
left join lateral (
  select count(*)::int as bag_count,
         count(distinct bg.coffee_id)::int as coffee_count,
         round(avg(bg.rating), 1) as avg_rating,
         max(bg.opened_at) as last_opened_at
  from public.bags bg
  where bg.roaster_id = r.id
) b on true
left join lateral (
  select count(*)::int as visit_count
  from public.cafe_visits cv
  where cv.roaster_id = r.id
) v on true;

revoke all on public.bag_summary, public.roaster_summary from anon, authenticated;
grant select on public.bag_summary, public.roaster_summary to authenticated;
revoke execute on function public.search_bags(text) from public, anon;
grant execute on function public.search_bags(text) to authenticated;
