-- M8: блокування, скарги, журнал дій адміністраторів і призупинення акаунтів.

alter table public.profiles add column suspended_at timestamptz;

-- Клієнт не може зняти з себе призупинення чи змінити службові поля.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and auth.role() = 'authenticated' then
    new.plan := old.plan;
    new.founder_no := old.founder_no;
    new.is_admin := old.is_admin;
    new.is_demo := old.is_demo;
    new.premium_until := old.premium_until;
    new.suspended_at := old.suspended_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('user', 'event', 'community', 'message')),
  target_id text not null,
  context text,
  reason text not null check (reason in ('spam', 'harassment', 'fake', 'unsafe', 'inappropriate', 'other')),
  comment text not null default '' check (char_length(comment) <= 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);
create index reports_status_idx on public.reports (status, created_at desc);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  note text,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.audit_log enable row level security;

-- Людина бачить свої блокування (хто кого), але не чужі.
create policy "own blocks read" on public.blocks
  for select to authenticated using (blocker_id = auth.uid() or blocked_id = auth.uid());
-- Скарги: автор бачить свої. Подає, вирішує й читає чужі лише сервер.
create policy "own reports read" on public.reports
  for select to authenticated using (reporter_id = auth.uid());
-- Журнал дій недоступний клієнтам зовсім (без політик).

grant select on public.blocks, public.reports to authenticated;
grant all on public.blocks, public.reports, public.audit_log to service_role;

notify pgrst, 'reload schema';
