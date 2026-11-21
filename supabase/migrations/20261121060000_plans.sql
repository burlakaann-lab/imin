-- M6: Premium, підписки й номери засновників.

alter table public.profiles add column premium_until timestamptz;

-- Клієнт не може змінити жодне службове поле, зокрема нове premium_until.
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
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create table public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  status text not null check (status in ('active', 'cancelled', 'expired')),
  current_period_end timestamptz not null,
  provider text not null default 'mock',
  provider_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create policy "own subscription" on public.subscriptions
  for select to authenticated using (user_id = auth.uid());

grant select on public.subscriptions to authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;

-- Видає номер засновника й Premium. Блокування серіалізує одночасні виклики, тож 201-й не пройде.
create or replace function public.claim_founder(p_user uuid, p_limit int, p_months int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  existing int;
  used int;
  next_no int;
begin
  perform pg_advisory_xact_lock(7001);
  select founder_no into existing from public.profiles where id = p_user;
  if existing is not null then
    return existing;
  end if;
  select count(*) into used from public.profiles where founder_no is not null;
  if used >= p_limit then
    return null;
  end if;
  select coalesce(max(founder_no), 0) + 1 into next_no from public.profiles;
  update public.profiles
    set founder_no = next_no,
        plan = 'premium',
        premium_until = greatest(coalesce(premium_until, now()), now()) + make_interval(months => p_months)
    where id = p_user;
  return next_no;
end;
$$;

revoke execute on function public.claim_founder(uuid, int, int) from public, anon, authenticated;
grant execute on function public.claim_founder(uuid, int, int) to service_role;

notify pgrst, 'reload schema';
