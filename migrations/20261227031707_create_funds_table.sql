-- The funds the checker knows about. This table is the only source for the fund list, the
-- count on the home page and the rules each idea is checked against.
create table public.funds (
  id           text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- Off by default: a new fund stays hidden until a person has checked its rules.
  listed       boolean not null default false,
  name         text not null check (char_length(name) between 2 and 120),
  url          text not null check (url ~ '^https://'),
  last_checked date not null,
  review_note  text,
  -- Always read and shown as a whole, never searched, so one document instead of six more tables.
  -- lib/fund-pack.ts checks its contents before anything is published.
  rules        jsonb not null check (
                 jsonb_typeof(rules) = 'object'
                 and rules ?& array['themes', 'region', 'applicants', 'call', 'criteria'])
);

alter table public.funds enable row level security;

-- Listed funds are public information. Nobody can change them through the Data API.
grant select on public.funds to anon;

create policy "anyone_can_read_listed" on public.funds
  for select to anon using (listed);

-- The first funds are reference data every environment needs, so they ship with the schema.
insert into public.funds (id, listed, name, url, last_checked, review_note, rules) values
('adaptation-fund', true, 'Adaptation Fund',
 'https://www.adaptation-fund.org/apply-funding/', '2026-12-27',
 null,
 $json${
  "themes": {
    "main": [
      "climate"
    ],
    "also": [
      "water",
      "food"
    ],
    "text": "Pays for work that helps vulnerable communities in developing countries adapt to climate change. Water and farming projects count when adaptation is the aim.",
    "needs": "Adapting to climate change would have to be a real aim of the project, not a label added to it.",
    "source": "https://www.adaptation-fund.org/about/"
  },
  "region": {
    "scope": "developing",
    "text": "Developing countries.",
    "source": "https://www.adaptation-fund.org/about/"
  },
  "applicants": {
    "source": "https://www.adaptation-fund.org/apply-funding/project-funding/",
    "default": {
      "route": "partner",
      "text": "Proposals must come through an accredited national, regional or multilateral implementing entity.",
      "needs": "An accredited implementing entity would have to take on the project and submit it."
    }
  },
  "call": {
    "status": "rolling",
    "text": "Proposals accepted all year",
    "source": "https://www.adaptation-fund.org/apply-funding/project-funding/"
  },
  "criteria": [
    {
      "text": "The country’s Designated Authority endorses the proposal",
      "source": "https://www.adaptation-fund.org/apply-funding/project-funding/"
    },
    {
      "text": "It is in line with national strategies or climate commitments",
      "source": "https://www.adaptation-fund.org/apply-funding/project-funding/"
    },
    {
      "text": "The people affected have been consulted",
      "source": "https://www.adaptation-fund.org/apply-funding/project-funding/"
    },
    {
      "text": "Environmental and social risks and gender have been considered",
      "source": "https://www.adaptation-fund.org/apply-funding/project-funding/"
    }
  ]
}$json$),

('african-water-facility', true, 'African Water Facility',
 'https://www.africanwaterfacility.org/en/news/awf-launches-2026-call-proposals-strengthen-africas-water-and-sanitation-investment-pipeline', '2026-12-27',
 'We couldn’t open this fund’s own page, so these details come from search summaries of it. Check the source before relying on them.',
 $json${
  "themes": {
    "main": [
      "water"
    ],
    "also": [],
    "text": "Supports water and sanitation in Africa.",
    "needs": "The project would have to be about water or sanitation.",
    "source": "https://www.afdb.org/en/topics-and-sectors/initiatives-partnerships/african-water-facility"
  },
  "region": {
    "scope": "africa",
    "text": "African countries only.",
    "source": "https://www.afdb.org/en/topics-and-sectors/initiatives-partnerships/african-water-facility"
  },
  "applicants": {
    "source": "https://www.africanwaterfacility.org/en/news/awf-launches-2026-call-proposals-strengthen-africas-water-and-sanitation-investment-pipeline",
    "default": {
      "route": "no",
      "text": "The 2026 call was for governments, public institutions, utilities and basin organisations. Other kinds of organisation weren’t named as eligible.",
      "needs": "A public body, utility or basin organisation would have to lead the project."
    },
    "public": {
      "route": "direct",
      "text": "Public institutions, utilities and basin organisations could apply to the 2026 call."
    },
    "unknown": {
      "route": "unclear",
      "text": "The 2026 call was for governments, public institutions, utilities and basin organisations."
    }
  },
  "call": {
    "status": "closed",
    "text": "2026 call closed in September",
    "source": "https://www.africanwaterfacility.org/en/news/awf-launches-2026-call-proposals-strengthen-africas-water-and-sanitation-investment-pipeline"
  },
  "size": {
    "text": "Up to €1 million per project in the 2026 call",
    "source": "https://www.africanwaterfacility.org/en/news/awf-launches-2026-call-proposals-strengthen-africas-water-and-sanitation-investment-pipeline"
  },
  "criteria": [
    {
      "text": "It matches the call’s priorities, such as project preparation, climate-resilient water systems, governance or inclusive services",
      "source": "https://www.africanwaterfacility.org/en/news/awf-launches-2026-call-proposals-strengthen-africas-water-and-sanitation-investment-pipeline"
    }
  ]
}$json$),

('gafsp', true, 'Global Agriculture and Food Security Program (GAFSP)',
 'https://www.gafspfund.org/call-proposals', '2026-12-27',
 null,
 $json${
  "themes": {
    "main": [
      "food"
    ],
    "also": [],
    "text": "Supports projects that strengthen agriculture and food systems.",
    "needs": "The project would have to be about farming or food systems.",
    "source": "https://www.gafspfund.org/call-proposals"
  },
  "region": {
    "scope": "varies",
    "text": "Each call sets its own list of eligible countries.",
    "source": "https://www.gafspfund.org/9th-call-proposals"
  },
  "applicants": {
    "source": "https://www.gafspfund.org/9th-call-proposals",
    "default": {
      "route": "no",
      "text": "The latest call was open to national governments only."
    },
    "ngo": {
      "route": "partner",
      "text": "NGOs can’t apply directly. A government or supervising entity can bring them in as partners.",
      "needs": "A national government would have to include your work in its own proposal."
    },
    "producer": {
      "route": "unclear",
      "text": "The latest call was for governments. An earlier call for producer organisations closed in November 2025, and we found no new one.",
      "needs": "A new call for producer organisations would have to open.",
      "source": "https://www.gafspfund.org/call-proposals"
    },
    "public": {
      "route": "direct",
      "text": "National governments of eligible countries can apply, with a supervising entity such as the World Bank or IFAD."
    },
    "unknown": {
      "route": "unclear",
      "text": "The latest call was open to national governments only. NGOs could join as partners."
    }
  },
  "call": {
    "status": "closed",
    "text": "Latest call closed 15 September 2026",
    "source": "https://www.gafspfund.org/call-proposals"
  },
  "criteria": [
    {
      "text": "Other funding is already part of the plan. Proposals without co-financing are ineligible",
      "source": "https://www.gafspfund.org/9th-call-proposals"
    },
    {
      "text": "An eligible supervising entity supports the proposal",
      "source": "https://www.gafspfund.org/9th-call-proposals"
    }
  ]
}$json$),

('gef-small-grants-programme', true, 'GEF Small Grants Programme',
 'https://sgp.undp.org/about-us-157/how-to-apply.html', '2026-12-27',
 null,
 $json${
  "themes": {
    "main": [
      "climate"
    ],
    "also": [
      "water"
    ],
    "text": "Covers climate change, biodiversity, land degradation, forests, chemicals and shared (international) waters.",
    "needs": "The project would have to address one of the programme’s environmental areas.",
    "source": "https://sgp.undp.org/"
  },
  "region": {
    "scope": "varies",
    "text": "Only countries that take part in the programme. Look for yours on its list.",
    "source": "https://sgp.undp.org/"
  },
  "applicants": {
    "source": "https://sgp.undp.org/about-us-157/grant-eligibility.html",
    "default": {
      "route": "no",
      "text": "Grants go to NGOs, community-based organisations and grassroots organisations.",
      "needs": "An NGO or community organisation would have to lead the project."
    },
    "ngo": {
      "route": "direct",
      "text": "NGOs and community-based organisations apply directly to the national programme."
    },
    "producer": {
      "route": "unclear",
      "text": "Grants go to NGOs, community-based organisations and grassroots organisations. Ask the national coordinator whether your group counts."
    },
    "unknown": {
      "route": "unclear",
      "text": "Grants go to NGOs, community-based organisations and grassroots organisations."
    }
  },
  "call": {
    "status": "varies",
    "text": "Calls open country by country",
    "source": "https://sgp.undp.org/about-us-157/how-to-apply.html"
  },
  "size": {
    "text": "Up to $75,000, usually $25,000 to $50,000",
    "source": "https://sgp.undp.org/about-us-157/how-to-apply.html"
  },
  "criteria": [
    {
      "text": "It fits your country’s programme strategy",
      "source": "https://sgp.undp.org/about-us-157/grant-eligibility.html"
    },
    {
      "text": "It answers a call from the national programme",
      "source": "https://sgp.undp.org/about-us-157/how-to-apply.html"
    }
  ]
}$json$),

('green-climate-fund', true, 'Green Climate Fund',
 'https://www.greenclimate.fund/access-funding', '2026-12-27',
 null,
 $json${
  "themes": {
    "main": [
      "climate"
    ],
    "also": [
      "water",
      "food"
    ],
    "text": "Pays for climate projects. Food and water security are among the areas it covers.",
    "needs": "Responding to climate change would have to be a real aim of the project, not a label added to it.",
    "source": "https://www.greenclimate.fund/access-funding"
  },
  "region": {
    "scope": "developing",
    "text": "Developing countries.",
    "source": "https://www.greenclimate.fund/countries"
  },
  "applicants": {
    "source": "https://www.greenclimate.fund/access-funding",
    "default": {
      "route": "partner",
      "text": "Funding goes through Accredited Entities. A separate route (PSAA) lets a non-accredited institution propose one specific project, after a capacity assessment.",
      "needs": "An Accredited Entity would have to take on the project, or your organisation would have to pass the PSAA assessment."
    }
  },
  "call": {
    "status": "rolling",
    "text": "Concept notes reviewed all year",
    "source": "https://www.greenclimate.fund/access-funding/project-approval-process"
  },
  "size": {
    "text": "Its simplified process covers contributions of up to $25 million",
    "source": "https://www.greenclimate.fund/access-funding/simplified-approval-process"
  },
  "criteria": [
    {
      "text": "The country’s national designated authority is involved",
      "source": "https://www.greenclimate.fund/access-funding/project-approval-process/investment-framework"
    },
    {
      "text": "Impact potential, and potential for a lasting “paradigm shift”",
      "source": "https://www.greenclimate.fund/access-funding/project-approval-process/investment-framework"
    },
    {
      "text": "Sustainable development potential, and the needs of the recipient",
      "source": "https://www.greenclimate.fund/access-funding/project-approval-process/investment-framework"
    },
    {
      "text": "Efficiency and effectiveness",
      "source": "https://www.greenclimate.fund/access-funding/project-approval-process/investment-framework"
    }
  ]
}$json$),

('world-food-programme', true, 'World Food Programme',
 'https://www.wfp.org/partnering-with-wfp-for-ngos', '2026-12-27',
 'We couldn’t open this fund’s own page, so these details come from search summaries of it. Check the source before relying on them.',
 $json${
  "themes": {
    "main": [
      "food"
    ],
    "also": [],
    "text": "Works with NGOs on food assistance.",
    "needs": "The project would have to be about food or hunger.",
    "source": "https://www.wfp.org/partnering-with-wfp-for-ngos"
  },
  "region": {
    "scope": "varies",
    "text": "Calls are for places where WFP works. Check for one in your country.",
    "source": "https://www.wfp.org/partnering-with-wfp-for-ngos"
  },
  "applicants": {
    "source": "https://www.wfp.org/partnering-with-wfp-for-ngos",
    "default": {
      "route": "unclear",
      "text": "This route is for NGOs that deliver WFP’s work. We found nothing about other kinds of organisation."
    },
    "ngo": {
      "route": "delivery",
      "text": "NGOs register on the UN Partner Portal and answer calls to deliver WFP’s work. It isn’t a grant for your own project."
    }
  },
  "call": {
    "status": "varies",
    "text": "Calls appear on the UN Partner Portal",
    "source": "https://www.wfp.org/partnering-with-wfp-for-ngos"
  },
  "criteria": [
    {
      "text": "Your organisation has a verified UN Partner Portal profile",
      "source": "https://www.wfp.org/partnering-with-wfp-for-ngos"
    },
    {
      "text": "You can work under a Field Level Agreement, WFP’s contract with NGOs",
      "source": "https://www.wfp.org/partnering-with-wfp-for-ngos"
    }
  ]
}$json$);
