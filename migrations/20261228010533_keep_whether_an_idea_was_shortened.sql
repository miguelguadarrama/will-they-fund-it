-- Only the start of a long document is checked. Remember that, so a reopened result can say so.
alter table public.idea_checks add column shortened boolean not null default false;

-- As before, with p_shortened. The limit counts the ideas from today that are still saved, because
-- it protects storage: removing one makes room for another.
drop function public.save_idea_check(text, integer, text, text, jsonb, jsonb);
create function public.save_idea_check(
  p_browser text, p_days integer, p_lang text, p_idea text, p_shortened boolean, p_summary jsonb, p_results jsonb
) returns boolean
  language sql volatile security invoker set search_path = ''
  as $$
    with saved as (
      insert into public.idea_checks (browser, expires_at, lang, idea, shortened, summary, results)
      select p_browser, now() + make_interval(days => p_days), p_lang, p_idea, p_shortened, p_summary, p_results
      where (
        select count(*) from public.idea_checks
        where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'
      ) < 500
      returning 1
    )
    select exists (select 1 from saved)
  $$;

revoke execute on function public.save_idea_check(text, integer, text, text, boolean, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.save_idea_check(text, integer, text, text, boolean, jsonb, jsonb) to service_role;
