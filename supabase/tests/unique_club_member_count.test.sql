-- Disposable Supabase only, migrations 001–013. All fixtures roll back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions;
select no_plan();
create temp table participant_baseline as select public.get_unique_club_member_count() as value;
grant select on participant_baseline to anon,authenticated;

insert into auth.users(id,email,raw_user_meta_data) values
 ('d1300000-0000-4000-8000-000000000001','count-a@example.test','{"name":"Count fixture Alpha"}'),
 ('d1300000-0000-4000-8000-000000000002','count-b@example.test','{"name":"Count fixture Beta"}');
insert into public.clubs(id,owner_id,name,genre,description,format,language,meetings_per_month,archived_at) values
 ('d1300000-0000-4000-8000-000000000011','d1300000-0000-4000-8000-000000000001','Count active','Проза','Participant count fixture','online','Українська',1,null),
 ('d1300000-0000-4000-8000-000000000012','d1300000-0000-4000-8000-000000000001','Count archived','Проза','Participant count fixture','online','Українська',1,now());
insert into public.club_members(club_id,user_id) values
 ('d1300000-0000-4000-8000-000000000011','d1300000-0000-4000-8000-000000000001'),
 ('d1300000-0000-4000-8000-000000000012','d1300000-0000-4000-8000-000000000001'),
 ('d1300000-0000-4000-8000-000000000012','d1300000-0000-4000-8000-000000000002');
update public.user_access set role='admin' where user_id='d1300000-0000-4000-8000-000000000001';

set local role anon;
select is(public.get_unique_club_member_count(),(select value+2 from participant_baseline),
 'guest sees two unique people, not three memberships; archived-only member is included');
select ok(not has_table_privilege('anon','public.club_members','SELECT'),'guest cannot read membership identities');
select ok(not (select prosecdef from pg_proc where oid='public.get_unique_club_member_count()'::regprocedure),
 'public wrapper uses security invoker');

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"d1300000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select is(public.get_unique_club_member_count(),(select value+2 from participant_baseline),'ordinary user sees full aggregate despite membership RLS');
select set_config('request.jwt.claims','{"sub":"d1300000-0000-4000-8000-000000000001","role":"authenticated"}',true);
select is(public.get_unique_club_member_count(),(public.admin_get_stats()->>'unique_members')::bigint,
 'home and admin use the same unique-member population');
reset role;
delete from public.club_members where club_id in ('d1300000-0000-4000-8000-000000000011','d1300000-0000-4000-8000-000000000012');
select is(public.get_unique_club_member_count(),(select value from participant_baseline),'removing fixture memberships restores baseline');
select * from finish();
rollback;
