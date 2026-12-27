-- Counts AI calls per day, so a public app with no accounts can't run up a bill.
-- It holds a date and a number: nothing about the visitor or their idea.
create table public.ai_calls (
  day    date primary key,
  calls  integer not null
);

-- No grants and no policies: only the function below can reach the table.
alter table public.ai_calls enable row level security;

-- Takes one of today's calls (UTC) and says whether there was one left. A single statement, so
-- two visitors at the same moment can't both take the last one.
-- To change the limit, replace this function in a new migration.
create function public.claim_ai_call() returns boolean
  language sql volatile security definer set search_path = ''
  as $$
    with claimed as (
      insert into public.ai_calls as today (day, calls)
      values ((now() at time zone 'utc')::date, 1)
      on conflict (day) do update set calls = today.calls + 1 where today.calls < 200
      returning 1
    )
    select exists (select 1 from claimed)
  $$;

-- The server calls this with the publishable key, as anon. The most a misuse can do is use up
-- the day's calls, and the app then falls back to its own reader.
revoke execute on function public.claim_ai_call() from public;
grant execute on function public.claim_ai_call() to anon;
