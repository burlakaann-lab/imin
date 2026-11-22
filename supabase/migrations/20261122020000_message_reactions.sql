-- Реакції на повідомлення (👍 ❤️ тощо) у всіх чатах. Пишуться лише сервером,
-- який перевіряє, що людина є учасником чату.
create table if not exists public.message_reactions (
  message_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 8),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

alter table public.message_reactions enable row level security;
grant select, insert, update, delete on public.message_reactions to service_role;

notify pgrst, 'reload schema';
