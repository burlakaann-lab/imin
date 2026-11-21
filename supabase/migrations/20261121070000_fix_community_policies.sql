-- Виправлення міграції №5: правила для community_members посилалися на цю саму таблицю
-- і давали "infinite recursion". Членство перевіряємо функцією, яка читає таблицю в обхід RLS.

create or replace function public.is_community_member(p_community uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.community_members
    where community_id = p_community and user_id = auth.uid()
  );
$$;

revoke all on function public.is_community_member(uuid) from public, anon;
grant execute on function public.is_community_member(uuid) to authenticated;

drop policy "members see members" on public.community_members;
create policy "members see members" on public.community_members
  for select to authenticated using (public.is_community_member(community_id));

drop policy "members read chat" on public.community_messages;
create policy "members read chat" on public.community_messages
  for select to authenticated using (public.is_community_member(community_id));

drop policy "members write chat" on public.community_messages;
create policy "members write chat" on public.community_messages
  for insert to authenticated
  with check (sender_id = auth.uid() and public.is_community_member(community_id));

notify pgrst, 'reload schema';
