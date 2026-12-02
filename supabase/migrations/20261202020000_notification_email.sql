-- Листи на пошту про запити й повідомлення: людина може їх вимкнути.
alter table public.notification_prefs
  add column if not exists email_enabled boolean not null default true;

notify pgrst, 'reload schema';
