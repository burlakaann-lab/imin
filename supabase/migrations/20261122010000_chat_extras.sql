-- Спільні можливості чатів: фото, відповіді на повідомлення, опитування, статус «прочитано».
-- Діє і для чату 1-на-1 (messages), і для групового (community_messages).

alter table public.messages
  add column if not exists image_type text check (image_type in ('image/jpeg', 'image/png', 'image/webp')),
  add column if not exists reply_to uuid references public.messages (id) on delete set null,
  add column if not exists poll jsonb;
alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages add constraint messages_body_check
  check (char_length(body) <= 1000 and (char_length(body) >= 1 or image_type is not null));

alter table public.community_messages
  add column if not exists image_type text check (image_type in ('image/jpeg', 'image/png', 'image/webp')),
  add column if not exists reply_to uuid references public.community_messages (id) on delete set null,
  add column if not exists poll jsonb;
alter table public.community_messages drop constraint if exists community_messages_body_check;
alter table public.community_messages add constraint community_messages_body_check
  check (char_length(body) <= 1000 and (char_length(body) >= 1 or image_type is not null));

-- Коли людина востаннє відкривала чат. З цього рахуємо, хто що прочитав.
create table if not exists public.chat_reads (
  scope text not null check (scope in ('community', 'request')),
  scope_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (scope, scope_id, user_id)
);

-- Голоси в опитуваннях. Пишуться лише сервером, права на чат перевіряє сервіс.
create table if not exists public.poll_votes (
  message_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  option smallint not null check (option between 0 and 5),
  primary key (message_id, user_id)
);

alter table public.chat_reads enable row level security;
alter table public.poll_votes enable row level security;

-- Статуси прочитання бачать учасники чату (потрібно для Realtime).
create policy "participants read chat reads" on public.chat_reads
  for select to authenticated using (
    (scope = 'community' and public.is_community_member(scope_id))
    or (scope = 'request' and exists (
      select 1 from public.requests r
      where r.id = scope_id and auth.uid() in (r.from_id, r.to_id)))
  );

grant select on public.chat_reads to authenticated;
grant select, insert, update, delete on public.chat_reads, public.poll_votes to service_role;

-- Фото в чатах: приватне сховище, файли читає й пише лише сервер.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-images', 'chat-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

do $$ begin
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_reads') then
    alter publication supabase_realtime add table public.chat_reads;
  end if;
end $$;

notify pgrst, 'reload schema';
