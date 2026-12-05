-- Visit locations.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email) values ('aaaaaaaa-0000-0000-0000-000000000000', 'a@example.com');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);

insert into public.cafes (id, name, city) values ('a0000000-0000-0000-0000-0000000000ca', 'La Ciudad', 'Santiago');

select lives_ok($$ insert into public.cafe_visits (cafe_id, drink, photo_path, latitude, longitude, location_accuracy_m)
  values ('a0000000-0000-0000-0000-0000000000ca', 'v60', 'p', -33.4372, -70.6506, 12) $$, 'a visit can have a location');
select lives_ok($$ insert into public.cafe_visits (cafe_id, drink, photo_path)
  values ('a0000000-0000-0000-0000-0000000000ca', 'v60', 'p') $$, 'the location is optional');
select throws_ok($$ insert into public.cafe_visits (cafe_id, drink, photo_path, latitude)
  values ('a0000000-0000-0000-0000-0000000000ca', 'v60', 'p', -33.4) $$, '23514', null, 'latitude needs a longitude');
select throws_ok($$ insert into public.cafe_visits (cafe_id, drink, photo_path, latitude, longitude)
  values ('a0000000-0000-0000-0000-0000000000ca', 'v60', 'p', 95, 0) $$, '23514', null, 'coordinates stay on Earth');
select is((select count(*)::int from public.search_cafe_visits('ciudad') where latitude is not null), 1,
  'search returns the location');

select * from finish();
rollback;
