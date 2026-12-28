-- Run only against the disposable CLI database, never on a linked project.
begin;
create function pg_temp.check_ok(test boolean, description text) returns void language plpgsql as $$
begin
 if test is not true then raise exception 'Failed: %',description; end if;
end $$;
create function pg_temp.denied(command text) returns void language plpgsql as $$
begin
 begin
   execute command;
 exception when insufficient_privilege or check_violation or raise_exception then return;
 end;
 raise exception 'Unexpected success: %',command;
end $$;

insert into auth.users(id,raw_user_meta_data)
 select ('00000000-0000-0000-0000-00000000000'||n)::uuid,jsonb_build_object('name','Tester '||n)
 from generate_series(1,5) as n;
update public.profiles set role=case right(id::text,1) when '1' then 'founder' when '2' then 'admin' when '3' then 'moderator' else 'member' end;
select pg_temp.denied($q$insert into auth.users(id,raw_user_meta_data) values(gen_random_uuid(),'{"name":"4dmin"}')$q$);
insert into boards(name,read_access) values ('Reserved','staff'),('Club','member');
insert into topics(user_id,board_id,title,body)
 select '00000000-0000-0000-0000-000000000004',id,name,'Private' from boards where name in ('Reserved','Club');
insert into topics(id,user_id,board_id,title,body) values
 (500,'00000000-0000-0000-0000-000000000004',1,'Public','Text'),
 (501,'00000000-0000-0000-0000-000000000004',1,'Hidden','Text');
update topics set hidden=true where id=501;
insert into replies(id,user_id,topic_id,body,hidden) values
 (501,'00000000-0000-0000-0000-000000000005',500,'Invisible',true);

set local role anon;
select pg_temp.check_ok((select count(*)=1 from topics),'anonymous read');
select pg_temp.check_ok((select replies=0 and last_body is null from community_feed where id=500),'hidden preview');
select pg_temp.check_ok((forum_page('','','','aperte',false,2)->>'total')::int=1,'scoped count');
select pg_temp.denied($$insert into topics(board_id,title,body) values (1,'X','Y')$$);
select pg_temp.denied('select * from journal');
select pg_temp.denied('select admin_stats()');
select pg_temp.denied('select suspended from profiles');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
select pg_temp.check_ok((select count(*)=2 from topics),'member read');
insert into journal(body) values('Secret');
insert into practice_sessions(minutes) values(5);
select pg_temp.denied($$insert into journal(body) values('BLISS_REVIEW_V1 99')$$);
select pg_temp.denied($$insert into practice_sessions(minutes) values(4)$$);
select pg_temp.denied($$update profiles set role='founder' where id=auth.uid()$$);
select pg_temp.denied($$select change_user('00000000-0000-0000-0000-000000000005','role','admin')$$);
select pg_temp.denied($$select moderate('pin',500)$$);
select pg_temp.denied($$insert into topics(board_id,title,body) select id,'X','Y' from boards where post_access='staff'$$);
select pg_temp.denied($$insert into reports(topic_id,reason) values(501,'X')$$);
insert into reports(topic_id,reason) values(500,'Review');
select pg_temp.check_ok((select count(*)=0 from reports),'reports private');
select pg_temp.check_ok((select count(*)=0 from admin_users()),'directory private');
select pg_temp.check_ok((select count(*)=0 from admin_logs),'logs private');
select pg_temp.denied('select * from security_history()');
select pg_temp.denied('select eligible_moderator(auth.uid())');

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',true);
update journal set body='Not mine';
delete from journal;
select pg_temp.check_ok((select count(*)=0 from journal),'journal private');
select pg_temp.check_ok((select count(*)=0 from practice_sessions),'practice private');
select pg_temp.check_ok((forum_page('','','','recenti',true,1)->>'total')::int=0,'hidden participation');
insert into replies(topic_id,body) values(500,'First');
select pg_temp.check_ok((forum_page('','','','recenti',true,1)->>'total')::int=1,'personal conversations');

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
select pg_temp.check_ok((select count(*)=4 from topics),'staff read');
select pg_temp.check_ok((select count(*)=0 from journal),'staff cannot read diary');
select pg_temp.check_ok((select replies=1 from community_spaces where id=1),'visible replies only');
select moderate('close',500);
select moderate('resolve',(select id from reports limit 1));
select pg_temp.denied($$insert into replies(topic_id,body) values(500,'Closed')$$);
select pg_temp.denied($$select moderate('board_toggle',1)$$);
select pg_temp.denied($$select change_user('00000000-0000-0000-0000-000000000005','suspend')$$);

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
select pg_temp.denied($$select change_user('00000000-0000-0000-0000-000000000001','suspend')$$);
select pg_temp.denied($$select change_user(auth.uid(),'role','member')$$);
select pg_temp.denied($$select change_user('00000000-0000-0000-0000-000000000004','role','admin')$$);
select pg_temp.denied($$select change_reserved('Secret',true)$$);
select save_board(1,'{"name":"Renamed","area":"Test","description":"Updated","sort_order":5,"read_access":"public","post_access":"member","icon":"+"}',array['00000000-0000-0000-0000-000000000003'::uuid]);
select pg_temp.check_ok((select moderators[1]='Tester 3' from community_spaces where id=1),'assignment');
select pg_temp.check_ok((select category='Renamed' from community_feed where id=500),'rename');
select change_user('00000000-0000-0000-0000-000000000004','suspend');
select pg_temp.check_ok((select count(*)=4 from admin_logs),'audit');
select pg_temp.denied($$delete from admin_logs$$);

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
select pg_temp.check_ok(not active_member() and (my_profile()->>'suspended')::boolean,'suspension');
select pg_temp.check_ok((select count(*)=0 from journal),'suspended private read');
select pg_temp.denied($$insert into journal(body) values('X')$$);
select pg_temp.denied($$insert into topics(board_id,title,body) values(1,'X','Y')$$);

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
select change_user('00000000-0000-0000-0000-000000000004','restore');
select change_user('00000000-0000-0000-0000-000000000003','role','admin');
select pg_temp.denied($$select change_user('00000000-0000-0000-0000-000000000002','role','founder')$$);
select change_reserved('C-u-s-t-o-m',true);
select pg_temp.check_ok(exists(select from reserved_names where pattern='custom'),'custom pattern');
select change_reserved('custom',false);
select pg_temp.denied($$select change_reserved('admin',false)$$);
select pg_temp.check_ok(exists(select from security_events),'security events');
select pg_temp.check_ok(exists(select from security_history()),'founder events');
select moderate('board_toggle',1);
select pg_temp.denied($$insert into topics(board_id,title,body) values(1,'X','Y')$$);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
select pg_temp.check_ok((select body='Secret' from journal),'preserved after restore');
insert into topics(board_id,title,body) select 2,'Topic '||n,'Test' from generate_series(1,8) n;
select pg_temp.denied($q$insert into topics(board_id,title,body) values(2,'Too many','Test')$q$);
rollback;
