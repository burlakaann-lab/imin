-- Закріплені спільноти стоять першими у списку. Ставить лише адміністратор через service role.
alter table public.communities add column if not exists is_pinned boolean not null default false;
