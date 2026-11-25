-- Рекламні мітки з посилання (utm_source, utm_campaign): звідки точно прийшла людина.
alter table public.profiles
  add column if not exists utm_source text check (char_length(utm_source) <= 50),
  add column if not exists utm_campaign text check (char_length(utm_campaign) <= 50);

notify pgrst, 'reload schema';
