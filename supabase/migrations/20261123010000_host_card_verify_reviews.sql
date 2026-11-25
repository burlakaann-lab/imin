-- Верифікація комерційних організаторів карткою ($0-перевірка) і відгуки про організаторів після події.

alter table public.payment_methods add column if not exists verified_at timestamptz;

-- Клієнт не може сам проставити «картку перевірено»: це робить лише сервер після перевірки платіжним провайдером.
create or replace function public.protect_card_verification()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.verified_at := null;
    else
      new.verified_at := old.verified_at;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists payment_methods_protect_verification on public.payment_methods;
create trigger payment_methods_protect_verification
  before insert or update on public.payment_methods
  for each row execute function public.protect_card_verification();

create table public.host_reviews (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  host_id uuid not null references public.profiles (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (event_id, author_id)
);

create index host_reviews_host_idx on public.host_reviews (host_id, created_at desc);

-- Читає й пише лише сервер (service role): права перевіряє код. Політик для клієнта немає.
alter table public.host_reviews enable row level security;
