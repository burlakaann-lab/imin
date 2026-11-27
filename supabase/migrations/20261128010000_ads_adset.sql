-- Трекер реклами: адсет (utm_term) і оголошення (utm_content) поруч із кампанією.
alter table public.profiles
  add column if not exists utm_adset text check (char_length(utm_adset) <= 50),
  add column if not exists utm_ad text check (char_length(utm_ad) <= 50);

alter table public.quiz_events
  add column if not exists utm_adset text check (char_length(utm_adset) <= 50),
  add column if not exists utm_ad text check (char_length(utm_ad) <= 50);

-- Витрати тепер можна вносити й на адсет чи оголошення: ключ «кампанія / адсет / оголошення».
alter table public.ad_spend drop constraint if exists ad_spend_campaign_check;
alter table public.ad_spend add constraint ad_spend_campaign_check check (char_length(campaign) <= 160);

notify pgrst, 'reload schema';
