-- Період підписки Premium: місяць, квартал або рік. Старі підписки лишаються місячними.
alter table public.subscriptions
  add column if not exists period text not null default 'month'
  check (period in ('month', 'quarter', 'year'));
