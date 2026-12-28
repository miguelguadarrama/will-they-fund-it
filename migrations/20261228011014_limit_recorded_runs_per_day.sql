-- Runs are kept for good and anyone can start one, so a daily limit (UTC) stops a flood from filling
-- the database. It is far above normal use. Runs past it still work but aren't recorded.
-- Simultaneous runs can pass it by a few, which does no harm.
-- The function now says whether the run was recorded.
drop function public.record_check(integer, text, integer, integer, integer, jsonb);
create function public.record_check(
  p_duration_ms integer, p_model_id text, p_ai_calls integer,
  p_input_tokens integer, p_output_tokens integer, p_results jsonb
) returns boolean
  language sql volatile security invoker set search_path = ''
  as $$
    with new_model as (
      insert into public.ai_models (id) select p_model_id where p_model_id is not null
      on conflict (id) do nothing
    ), recorded as (
      insert into public.check_stats (duration_ms, model_id, ai_calls, input_tokens, output_tokens, cost_usd, results)
      select p_duration_ms, p_model_id, p_ai_calls, p_input_tokens, p_output_tokens,
        case when p_model_id is null then 0 else (
          select (p_input_tokens * input_usd_per_million + p_output_tokens * output_usd_per_million) / 1000000
          from public.ai_models where id = p_model_id
        ) end,
        p_results
      where (
        select count(*) from public.check_stats
        where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'
      ) < 10000
      returning 1
    )
    select exists (select 1 from recorded)
  $$;

revoke execute on function public.record_check(integer, text, integer, integer, integer, jsonb) from public, anon, authenticated;
grant execute on function public.record_check(integer, text, integer, integer, integer, jsonb) to service_role;

-- Only what the count needs. The server still can't read, change or delete what was recorded.
grant select (created_at) on public.check_stats to service_role;
