-- Leaderboards + ghost replays: each player keeps one best run per level and difficulty.
-- Everyone can read the boards; you can only write your own row.
create table if not exists public.runs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  level_id text not null check (char_length(level_id) <= 40),
  diff text not null check (diff in ('easy', 'medium', 'hard')),
  time_ms integer not null check (time_ms between 500 and 3600000),
  deaths integer not null default 0 check (deaths >= 0),
  path jsonb check (path is null or pg_column_size(path) < 120000),
  created_at timestamptz not null default now(),
  unique (user_id, level_id, diff)
);

create index if not exists runs_board_idx on public.runs (level_id, diff, time_ms);

alter table public.runs enable row level security;

drop policy if exists "runs readable by all" on public.runs;
create policy "runs readable by all" on public.runs
  for select using (true);

drop policy if exists "runs insert own" on public.runs;
create policy "runs insert own" on public.runs
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "runs update own" on public.runs;
create policy "runs update own" on public.runs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
