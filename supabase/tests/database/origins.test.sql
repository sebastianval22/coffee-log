-- Bags' origin countries.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values ('aaaaaaaa-0000-0000-0000-000000000000', 'a@example.com');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);

select is((select name from public.countries where code = 'BR'), 'Brasil', 'countries have Spanish names');
select ok((select coffee from public.countries where code = 'ET'), 'coffee-producing countries are marked');

insert into public.bags (id, name, photo_path, origin_countries) values
  ('a0000000-0000-0000-0000-0000000000b1', 'Caribe Clásico', 'p', '{CO,BR,BR}');
select is((select origin_countries from public.bags), '{BR,CO}'::text[], 'a blend keeps each country once, sorted');
select is((select origin_countries from public.bag_summary), '{BR,CO}'::text[], 'bag_summary has the countries');

select throws_ok($$ update public.bags set origin_countries = '{BR,XX}' $$, '23503', null, 'only real countries');
select is((select count(*)::int from public.search_bags('brasil')), 1, 'bags are searchable by country name');
select is((select count(*)::int from public.search_bags('etiopia')), 0, 'and not by countries they are not from');

select * from finish();
rollback;
