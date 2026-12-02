-- До трьох районів у профілі. Колонка district лишається основним (першим) районом.
alter table public.profiles
  add column if not exists districts text[] not null default '{}';

update public.profiles
  set districts = array[district]
  where district is not null and cardinality(districts) = 0;
