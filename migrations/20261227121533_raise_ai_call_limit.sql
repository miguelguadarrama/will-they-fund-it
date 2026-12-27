-- Each check now makes one AI call to read the idea and one for each fund: seven with six funds.
-- This keeps room for about 200 full checks a day. The privileges on the function don't change.
create or replace function public.claim_ai_call() returns boolean
  language sql volatile security invoker set search_path = ''
  as $$
    with claimed as (
      insert into public.ai_calls as today (day, calls)
      values ((now() at time zone 'utc')::date, 1)
      on conflict (day) do update set calls = today.calls + 1 where today.calls < 1400
      returning 1
    )
    select exists (select 1 from claimed)
  $$;
