-- M4: події, записи, застава, квитки, ledger.
-- Записи, застави й ledger змінює лише сервер (service role), бо там рухаються гроші.
-- Користувачі лише читають те, що їм дозволено.

create type public.attendee_status as enum ('joined', 'cancelled', 'attended', 'no_show');
create type public.deposit_state as enum ('none', 'card_saved', 'held', 'released', 'captured', 'failed');
create type public.ledger_kind as enum ('ticket_sale', 'ticket_refund', 'deposit_captured');

create table public.events (
  id uuid primary key default gen_random_uuid(),
  city_id uuid references public.cities (id),
  host_id uuid not null references public.profiles (id) on delete cascade,
  community_id uuid, -- зв'язок із спільнотами з'явиться в M5
  title text not null check (char_length(title) between 3 and 80),
  activity text not null,
  description text not null default '' check (char_length(description) <= 1000),
  district text not null,
  starts_at timestamptz not null,
  duration_min integer not null check (duration_min between 15 and 720),
  capacity integer not null check (capacity between 2 and 100),
  language text not null,
  level text,
  price_grosze integer not null default 0 check (price_grosze = 0 or price_grosze between 500 and 100000),
  is_online boolean not null default false,
  status text not null default 'published' check (status in ('published', 'cancelled')),
  created_at timestamptz not null default now()
);

create index events_starts_idx on public.events (starts_at) where status = 'published';

-- Адреса й код check-in лежать окремо, щоб не віддавати їх разом зі списком подій.
create table public.event_venues (
  event_id uuid primary key references public.events (id) on delete cascade,
  name text not null,
  address text not null
);

create table public.event_secrets (
  event_id uuid primary key references public.events (id) on delete cascade,
  checkin_code text not null
);

create table public.event_attendees (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.attendee_status not null default 'joined',
  deposit_state public.deposit_state not null default 'none',
  deposit_ref text,
  ticket_ref text,
  joined_at timestamptz not null default now(),
  decided_at timestamptz
);

-- Одна жива участь людини в події. Після скасування можна записатися знову.
create unique index event_attendees_one_live
  on public.event_attendees (event_id, user_id) where status <> 'cancelled';

create index event_attendees_user_idx on public.event_attendees (user_id);

create table public.payment_methods (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  provider text not null,
  brand text not null,
  last4 text not null,
  provider_ref text,
  created_at timestamptz not null default now()
);

create table public.ledger (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  attendee_id uuid not null references public.event_attendees (id) on delete cascade,
  kind public.ledger_kind not null,
  gross_grosze integer not null,
  commission_grosze integer not null,
  host_net_grosze integer not null,
  created_at timestamptz not null default now()
);

create index ledger_event_idx on public.ledger (event_id);

alter table public.events enable row level security;
alter table public.event_venues enable row level security;
alter table public.event_secrets enable row level security;
alter table public.event_attendees enable row level security;
alter table public.payment_methods enable row level security;
alter table public.ledger enable row level security;

create policy "published events are readable" on public.events
  for select to authenticated using (status = 'published' or host_id = auth.uid());
create policy "hosts create own events" on public.events
  for insert to authenticated with check (host_id = auth.uid());

-- Адресу бачить організатор і ті, хто записаний.
create policy "venue for host and attendees" on public.event_venues
  for select to authenticated using (
    exists (select 1 from public.events e where e.id = event_id and e.host_id = auth.uid())
    or exists (select 1 from public.event_attendees a
               where a.event_id = event_venues.event_id and a.user_id = auth.uid() and a.status <> 'cancelled')
  );
create policy "hosts add venue" on public.event_venues
  for insert to authenticated with check (
    exists (select 1 from public.events e where e.id = event_id and e.host_id = auth.uid())
  );

create policy "code for host only" on public.event_secrets
  for select to authenticated using (
    exists (select 1 from public.events e where e.id = event_id and e.host_id = auth.uid())
  );
create policy "hosts add code" on public.event_secrets
  for insert to authenticated with check (
    exists (select 1 from public.events e where e.id = event_id and e.host_id = auth.uid())
  );

-- Свої записи бачить людина, а всі записи події бачить організатор.
create policy "own attendance or host" on public.event_attendees
  for select to authenticated using (
    user_id = auth.uid()
    or exists (select 1 from public.events e where e.id = event_id and e.host_id = auth.uid())
  );

create policy "own payment method" on public.payment_methods
  for select to authenticated using (user_id = auth.uid());

-- Організатор бачить лише рухи по своїх подіях.
create policy "host reads own ledger" on public.ledger
  for select to authenticated using (
    exists (select 1 from public.events e where e.id = event_id and e.host_id = auth.uid())
  );

-- Місць не може стати більше за capacity навіть при одночасних записах.
create or replace function public.enforce_event_capacity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cap integer;
  taken integer;
begin
  select capacity into cap from public.events where id = new.event_id for update;
  select count(*) into taken from public.event_attendees
    where event_id = new.event_id and status <> 'cancelled';
  if taken >= cap then
    raise exception 'event is full' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger event_attendees_capacity
  before insert on public.event_attendees
  for each row execute function public.enforce_event_capacity();

grant select, insert on public.events to authenticated, service_role;
grant update on public.events to service_role;
grant select, insert on public.event_venues to authenticated, service_role;
grant select, insert on public.event_secrets to authenticated, service_role;
grant select on public.event_attendees, public.payment_methods, public.ledger to authenticated;
grant select, insert, update, delete on public.event_attendees, public.payment_methods, public.ledger to service_role;
notify pgrst, 'reload schema';
