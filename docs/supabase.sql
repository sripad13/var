-- Run once in the Supabase SQL editor for the VAR Room project.
-- The tables are private (RLS on, no policies). Only the functions below touch them.

-- One row per device per incident, so a vote can't be repeated by calling the
-- function directly. Counts are worked out from these rows.
create table if not exists public.vote_log (
  puzzle_id   text not null,
  incident_id text not null,
  device_id   text not null,
  option_id   text not null,
  primary key (puzzle_id, incident_id, device_id)
);

alter table public.vote_log enable row level security;

-- Replaces the old 3-argument version that counted every call.
drop function if exists public.cast_vote(text, text, text);

create or replace function public.incident_counts(p_puzzle text, p_incident text)
returns table (option_id text, votes integer)
language sql
security definer
set search_path = public
as $$
  select x.option_id, count(*)::integer from public.vote_log x
  where x.puzzle_id = p_puzzle and x.incident_id = p_incident
  group by x.option_id;
$$;

create or replace function public.cast_vote(p_puzzle text, p_incident text, p_option text, p_device text)
returns table (option_id text, votes integer)
language plpgsql
security definer
set search_path = public
as $$
begin
  -- a daily puzzle date, or a quiz set such as 'pl2627'
  if p_puzzle !~ '^(\d{4}-\d{2}-\d{2}|pl\d{4})$'
     or p_incident !~ '^[A-Za-z0-9_-]{1,64}$'
     or p_option !~ '^[A-Za-z0-9_-]{1,32}$'
     or length(p_device) < 16 or length(p_device) > 64 then
    raise exception 'bad input';
  end if;
  insert into public.vote_log (puzzle_id, incident_id, device_id, option_id)
  values (p_puzzle, p_incident, p_device, p_option)
  on conflict (puzzle_id, incident_id, device_id) do nothing;
  return query select * from public.incident_counts(p_puzzle, p_incident);
end $$;

grant execute on function public.cast_vote(text, text, text, text) to anon;
grant execute on function public.incident_counts(text, text) to anon;

-- ---------------------------------------------------------------- leaderboard
-- One row per device per puzzle. The best total is kept. Scores are self-reported:
-- the server checks the range and format, not the answers.

create table if not exists public.scores (
  puzzle_id  text        not null,
  device_id  text        not null,
  nickname   text        not null,
  total      integer     not null,
  updated_at timestamptz not null default now(),
  primary key (puzzle_id, device_id)
);

alter table public.scores enable row level security;

create or replace function public.submit_score(p_puzzle text, p_device text, p_nick text, p_total integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r integer;
begin
  if p_puzzle !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'bad puzzle'; end if;
  if length(p_device) < 16 or length(p_device) > 64 then raise exception 'bad device'; end if;
  if p_nick !~ '^[A-Za-z0-9 _]{3,16}$' then raise exception 'bad nickname'; end if;
  if p_total < 0 or p_total > 750 then raise exception 'bad score'; end if;

  insert into public.scores as s (puzzle_id, device_id, nickname, total)
  values (p_puzzle, p_device, trim(p_nick), p_total)
  on conflict (puzzle_id, device_id)
  do update set nickname = excluded.nickname,
                total = greatest(s.total, excluded.total),
                updated_at = now();

  select count(*) + 1 into r
  from public.scores
  where puzzle_id = p_puzzle
    and total > (select total from public.scores where puzzle_id = p_puzzle and device_id = p_device);
  return r;
end $$;

create or replace function public.leaderboard(p_puzzle text, p_limit integer default 10)
returns table (rank integer, nickname text, total integer)
language sql
security definer
set search_path = public
as $$
  select row_number() over (order by s.total desc, s.updated_at asc)::integer, s.nickname, s.total
  from public.scores s
  where s.puzzle_id = p_puzzle
  order by s.total desc, s.updated_at asc
  limit least(greatest(p_limit, 1), 50);
$$;

grant execute on function public.submit_score(text, text, text, integer) to anon;
grant execute on function public.leaderboard(text, integer) to anon;
