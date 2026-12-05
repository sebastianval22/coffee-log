-- Notes are private to their owner.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b@example.com');
set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000000","role":"authenticated"}', true);
insert into public.notes (kind, body) values ('bug', 'El teclado tapa el formulario');
select is((select count(*)::int from public.notes), 1, 'the owner sees their note');
select throws_ok($$ insert into public.notes (body) values ('   ') $$, '23514', null, 'empty notes are rejected');
select throws_ok($$ insert into public.notes (kind, body) values ('otro', 'x') $$, '23514', null, 'only idea or bug');

select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000000","role":"authenticated"}', true);
select is((select count(*)::int from public.notes), 0, 'another user does not');

select * from finish();
rollback;
