-- Each check: the text of the idea that was assessed, and its result for every fund.
-- Never the uploaded file, its name or anything about the visitor.
create table public.idea_checks (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  lang        text not null check (lang in ('en', 'es', 'fr', 'ru', 'zh', 'ar')),
  idea        text not null check (char_length(idea) between 1 and 6000),
  -- What was read from the idea: themes, countries, kind of organisation and who benefits.
  summary     jsonb not null check (jsonb_typeof(summary) = 'object'),
  -- One item for each fund: fund, revision of its rules, outcome, basis (ai or basic) and assessment.
  results     jsonb not null check (jsonb_typeof(results) = 'array')
);

create index idea_checks_created_at on public.idea_checks (created_at);

-- No policies: ideas are private, and only the server can reach the table.
alter table public.idea_checks enable row level security;
revoke all on public.idea_checks from public, anon, authenticated;
grant select, insert on public.idea_checks to service_role;

-- Saves a check and says whether it was saved. Anyone can send ideas, so a daily limit (UTC) stops
-- a flood from filling the database. It is well above the roughly 200 full AI checks allowed a day.
-- Simultaneous checks can pass it by a few, which does no harm.
create function public.save_idea_check(p_lang text, p_idea text, p_summary jsonb, p_results jsonb)
  returns boolean
  language sql volatile security invoker set search_path = ''
  as $$
    with saved as (
      insert into public.idea_checks (lang, idea, summary, results)
      select p_lang, p_idea, p_summary, p_results
      where (
        select count(*) from public.idea_checks
        where created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'
      ) < 500
      returning 1
    )
    select exists (select 1 from saved)
  $$;

revoke execute on function public.save_idea_check(text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.save_idea_check(text, text, jsonb, jsonb) to service_role;
