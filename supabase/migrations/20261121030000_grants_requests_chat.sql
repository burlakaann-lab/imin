-- Права для API-ролей на таблиці запитів і чату. Без них PostgREST не бачить таблиці.
grant select, insert, update, delete on public.requests to authenticated, service_role;
grant select, insert, update, delete on public.messages to authenticated, service_role;
notify pgrst, 'reload schema';
