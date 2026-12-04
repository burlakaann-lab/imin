-- Профілі журі можуть бути без дати народження: вік не показуємо, 18+ для них не перевіряємо.
-- Прапорець ставить лише адміністратор через service role, клієнт змінити його не може.
alter table public.profiles add column if not exists is_jury boolean not null default false;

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
    new.is_jury := old.is_jury;
    new.premium_until := old.premium_until;
    new.suspended_at := old.suspended_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
