-- Трекер реклами: кроки квізу (анонімно, за випадковим id сесії) і ручні витрати на кампанії.
create table if not exists public.quiz_events (
  session_id uuid not null,
  step text not null check (char_length(step) <= 40),
  utm_source text check (char_length(utm_source) <= 50),
  utm_campaign text check (char_length(utm_campaign) <= 50),
  created_at timestamptz not null default now(),
  primary key (session_id, step)
);
create index if not exists quiz_events_campaign_idx on public.quiz_events (utm_campaign);

create table if not exists public.ad_spend (
  campaign text primary key check (char_length(campaign) <= 50),
  spend_grosze integer not null check (spend_grosze >= 0),
  updated_at timestamptz not null default now()
);

-- Читає й пише лише сервер (service role). Клієнтських політик немає.
alter table public.quiz_events enable row level security;
alter table public.ad_spend enable row level security;

notify pgrst, 'reload schema';
