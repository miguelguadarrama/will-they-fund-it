-- Funds that ask to be added to the checker. A person reviews each one before it is listed.
create table public.fund_submissions (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  status        text not null default 'new'
                check (status in ('new', 'reviewing', 'listed', 'declined')),

  name          text not null check (char_length(name) between 2 and 120),
  description   text not null check (char_length(description) between 20 and 300),
  themes        text[] not null
                check (cardinality(themes) between 1 and 4
                       and themes <@ array['climate', 'food', 'water', 'other']),
  other_theme   text check (char_length(other_theme) <= 80),
  website_url   text not null check (website_url ~ '^https?://' and char_length(website_url) <= 500),

  guidance_url  text not null check (guidance_url ~ '^https?://' and char_length(guidance_url) <= 500),
  regions       text not null check (char_length(regions) between 2 and 200),
  applicants    text[] not null
                check (cardinality(applicants) between 1 and 5
                       and applicants <@ array['ngo', 'producer', 'public', 'business', 'partner']),
  call_status   text not null check (call_status in ('open', 'rolling', 'closed', 'varies')),
  closes_on     date,
  grant_size    text check (char_length(grant_size) <= 120),

  contact_name  text not null check (char_length(contact_name) between 2 and 120),
  contact_email text not null check (contact_email ~ '^[^@\s]+@[^@\s]+$' and char_length(contact_email) <= 254)
);

alter table public.fund_submissions enable row level security;

-- Public visitors can add a submission and nothing else. With no select grant, contact details
-- can't be read through the Data API, and leaving out id, created_at and status means they can't be set.
grant insert (
  name, description, themes, other_theme, website_url,
  guidance_url, regions, applicants, call_status, closes_on, grant_size,
  contact_name, contact_email
) on public.fund_submissions to anon;

create policy "anyone_can_submit" on public.fund_submissions
  for insert to anon with check (status = 'new');
