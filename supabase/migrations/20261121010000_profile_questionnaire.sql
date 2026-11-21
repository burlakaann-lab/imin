-- M2: поля анкети, дочірні таблиці (мови, заняття, теми, доступність), фото й сховище.

alter table public.profiles
  add column gender text check (gender in ('woman', 'man', 'other', 'prefer_not')),
  add column district text,
  add column time_in_city text check (time_in_city in ('lt3m', 'm3to12', 'y1to3', 'longterm', 'local')),
  add column reason text check (reason in ('work', 'study', 'family', 'other')),
  add column looking_for text[] not null default '{}',
  add column frequency text check (frequency in ('monthly', 'weekly', 'twice_plus')),
  add column group_sizes text[] not null default '{}',
  add column format text check (format in ('offline', 'online', 'both')),
  add column style_calm smallint check (style_calm between 0 and 100),
  add column style_social smallint check (style_social between 0 and 100),
  add column style_plan smallint check (style_plan between 0 and 100),
  add column alcohol text check (alcohol in ('drink', 'sometimes', 'none')),
  add column alcohol_comfortable boolean,
  add column matters text[] not null default '{}',
  add column women_only_groups boolean not null default false,
  add column comfort_confirmed boolean not null default false,
  add column about text check (char_length(about) <= 300),
  add column ideal_evening text check (char_length(ideal_evening) <= 300);

-- 18+ перевіряється на рівні бази, а не лише в застосунку.
create or replace function public.enforce_adult()
returns trigger
language plpgsql
as $$
begin
  if new.birth_date is not null and new.birth_date > (current_date - interval '18 years')::date then
    raise exception 'user must be 18 or older' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger profiles_enforce_adult
  before insert or update of birth_date on public.profiles
  for each row execute function public.enforce_adult();

create table public.profile_languages (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  code text not null,
  level text not null check (level in ('native', 'fluent', 'intermediate', 'learning')),
  primary key (profile_id, code)
);

create table public.profile_activities (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  activity text not null,
  level text check (level in ('beginner', 'intermediate', 'strong')),
  primary key (profile_id, activity)
);

create table public.profile_topics (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  topic text not null,
  primary key (profile_id, topic)
);

create table public.availability (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  day text not null check (day in ('weekday', 'weekend')),
  slot text not null check (slot in ('morning', 'afternoon', 'evening')),
  primary key (profile_id, day, slot)
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  storage_path text not null,
  content_type text not null default 'image/jpeg',
  position smallint not null check (position between 0 and 2),
  created_at timestamptz not null default now(),
  unique (profile_id, position)
);

-- Свої рядки користувач читає й змінює сам. Чужі дані для підбору віддаватимемо окремою функцією (M3).
do $$
declare t text;
begin
  foreach t in array array['profile_languages', 'profile_activities', 'profile_topics', 'availability', 'photos']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows select" on public.%I for select to authenticated using (profile_id = auth.uid())', t);
    execute format(
      'create policy "own rows insert" on public.%I for insert to authenticated with check (profile_id = auth.uid())', t);
    execute format(
      'create policy "own rows update" on public.%I for update to authenticated using (profile_id = auth.uid()) with check (profile_id = auth.uid())', t);
    execute format(
      'create policy "own rows delete" on public.%I for delete to authenticated using (profile_id = auth.uid())', t);
  end loop;
end $$;

-- Приватне сховище фото: кожен користувач бачить лише свою папку {user_id}/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "own photos select" on storage.objects
  for select to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
