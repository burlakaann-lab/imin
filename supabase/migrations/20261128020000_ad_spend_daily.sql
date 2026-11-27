-- Трекер реклами: витрати по днях (ключ «кампанія», «кампанія / адсет» або «кампанія / адсет / оголошення»).
create table if not exists public.ad_spend_daily (
  day date not null,
  campaign text not null check (char_length(campaign) <= 160),
  spend_grosze integer not null check (spend_grosze >= 0),
  updated_at timestamptz not null default now(),
  primary key (day, campaign)
);

-- Читає й пише лише сервер (service role). Клієнтських політик немає.
alter table public.ad_spend_daily enable row level security;

notify pgrst, 'reload schema';
