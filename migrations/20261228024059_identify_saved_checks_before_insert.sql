-- The server assigns one ID per check so tabs can forget exactly the removed result.
-- Replaying the same save cannot duplicate it. Older builds can still omit the ID.
drop function public.save_idea_check(text, integer, text, text, boolean, jsonb, jsonb);
create function public.save_idea_check(
  p_browser text, p_days integer, p_lang text, p_idea text, p_shortened boolean, p_summary jsonb, p_results jsonb,
  p_id uuid default gen_random_uuid()
) returns boolean
  language sql volatile security invoker set search_path = ''
  as $$
    with saved as (
      insert into public.idea_checks (id, browser, expires_at, lang, idea, shortened, summary, results)
      select p_id, p_browser, now() + make_interval(days => p_days), p_lang, p_idea, p_shortened, p_summary, p_results
      where (
        select count(*) from public.idea_checks
        where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'
      ) < 500
      on conflict (id) do nothing
      returning 1
    )
    select exists (select 1 from saved)
  $$;

revoke execute on function public.save_idea_check(text, integer, text, text, boolean, jsonb, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.save_idea_check(text, integer, text, text, boolean, jsonb, jsonb, uuid) to service_role;
