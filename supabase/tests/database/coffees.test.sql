-- Bags of the same coffee and the brand summary.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b@example.com');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);

insert into public.roasters (id, name) values ('a0000000-0000-0000-0000-00000000000a', 'Café Altura');
insert into public.bags (id, name, photo_path, roaster_id, opened_at, rating) values
  ('a0000000-0000-0000-0000-0000000000b1', 'Konga', 'p', 'a0000000-0000-0000-0000-00000000000a', '2026-10-01 08:00+00', 4),
  ('a0000000-0000-0000-0000-0000000000b3', 'Huila', 'p', 'a0000000-0000-0000-0000-00000000000a', '2026-10-05 08:00+00', null);
insert into public.bags (id, name, photo_path, roaster_id, opened_at, rating, coffee_id) values
  ('a0000000-0000-0000-0000-0000000000b2', 'Konga (otra)', 'p', 'a0000000-0000-0000-0000-00000000000a',
   '2026-11-01 08:00+00', 5, 'a0000000-0000-0000-0000-0000000000b1');

select is((select coffee_id from public.bags where id = 'a0000000-0000-0000-0000-0000000000b3'),
  'a0000000-0000-0000-0000-0000000000b3'::uuid, 'a new bag starts its own coffee');
select is((select coffee_bag_count from public.bag_summary where id = 'a0000000-0000-0000-0000-0000000000b2'), 2,
  'bags of the same coffee are counted together');
select is((select coffee_bag_number from public.bag_summary where id = 'a0000000-0000-0000-0000-0000000000b2'), 2,
  'the second bag of a coffee is number 2');
select is((select coffee_bag_count from public.bag_summary where id = 'a0000000-0000-0000-0000-0000000000b3'), 1,
  'a different coffee of the same brand stays apart');
select is((select coffee_bag_count from public.search_bags('konga') limit 1), 2,
  'search_bags returns the coffee columns');

select is((select (bag_count, coffee_count, avg_rating)::text from public.roaster_summary), '(3,2,4.5)',
  'roaster_summary counts bags, distinct coffees and the average rating');

update public.bags set coffee_id = null where id = 'a0000000-0000-0000-0000-0000000000b2';
select is((select coffee_id from public.bags where id = 'a0000000-0000-0000-0000-0000000000b2'),
  'a0000000-0000-0000-0000-0000000000b2'::uuid, 'clearing coffee_id takes a bag out of its group');

-- b2 is out; joining b1 (the first bag of its coffee) to b3 takes the rest of b1's bags along.
update public.bags set coffee_id = 'a0000000-0000-0000-0000-0000000000b1' where id = 'a0000000-0000-0000-0000-0000000000b2';
update public.bags set coffee_id = 'a0000000-0000-0000-0000-0000000000b3' where id = 'a0000000-0000-0000-0000-0000000000b1';
select is((select count(*)::int from public.bags where coffee_id = 'a0000000-0000-0000-0000-0000000000b3'), 3,
  'when the first bag of a coffee joins another, its other bags follow');

-- Another user can't see or join these groups.
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000000","role":"authenticated"}', true);
insert into public.bags (id, name, photo_path, coffee_id) values
  ('b0000000-0000-0000-0000-0000000000b1', 'Intruso', 'p', 'a0000000-0000-0000-0000-0000000000b1');
select is((select coffee_bag_count from public.bag_summary), 1, 'groups only count your own bags');
select is((select count(*)::int from public.roaster_summary), 0, 'brands are private');

select * from finish();
rollback;
