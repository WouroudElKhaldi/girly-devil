-- Fair leaderboards. The browser sends the time, so the database checks it against the recorded path before it counts:
-- the path can't be faster than the girl can move, can't jump across the map, and can't be longer than the claimed time.
-- It stops typed-in times. Someone who rebuilds a whole believable run by hand could still pass.
--
-- A path is a flat list of 5 numbers per sample (x, y, facing, in the air, speed), at most 15 samples a second (packPath in
-- src/game.js). The 3D levels, and runs that started at a checkpoint, have none.
create or replace function public.check_run() returns trigger language plpgsql set search_path = '' as $$
declare
  mode text := split_part(new.level_id, ':', 1);
  samples int; far double precision; jumps int; wide double precision; tall double precision;
begin
  new.created_at := now();
  if new.level_id !~ '^(story|wayup|descent|daily|secret|maze|procession|bellfry):[0-9]{1,6}$' then
    raise exception 'unknown level' using errcode = 'check_violation';
  end if;

  if new.path is null then
    -- nothing to check, so it can't be one of the very fast ones
    if new.time_ms < 8000 then raise exception 'too fast without a recording' using errcode = 'check_violation'; end if;
    if mode in ('story', 'wayup', 'descent', 'daily', 'secret') and new.deaths = 0 and new.time_ms < 120000 then
      raise exception 'a clean run needs its recording' using errcode = 'check_violation';
    end if;
    return new;
  end if;

  if jsonb_typeof(new.path) <> 'array' or jsonb_array_length(new.path) % 5 <> 0 or jsonb_array_length(new.path) < 50
     or jsonb_path_exists(new.path, '$[*] ? (@.type() != "number")') then
    raise exception 'broken recording' using errcode = 'check_violation';
  end if;

  with n as (select value::text::double precision as v, ordinality - 1 as i from jsonb_array_elements(new.path) with ordinality),
       p as (select i / 5 as s, max(v) filter (where i % 5 = 0) as x, max(v) filter (where i % 5 = 1) as y from n group by i / 5),
       d as (select x, y, abs(x - lag(x) over (order by s)) as dx, abs(y - lag(y) over (order by s)) as dy from p)
  select count(*), coalesce(sum(dx), 0), count(*) filter (where dx > 120 or dy > 260), max(x) - min(x), max(y) - min(y)
    into samples, far, jumps, wide, tall from d;

  if jumps > 0 then raise exception 'the recording jumps' using errcode = 'check_violation'; end if;
  if greatest(wide, tall) < 200 then raise exception 'the recording goes nowhere' using errcode = 'check_violation'; end if;
  -- half a second of slack; she runs 230 a second, and moving floors add a little
  if new.time_ms + 500 < samples * 1000.0 / 15 or new.time_ms + 500 < far * 1000 / 330 then
    raise exception 'faster than the recording' using errcode = 'check_violation';
  end if;
  return new;
end $$;

drop trigger if exists check_run on public.runs;
create trigger check_run before insert or update on public.runs for each row execute function public.check_run();
