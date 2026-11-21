-- M5: спільноти, учасники, груповий чат, події спільнот і чотири стартові спільноти.

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  city_id uuid references public.cities (id),
  name text not null check (char_length(name) between 3 and 60),
  description text not null check (char_length(description) between 10 and 500),
  activity text,
  language text not null,
  cover_path text, -- обкладинка: завантаження з'явиться пізніше
  created_by uuid references public.profiles (id) on delete set null,
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.community_members (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create index community_members_user_idx on public.community_members (user_id);

create table public.community_messages (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index community_messages_idx on public.community_messages (community_id, created_at);

alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.community_messages enable row level security;

create policy "communities are public" on public.communities
  for select to authenticated using (true);

-- Склад спільноти й чат бачать лише її учасники.
create policy "members see members" on public.community_members
  for select to authenticated using (
    exists (select 1 from public.community_members me
            where me.community_id = community_members.community_id and me.user_id = auth.uid())
  );

create policy "members read chat" on public.community_messages
  for select to authenticated using (
    exists (select 1 from public.community_members me
            where me.community_id = community_messages.community_id and me.user_id = auth.uid())
  );

create policy "members write chat" on public.community_messages
  for insert to authenticated with check (
    sender_id = auth.uid() and exists (
      select 1 from public.community_members me
      where me.community_id = community_messages.community_id and me.user_id = auth.uid())
  );

-- Події можуть належати спільноті.
alter table public.events
  add constraint events_community_fk foreign key (community_id) references public.communities (id) on delete set null;

grant select on public.communities, public.community_members, public.community_messages to authenticated;
grant insert on public.community_messages to authenticated;
grant select, insert, update, delete on public.communities, public.community_members, public.community_messages
  to service_role;

insert into public.communities (id, city_id, name, description, activity, language, is_seed)
select v.id, (select id from public.cities where slug = 'warsaw'), v.name, v.description, v.activity, 'en', true
from (values
  ('00000000-0000-4000-8000-00000000c001'::uuid, 'Newcomers in Warsaw',
   'For people who just moved to Warsaw. Ask questions, share tips and find company for your first weeks.', 'coffee'),
  ('00000000-0000-4000-8000-00000000c002'::uuid, 'Padel Warsaw',
   'Find partners for padel games at every level, from first rackets to tournaments.', 'padel'),
  ('00000000-0000-4000-8000-00000000c003'::uuid, 'Chess club',
   'Casual chess evenings in cafés around the city. Bring a board or just yourself.', 'chess'),
  ('00000000-0000-4000-8000-00000000c004'::uuid, 'English speaking club',
   'Practise English with locals and expats over coffee. All levels welcome.', 'speakingclubs')
) as v(id, name, description, activity)
on conflict (id) do nothing;

notify pgrst, 'reload schema';
