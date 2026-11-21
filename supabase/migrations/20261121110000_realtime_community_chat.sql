-- Realtime для групових чатів: нові повідомлення спільноти надходять у браузер одразу.
-- Права діють і тут: людина отримує лише ті події, які може прочитати за правилами доступу.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'community_messages'
  ) then
    alter publication supabase_realtime add table public.community_messages;
  end if;
end $$;
