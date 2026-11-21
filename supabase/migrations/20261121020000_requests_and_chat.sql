-- M3: запити 1-на-1 і чат.

create type public.request_status as enum ('pending', 'accepted', 'declined', 'cancelled');

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  message text not null check (char_length(message) between 1 and 300),
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (from_id <> to_id)
);

-- Між двома людьми не може бути двох відкритих запитів одночасно (у будь-який бік).
create unique index requests_one_open_pair
  on public.requests (least(from_id, to_id), greatest(from_id, to_id))
  where status in ('pending', 'accepted');

create index requests_to_idx on public.requests (to_id, status);
create index requests_from_idx on public.requests (from_id, status);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index messages_request_idx on public.messages (request_id, created_at);

alter table public.requests enable row level security;
alter table public.messages enable row level security;

create policy "participants read requests" on public.requests
  for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());

create policy "send own request" on public.requests
  for insert to authenticated with check (from_id = auth.uid() and status = 'pending');

create policy "participants update requests" on public.requests
  for update to authenticated
  using (from_id = auth.uid() or to_id = auth.uid())
  with check (from_id = auth.uid() or to_id = auth.uid());

-- Ліміт активних вихідних запитів залежить від плану. Прострочені (старші за 24 год) не рахуються.
create or replace function public.enforce_request_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_plan public.plan;
  allowed int;
  active int;
begin
  select plan into user_plan from public.profiles where id = new.from_id;
  allowed := case user_plan when 'premium' then 5 else 1 end;
  select count(*) into active from public.requests
    where from_id = new.from_id and status = 'pending' and created_at > now() - interval '24 hours';
  if active >= allowed then
    raise exception 'request limit reached' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger requests_enforce_limit
  before insert on public.requests
  for each row execute function public.enforce_request_limit();

-- Після створення змінюється лише статус: отримувач приймає або відхиляє, автор скасовує.
create or replace function public.guard_request_update()
returns trigger
language plpgsql
as $$
begin
  if new.from_id <> old.from_id or new.to_id <> old.to_id or new.message <> old.message
     or new.created_at <> old.created_at then
    raise exception 'request fields are immutable' using errcode = '42501';
  end if;
  if old.status <> 'pending' then
    raise exception 'request already closed' using errcode = '42501';
  end if;
  if new.status in ('accepted', 'declined') and auth.uid() <> old.to_id then
    raise exception 'only the recipient can answer' using errcode = '42501';
  end if;
  if new.status = 'accepted' and old.created_at <= now() - interval '24 hours' then
    raise exception 'request expired' using errcode = '23514';
  end if;
  if new.status = 'cancelled' and auth.uid() <> old.from_id then
    raise exception 'only the sender can cancel' using errcode = '42501';
  end if;
  new.responded_at := now();
  return new;
end;
$$;

create trigger requests_guard_update
  before update on public.requests
  for each row execute function public.guard_request_update();

-- Писати й читати повідомлення можуть лише учасники прийнятого запиту.
create policy "participants read messages" on public.messages
  for select to authenticated using (
    exists (select 1 from public.requests r
            where r.id = request_id and r.status = 'accepted'
              and (r.from_id = auth.uid() or r.to_id = auth.uid()))
  );

create policy "participants send messages" on public.messages
  for insert to authenticated with check (
    sender_id = auth.uid() and exists (
      select 1 from public.requests r
      where r.id = request_id and r.status = 'accepted'
        and (r.from_id = auth.uid() or r.to_id = auth.uid()))
  );

alter publication supabase_realtime add table public.messages;
