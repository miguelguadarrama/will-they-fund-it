-- The publishable key only needs to read listed funds. All writes go through
-- validated server actions signed by the Amplify environment role.
revoke insert on public.fund_submissions from anon;
drop policy anyone_can_submit on public.fund_submissions;

-- The caller now has its own access to the counter. No owner privileges needed.
alter function public.claim_ai_call() security invoker;
revoke execute on function public.claim_ai_call() from public, anon, authenticated;
grant execute on function public.claim_ai_call() to service_role;
