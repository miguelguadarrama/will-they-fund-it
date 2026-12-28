-- Ideas are kept for a limited time, for the browser that sent them.
alter table public.idea_checks
  -- SHA-256 of a random code kept in that browser. The code itself is never stored here.
  add column browser text not null check (browser ~ '^[0-9a-f]{64}$'),
  -- The date promised to the visitor. The app hides the row from then on, and a daily job outside
  -- this repo deletes it. A later change to the retention period doesn't change earlier promises.
  add column expires_at timestamptz not null check (expires_at > created_at);

create index idea_checks_browser on public.idea_checks (browser, created_at desc);
create index idea_checks_expires_at on public.idea_checks (expires_at);

-- Visitors can remove their own ideas, through the server.
grant delete on public.idea_checks to service_role;

-- The same daily limit as before, now with the browser and the number of days to keep the idea.
drop function public.save_idea_check(text, text, jsonb, jsonb);
create function public.save_idea_check(
  p_browser text, p_days integer, p_lang text, p_idea text, p_summary jsonb, p_results jsonb
) returns boolean
  language sql volatile security invoker set search_path = ''
  as $$
    with saved as (
      insert into public.idea_checks (browser, expires_at, lang, idea, summary, results)
      select p_browser, now() + make_interval(days => p_days), p_lang, p_idea, p_summary, p_results
      where (
        select count(*) from public.idea_checks
        where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'
      ) < 500
      returning 1
    )
    select exists (select 1 from saved)
  $$;

revoke execute on function public.save_idea_check(text, integer, text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.save_idea_check(text, integer, text, text, jsonb, jsonb) to service_role;

-- The AI models used by the checker and their current prices, in US dollars per million tokens.
-- To add a model or change a price, add a migration. Past costs don't change: each run keeps its own.
create table public.ai_models (
  -- The model or inference profile ID in Bedrock, as in BEDROCK_MODEL_ID but without any ARN prefix.
  id                      text primary key,
  name                    text,
  input_usd_per_million   numeric(10, 4) check (input_usd_per_million >= 0),
  output_usd_per_million  numeric(10, 4) check (output_usd_per_million >= 0),
  priced_on               date,
  price_source            text,
  -- A model can be recorded before its price is known, but a price needs both parts and a date.
  check (num_nulls(input_usd_per_million, output_usd_per_million, priced_on, price_source) in (0, 4))
);

-- On-demand standard tier, called from Sydney (ap-southeast-2) through the global profile.
insert into public.ai_models values (
  'global.amazon.nova-2-lite-v1:0', 'Amazon Nova 2 Lite (global)', 0.32, 2.63, '2026-12-28',
  'https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonBedrock/current/ap-southeast-2/index.json'
);

-- One row for each use of the checker, kept for good. It must never hold anything from the idea,
-- or anything that leads back to it or to the browser.
create table public.check_stats (
  id             bigint generated always as identity primary key,
  created_at     timestamptz not null default now(),
  duration_ms    integer not null check (duration_ms >= 0),
  -- Null when the AI model was off.
  model_id       text references public.ai_models (id),
  -- Calls that reported their tokens: one to read the idea and one for each fund. A call that
  -- failed or timed out isn't counted, so a lower number means the tokens and cost are incomplete.
  ai_calls       integer not null check (ai_calls >= 0),
  input_tokens   integer not null check (input_tokens >= 0),
  output_tokens  integer not null check (output_tokens >= 0),
  -- An estimate at the model's price at the time of the run. Null if that price wasn't known.
  cost_usd       numeric(12, 6) check (cost_usd >= 0),
  -- One item for each fund: fund, outcome and basis (ai or basic).
  results        jsonb not null check (jsonb_typeof(results) = 'array')
);

create index check_stats_created_at on public.check_stats (created_at);

-- Private. The server can add rows, never change or delete them.
alter table public.ai_models enable row level security;
alter table public.check_stats enable row level security;
revoke all on public.ai_models, public.check_stats from public, anon, authenticated, service_role;
grant select, insert on public.ai_models to service_role;
grant insert on public.check_stats to service_role;

-- Records a run and works out its cost. A model that isn't listed yet is added without a price, so
-- switching models never loses a run.
create function public.record_check(
  p_duration_ms integer, p_model_id text, p_ai_calls integer,
  p_input_tokens integer, p_output_tokens integer, p_results jsonb
) returns void
  language sql volatile security invoker set search_path = ''
  as $$
    with new_model as (
      insert into public.ai_models (id) select p_model_id where p_model_id is not null
      on conflict (id) do nothing
    )
    insert into public.check_stats (duration_ms, model_id, ai_calls, input_tokens, output_tokens, cost_usd, results)
    select p_duration_ms, p_model_id, p_ai_calls, p_input_tokens, p_output_tokens,
      case when p_model_id is null then 0 else (
        select (p_input_tokens * input_usd_per_million + p_output_tokens * output_usd_per_million) / 1000000
        from public.ai_models where id = p_model_id
      ) end,
      p_results
  $$;

revoke execute on function public.record_check(integer, text, integer, integer, integer, jsonb) from public, anon, authenticated;
grant execute on function public.record_check(integer, text, integer, integer, integer, jsonb) to service_role;
