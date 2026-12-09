-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- One table holds everything. Each row belongs to one user, and the rules below
-- make sure a signed-in user can only ever see or change their own rows.

create table if not exists public.docs (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  path       text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, path)
);

alter table public.docs enable row level security;

create policy "read own"   on public.docs for select using (auth.uid() = user_id);
create policy "insert own" on public.docs for insert with check (auth.uid() = user_id);
create policy "update own" on public.docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own" on public.docs for delete using (auth.uid() = user_id);

-- Let signed-in users use the table (the rules above still limit them to their own rows).
grant select, insert, update, delete on public.docs to authenticated;
