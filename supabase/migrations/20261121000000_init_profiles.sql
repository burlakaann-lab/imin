-- M1: міста, профілі й автоматичне створення профілю при реєстрації.
-- Решта таблиць додається в наступних міграціях.

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  country text not null,
  currency text not null default 'PLN',
  is_active boolean not null default false
);

insert into public.cities (slug, name, country, currency, is_active)
values ('warsaw', 'Warsaw', 'PL', 'PLN', true);

create type public.plan as enum ('free', 'premium');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  city_id uuid references public.cities (id),
  locale text not null default 'en' check (locale in ('pl', 'en', 'uk')),
  first_name text,
  birth_date date,
  plan public.plan not null default 'free',
  founder_no integer unique,
  is_demo boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cities enable row level security;
alter table public.profiles enable row level security;

-- Міста бачать усі авторизовані користувачі, але змінювати їх можна лише через service role.
create policy "cities are readable by signed-in users" on public.cities
  for select to authenticated using (is_active);

-- Свій профіль користувач читає й оновлює сам. Поля plan, founder_no, is_admin змінюються лише сервером.
create policy "users read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());

create policy "users update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Забороняємо клієнту міняти службові поля.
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
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Створює порожній профіль, коли зʼявляється новий користувач Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, city_id)
  values (new.id, (select id from public.cities where slug = 'warsaw'));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
