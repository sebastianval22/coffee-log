-- Where each café visit happened, for the map of cafés.
-- Optional: visits before this (or without permission to the location) have none.

alter table public.cafe_visits
  add column latitude double precision,
  add column longitude double precision,
  add column location_accuracy_m real,
  add constraint cafe_visits_location_check check (
    (latitude is null) = (longitude is null)
    and latitude between -90 and 90
    and longitude between -180 and 180
    and (location_accuracy_m is null or location_accuracy_m >= 0)
  );

-- The summary view (and the search that returns it) gains the location.
drop function public.search_cafe_visits(text);
drop view public.cafe_visit_summary;

create view public.cafe_visit_summary
with (security_invoker = true)
as
select
  v.id, v.user_id, v.cafe_id, ca.name as cafe_name, ca.city as cafe_city, v.drink, v.photo_path,
  v.visited_at, v.rating, v.flavor_tags, v.notes, v.coffee_name, v.roaster_id, r.name as roaster_name,
  v.origin_country, v.process, v.created_at, v.updated_at,
  v.latitude, v.longitude, v.location_accuracy_m
from public.cafe_visits v
join public.cafes ca on ca.id = v.cafe_id
left join public.roasters r on r.id = v.roaster_id;

create function public.search_cafe_visits(q text)
returns setof public.cafe_visit_summary
language sql
stable
security invoker
set search_path = ''
as $$
  select s.*
  from public.cafe_visit_summary s
  join public.cafe_visits v on v.id = s.id
  where coalesce(btrim(q), '') = ''
     or v.search @@ websearch_to_tsquery('public.es_unaccent', q)
     or public.normalize_name(q) operator(extensions.<%) v.search_text;
$$;

revoke all on public.cafe_visit_summary from anon, authenticated;
grant select on public.cafe_visit_summary to authenticated;
revoke execute on function public.search_cafe_visits(text) from public, anon;
grant execute on function public.search_cafe_visits(text) to authenticated;
