-- What each fund says its rules mean, in enough detail to compare with an idea. Only the AI model
-- reads this: the short wording people see doesn't change. Every entry paraphrases the page or
-- document in its own source link, read on 27 December 2026.
do $$
declare
  gcf  constant text := 'https://www.greenclimate.fund/access-funding/project-approval-process/investment-framework';
  gcf2 constant text := 'https://www.greenclimate.fund/sites/default/files/document/investment-framework-criteria-assessment.pdf';
  af   constant text := 'https://www.adaptation-fund.org/apply-funding/project-funding/';
  af2  constant text := 'https://www.adaptation-fund.org/wp-content/uploads/2021/01/Instructions-for-Preparing-a-Request-for-ProjectProgramme-Funding_Oct-2017.pdf';
  sgp  constant text := 'https://sgp.undp.org/about-us-157/how-to-apply.html';
  gaf  constant text := 'https://www.gafspfund.org/9th-call-proposals';
  gaf2 constant text := 'https://www.gafspfund.org/sites/default/files/inline-files/9th%20CO-CfP%20Guidelines_ENGLISH.pdf';
  edit record;
begin
  for edit in select * from (values
    -- Green Climate Fund
    ('green-climate-fund', '{themes}', 'Supports ideas that address climate change. Food and water security are among the areas it covers.', gcf2,
     'Adaptation work should make people, livelihoods or infrastructure less vulnerable to climate risks, including slow-onset ones, or better able to cope with them. Mitigation work should cut or avoid greenhouse gas emissions.'),
    ('green-climate-fund', '{criteria,0}', 'The country’s national designated authority is involved', gcf,
     'Part of country ownership. The idea should match the country’s climate plans and be developed in consultation with the people and groups concerned. Engagement with the national designated authority is required.'),
    ('green-climate-fund', '{criteria,1}', 'Impact potential, and potential for a lasting “paradigm shift”', gcf,
     'Impact: the losses of lives, livelihoods or assets to climate change that the work would reduce, and how many people would benefit. Paradigm shift: how results would last, grow or be copied beyond a one-off project.'),
    ('green-climate-fund', '{criteria,2}', 'Sustainable development potential, and the needs of the recipient', gcf,
     'Sustainable development: wider economic, social, environmental or gender benefits, such as health, education, jobs, sanitation or water supply. Needs: how vulnerable the people are, including groups such as Indigenous peoples, women or children, and why other finance isn’t available.'),
    ('green-climate-fund', '{criteria,3}', 'Efficiency and effectiveness', gcf,
     'Whether the work is good value for its cost and builds on methods that are known to work.'),
    -- Adaptation Fund
    ('adaptation-fund', '{themes}', 'Pays for work that helps vulnerable communities in developing countries adapt to climate change. Water and farming ideas count when adaptation is the aim.', af2,
     'It funds concrete activities that address the harm and risks from climate change, including climate variability, with visible results on the ground. The proposal has to stand apart from ordinary development work by showing that its measures suit the climate threats it identifies.'),
    ('adaptation-fund', '{criteria,1}', 'It is in line with national strategies or climate commitments', af,
     'It should follow priorities in national strategies and plans, or in the country’s Nationally Determined Contribution.'),
    ('adaptation-fund', '{criteria,2}', 'The people affected have been consulted', af,
     'The people with a stake in the planned work should have been consulted about it.'),
    ('adaptation-fund', '{criteria,3}', 'Environmental and social risks and gender have been considered', af2,
     'It should say who benefits and how benefits reach the most vulnerable people fairly, including women, minority groups and Indigenous communities, and how harm would be avoided.'),
    -- GEF Small Grants Programme
    ('gef-small-grants-programme', '{themes}', 'Covers climate change, biodiversity, land degradation, forests, chemicals and shared (international) waters.', sgp,
     'The work must have an impact in at least one of these areas. Climate change includes community-based adaptation as well as cutting emissions.'),
    ('gef-small-grants-programme', '{criteria,0}', 'It fits your country’s programme strategy', sgp,
     'Each country has a published Country Programme Strategy. A proposal must show how it responds to that strategy’s targets and objectives.'),
    ('gef-small-grants-programme', '{criteria,1}', 'It answers a call from the national programme', sgp,
     'A national NGO or community organisation sends a short concept paper to the National Coordinator in answer to a call.'),
    -- GAFSP
    ('gafsp', '{themes}', 'Supports ideas that strengthen agriculture and food systems.', gaf2,
     'Eligible work includes higher farm productivity (crops, livestock, fisheries and forestry), better links to markets, lower risk and vulnerability, better rural livelihoods and stronger institutions. Climate resilience, women’s empowerment and nutrition are cross-cutting aims.'),
    ('gafsp', '{criteria,0}', 'Other funding is already part of the plan. Proposals without co-financing are ineligible', gaf,
     'Cash and in-kind contributions both count, whether secured or expected.'),
    ('gafsp', '{criteria,1}', 'An eligible supervising entity supports the proposal', gaf,
     'The supervising entity is a development bank or IFAD.')
  ) as guidance(fund_id, field, original, source, detail)
  loop
    -- Stop if a rule has changed since, so that an explanation never ends up under another rule.
    update public.funds
    set rules = jsonb_set(rules, edit.field::text[] || array['guidance'],
                          jsonb_build_object('text', edit.detail, 'source', edit.source))
    where id = edit.fund_id and rules #>> (edit.field::text[] || array['text']) = edit.original;
    if not found then
      raise exception 'The wording of % % has changed. Check its guidance.', edit.fund_id, edit.field;
    end if;
  end loop;
end $$;
