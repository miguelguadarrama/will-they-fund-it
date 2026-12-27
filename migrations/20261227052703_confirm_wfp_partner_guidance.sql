-- Checked https://www.wfp.org/partnering-with-wfp-for-ngos directly on 27 December 2026.
-- Preserve any newer editorial note.
update public.funds
set review_note = null
where id = 'world-food-programme'
  and last_checked = '2026-12-27'
  and review_note = 'We couldn’t open this fund’s own page, so these details come from search summaries of it. Check the source before relying on them.';
