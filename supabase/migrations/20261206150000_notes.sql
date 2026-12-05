-- "Mis notas": ideas and bugs jotted down in the app, to build or fix later.

create table public.notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  kind       text not null default 'idea' check (kind in ('idea', 'bug')),
  body       text not null check (btrim(body) <> '' and length(body) <= 4000),
  done_at    timestamptz,
  created_at timestamptz not null default now()
);

create index notes_user_created on public.notes (user_id, created_at desc);

alter table public.notes enable row level security;
create policy "Owners manage their notes" on public.notes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.notes from anon, authenticated;
grant select, insert, update, delete on public.notes to authenticated;
