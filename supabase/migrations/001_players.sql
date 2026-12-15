-- Player saves: one row per account, readable/writable only by its owner.
create table if not exists public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  save jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.players enable row level security;

drop policy if exists "players read own" on public.players;
create policy "players read own" on public.players
  for select using (auth.uid() = id);

drop policy if exists "players insert own" on public.players;
create policy "players insert own" on public.players
  for insert with check (auth.uid() = id);

drop policy if exists "players update own" on public.players;
create policy "players update own" on public.players
  for update using (auth.uid() = id) with check (auth.uid() = id);
