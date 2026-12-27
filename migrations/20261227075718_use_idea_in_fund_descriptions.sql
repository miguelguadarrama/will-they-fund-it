-- Update only the original wording. Keep any later edits, eligibility rules and links.
do $$
declare
  edit record;
begin
  for edit in select * from (values
    ('adaptation-fund', '{themes,text}',
     'Pays for work that helps vulnerable communities in developing countries adapt to climate change. Water and farming projects count when adaptation is the aim.',
     'Pays for work that helps vulnerable communities in developing countries adapt to climate change. Water and farming ideas count when adaptation is the aim.'),
    ('adaptation-fund', '{themes,needs}',
     'Adapting to climate change would have to be a real aim of the project, not a label added to it.',
     'Adapting to climate change would have to be a genuine aim of your idea.'),
    ('adaptation-fund', '{applicants,default,needs}',
     'An accredited implementing entity would have to take on the project and submit it.',
     'An accredited implementing entity would have to submit the idea and take responsibility for it.'),
    ('african-water-facility', '{size,text}',
     'Up to €1 million per project in the 2026 call',
     'Up to €1 million per approved idea in the 2026 call'),
    ('african-water-facility', '{themes,needs}',
     'The project would have to be about water or sanitation.',
     'Your idea would have to be about water or sanitation.'),
    ('african-water-facility', '{criteria,0,text}',
     'It matches the call’s priorities, such as project preparation, climate-resilient water systems, governance or inclusive services',
     'It matches the call’s priorities, such as planning how to put ideas into practice, climate-resilient water systems, governance or inclusive services'),
    ('african-water-facility', '{applicants,default,needs}',
     'A public body, utility or basin organisation would have to lead the project.',
     'A public body, utility or basin organisation would have to lead the work.'),
    ('gafsp', '{themes,text}',
     'Supports projects that strengthen agriculture and food systems.',
     'Supports ideas that strengthen agriculture and food systems.'),
    ('gafsp', '{themes,needs}',
     'The project would have to be about farming or food systems.',
     'Your idea would have to be about farming or food systems.'),
    ('gef-small-grants-programme', '{themes,needs}',
     'The project would have to address one of the programme’s environmental areas.',
     'Your idea would have to address one of the programme’s environmental areas.'),
    ('gef-small-grants-programme', '{applicants,default,needs}',
     'An NGO or community organisation would have to lead the project.',
     'An NGO or community organisation would have to lead the work.'),
    ('green-climate-fund', '{themes,text}',
     'Pays for climate projects. Food and water security are among the areas it covers.',
     'Supports ideas that address climate change. Food and water security are among the areas it covers.'),
    ('green-climate-fund', '{themes,needs}',
     'Responding to climate change would have to be a real aim of the project, not a label added to it.',
     'Responding to climate change would have to be a genuine aim of your idea.'),
    ('green-climate-fund', '{applicants,default,text}',
     'Funding goes through Accredited Entities. A separate route (PSAA) lets a non-accredited institution propose one specific project, after a capacity assessment.',
     'Funding goes through Accredited Entities. A separate route (PSAA) lets a non-accredited institution propose one specific idea, after a capacity assessment.'),
    ('green-climate-fund', '{applicants,default,needs}',
     'An Accredited Entity would have to take on the project, or your organisation would have to pass the PSAA assessment.',
     'An Accredited Entity would have to take responsibility for the work, or your organisation would have to pass the PSAA assessment.'),
    ('world-food-programme', '{themes,needs}',
     'The project would have to be about food or hunger.',
     'Your idea would have to be about food or hunger.'),
    ('world-food-programme', '{applicants,ngo,text}',
     'NGOs register on the UN Partner Portal and answer calls to deliver WFP’s work. It isn’t a grant for your own project.',
     'NGOs register on the UN Partner Portal and answer calls to deliver WFP’s work. It isn’t a grant for your own idea.')
  ) as copy(fund_id, field, original, revised)
  loop
    update public.funds
    set rules = jsonb_set(rules, edit.field::text[], to_jsonb(edit.revised), false)
    where id = edit.fund_id and rules #>> edit.field::text[] = edit.original;
  end loop;
end $$;
