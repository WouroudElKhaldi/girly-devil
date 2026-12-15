// The leaderboard rules in supabase/migrations, on a throwaway PostgreSQL with Supabase's roles imitated.
// Usage: TEST_DATABASE_URL=postgresql://…/something_test npm run test:leaderboard   (its tables are dropped and made again)
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import pg from 'pg';

const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith('_test')) throw new Error('Set TEST_DATABASE_URL to a PostgreSQL database whose name ends in "_test".');
const db = new pg.Client(url);
const [real] = JSON.parse(readFileSync(new URL('./fixtures/runs.json', import.meta.url))); // recorded from the game itself
const ME = '00000000-0000-0000-0000-000000000001', OTHER = '00000000-0000-0000-0000-000000000002';

before(async () => {
  await db.connect();
  await db.query(`drop table if exists public.runs, public.players; drop schema if exists auth cascade; create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
    grant usage on schema auth, public to authenticated;
    insert into auth.users values ('${ME}'), ('${OTHER}');`);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dir).sort()) await db.query(readFileSync(new URL(f, dir), 'utf8'));
  await db.query('grant select, insert, update on public.runs to authenticated');
});
after(() => db.end());

/** Saves a run as a signed-in player; returns null, or why it was refused. */
async function save(run, { as = ME, forUser = as } = {}) {
  await db.query('begin');
  try {
    await db.query(`set local role authenticated; set local request.uid = '${as}'`);
    await db.query(`insert into public.runs (user_id, name, level_id, diff, time_ms, deaths, path) values ($1, $2, $3, $4, $5, $6, $7)
      on conflict (user_id, level_id, diff) do update set time_ms = excluded.time_ms, deaths = excluded.deaths, path = excluded.path`,
      [forUser, 'Tester', run.level_id, run.diff, run.time_ms, run.deaths, run.path && JSON.stringify(run.path)]);
    return null;
  } catch (e) { return e.message; } finally { await db.query('rollback'); }
}
const change = (n, fn) => ({ ...real, path: real.path.map((v, i) => (i % 5 === n ? fn(v, Math.floor(i / 5)) : v)) });

test('a run recorded in the game is accepted', async () => assert.equal(await save(real), null));
test('a typed-in time is refused', async () => {
  assert.match(await save({ ...real, time_ms: 500 }), /faster than the recording/);
  assert.match(await save({ ...real, time_ms: 500, path: null }), /without a recording/);
  assert.match(await save({ ...real, time_ms: 9000, path: null }), /clean run needs its recording/);
});
test('a recording that jumps, stands still, is too short or broken is refused', async () => {
  assert.match(await save(change(0, (x, s) => (s > 20 ? x + 900 : x))), /jumps/);
  assert.match(await save(change(0, () => 50)), /goes nowhere|jumps/);
  assert.match(await save({ ...real, path: real.path.slice(0, 20) }), /broken/);
  assert.match(await save({ ...real, path: [...real.path.slice(0, -1), 'x'] }), /broken/);
  assert.match(await save({ ...real, path: { a: 1 } }), /broken/);
});
test('long runs from a checkpoint and the 3D levels still count without a recording', async () => {
  assert.equal(await save({ ...real, path: null, deaths: 3, time_ms: 40000 }), null);
  assert.equal(await save({ ...real, level_id: 'maze:2', path: null, deaths: 0, time_ms: 30000 }), null);
});
test('a made-up level is refused', async () => assert.match(await save({ ...real, level_id: 'story:1; drop' }), /unknown level/));
test("nobody can write another player's row", async () => assert.match(await save(real, { as: ME, forUser: OTHER }), /row-level security/));
