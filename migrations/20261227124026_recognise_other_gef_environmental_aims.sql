-- The directory's three theme tags don't cover all SGP focal areas. A proposal
-- can address biodiversity or international waters without a climate link.
-- GEF Small Grants Programme Guide, section IV, checked 27 December 2026:
-- https://www.thegef.org/sites/default/files/publications/SGP-Manual_Digital-%20FINAL.pdf#page=30
update public.funds
set rules = jsonb_set(rules, '{themes,otherPurposes}', 'true'),
    last_checked = greatest(last_checked, date '2026-12-27')
where id = 'gef-small-grants-programme'
  and rules #>> '{themes,text}' = 'Covers climate change, biodiversity, land degradation, forests, chemicals and shared (international) waters.';
