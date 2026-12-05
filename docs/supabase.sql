-- Run once in the Supabase SQL editor for the VAR Room project.
-- The table is private (RLS on, no policies). Only these two functions touch it.

create table if not exists public.votes (
  puzzle_id   text    not null,
  incident_id text    not null,
  option_id   text    not null,
  n           integer not null default 0,
  primary key (puzzle_id, incident_id, option_id)
);

alter table public.votes enable row level security;

create or replace function public.cast_vote(p_puzzle text, p_incident text, p_option text)
returns table (option_id text, votes integer)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_puzzle !~ '^\d{4}-\d{2}-\d{2}$' or length(p_incident) > 64 or length(p_option) > 64 then
    raise exception 'bad input';
  end if;
  insert into public.votes as v (puzzle_id, incident_id, option_id, n)
  values (p_puzzle, p_incident, p_option, 1)
  on conflict (puzzle_id, incident_id, option_id)
  do update set n = v.n + 1;
  return query
    select x.option_id, x.n from public.votes x
    where x.puzzle_id = p_puzzle and x.incident_id = p_incident;
end $$;

create or replace function public.incident_counts(p_puzzle text, p_incident text)
returns table (option_id text, votes integer)
language sql
security definer
set search_path = public
as $$
  select x.option_id, x.n from public.votes x
  where x.puzzle_id = p_puzzle and x.incident_id = p_incident;
$$;

grant execute on function public.cast_vote(text, text, text) to anon;
grant execute on function public.incident_counts(text, text) to anon;
