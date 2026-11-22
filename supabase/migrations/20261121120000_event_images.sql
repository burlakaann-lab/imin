-- Обкладинка події: файл лежить у приватному сховищі, у таблиці лише тип зображення.
-- Файли читає й пише лише сервер (service role), тож політик для клієнта немає.
alter table public.events add column if not exists image_type text
  check (image_type in ('image/jpeg', 'image/png', 'image/webp'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-images', 'event-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
