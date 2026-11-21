-- M7: сповіщення (inbox + push), налаштування й push-підписки.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  params jsonb not null default '{}',
  url text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  deliver_after timestamptz not null default now(),
  push_sent_at timestamptz,
  dedupe_key text
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_due_idx on public.notifications (deliver_after) where push_sent_at is null;
create unique index notifications_dedupe_idx on public.notifications (user_id, dedupe_key) where dedupe_key is not null;

create table public.notification_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  types jsonb not null default '{}',
  push_enabled boolean not null default true,
  quiet_enabled boolean not null default true,
  quiet_start time not null default '22:00',
  quiet_end time not null default '08:00',
  updated_at timestamptz not null default now()
);

create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;
alter table public.notification_prefs enable row level security;
alter table public.push_subscriptions enable row level security;

-- Читає й позначає прочитаними лише власник. Створює і видаляє сервер.
create policy "own notifications read" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "own notifications update" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own prefs" on public.notification_prefs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own push subscriptions" on public.push_subscriptions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, update on public.notifications to authenticated;
grant select, insert, update, delete on public.notification_prefs to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.notifications, public.notification_prefs, public.push_subscriptions to service_role;

notify pgrst, 'reload schema';
