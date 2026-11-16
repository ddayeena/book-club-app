begin;

-- Same population as admin_get_stats.unique_members, including archived clubs.
-- Only an aggregate is public; membership identities remain protected by RLS.
create function private.get_unique_club_member_count() returns bigint
language sql stable security definer set search_path='' as $$
 select count(distinct user_id) from public.club_members;
$$;
revoke all on function private.get_unique_club_member_count() from public,anon,authenticated;
grant execute on function private.get_unique_club_member_count() to anon,authenticated;

create function public.get_unique_club_member_count() returns bigint
language sql stable security invoker set search_path='' as $$
 select private.get_unique_club_member_count();
$$;
revoke all on function public.get_unique_club_member_count() from public,anon,authenticated;
grant execute on function public.get_unique_club_member_count() to anon,authenticated;

commit;
