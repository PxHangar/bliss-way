\set ON_ERROR_STOP on
-- Run psql from the private directory of UTF-8 CSVs, in maintenance mode.
-- Default is a dry run. The separate schema prevents accidental double import.
begin;
set local timezone='UTC';
set local search_path=pg_temp,public,pg_catalog;
create schema bliss_legacy;
revoke all on schema bliss_legacy from public,anon,authenticated;

create table bliss_legacy.accounts(
 legacy_id bigint primary key, user_id uuid unique not null, legacy_name text not null,
 legacy_role text not null, suspended boolean not null, created_at timestamptz not null
);
\copy bliss_legacy.accounts from 'accounts.csv' with (format csv, header true)
do $$
begin
 if exists(
   select from bliss_legacy.accounts a
   left join public.profiles p on p.id=a.user_id left join auth.users u on u.id=p.id
   where u.email_confirmed_at is null or p.name<>a.legacy_name or p.role<>a.legacy_role or p.suspended<>a.suspended
 ) then raise exception 'Identity, confirmation, role or suspension mismatch. Review accounts.csv.'; end if;
end $$;

create temp table old_boards(
 id bigint primary key, name text unique not null, active boolean not null, area text not null,
 description text, icon text not null, sort_order integer not null, read_access text not null, post_access text not null
);
\copy old_boards from 'boards.csv' with (format csv, header true)
-- Reuse an existing board only when its permissions and metadata coincide.
do $$
begin
 if exists(
   select from old_boards o join public.boards b on lower(b.name)=lower(o.name)
   where (o.name,o.active,o.area,coalesce(o.description,''),o.icon,o.sort_order,o.read_access,o.post_access)
     is distinct from (b.name,b.active,b.area,b.description,b.icon,b.sort_order,b.read_access,b.post_access)
 ) then raise exception 'Board conflict. Reconcile metadata and permissions before import.'; end if;
end $$;
insert into public.boards(name,active,area,description,icon,sort_order,read_access,post_access)
 select name,active,area,coalesce(description,''),icon,sort_order,read_access,post_access from old_boards
 on conflict(name) do nothing;
create table bliss_legacy.boards as
 select o.id as legacy_id,b.id as board_id from old_boards o join public.boards b using(name);

create temp table old_topics(
 id bigint primary key, user_id bigint not null references bliss_legacy.accounts, category text not null references old_boards(name),
 title text not null, body text not null, created_at timestamptz not null, closed boolean not null, hidden boolean not null, pinned boolean not null
);
create temp table old_replies(
 id bigint primary key, topic_id bigint not null references old_topics, user_id bigint not null references bliss_legacy.accounts,
 body text not null, created_at timestamptz not null, hidden boolean not null
);
create temp table old_reports(
 id bigint primary key, user_id bigint not null references bliss_legacy.accounts, topic_id bigint not null references old_topics,
 reason text not null, resolved boolean not null, created_at timestamptz not null
);
create temp table old_journal(
 id bigint primary key, user_id bigint not null references bliss_legacy.accounts, body text not null, created_at timestamptz not null
);
create temp table old_sessions(
 id bigint primary key, user_id bigint not null references bliss_legacy.accounts, minutes smallint not null, created_at timestamptz not null
);
create temp table old_mods(board_id bigint not null references old_boards,user_id bigint not null references bliss_legacy.accounts);
create temp table old_logs(id bigint primary key,actor_id bigint not null,action text not null,target text not null,created_at timestamptz not null);
create temp table old_reserved(pattern text primary key);
create temp table old_events(id bigint primary key,event text not null,created_at timestamptz not null);
\copy old_topics from 'topics.csv' with (format csv, header true)
\copy old_replies from 'replies.csv' with (format csv, header true)
\copy old_reports from 'reports.csv' with (format csv, header true)
\copy old_journal from 'journal.csv' with (format csv, header true)
\copy old_sessions from 'practice_sessions.csv' with (format csv, header true)
\copy old_mods from 'board_moderators.csv' with (format csv, header true)
\copy old_logs from 'admin_logs.csv' with (format csv, header true)
\copy old_reserved from 'reserved_names.csv' with (format csv, header true)
\copy old_events from 'security_events.csv' with (format csv, header true)

create table bliss_legacy.topics as
 select id as legacy_id,nextval(pg_get_serial_sequence('public.topics','id')) as topic_id from old_topics order by id;
create table bliss_legacy.replies as
 select id as legacy_id,nextval(pg_get_serial_sequence('public.replies','id')) as reply_id from old_replies order by id;

insert into public.topics(id,user_id,board_id,title,body,created_at,closed,hidden,pinned)
 select m.topic_id,a.user_id,b.id,t.title,t.body,t.created_at,t.closed,t.hidden,t.pinned
 from old_topics t join bliss_legacy.topics m on m.legacy_id=t.id join bliss_legacy.accounts a on a.legacy_id=t.user_id
 join public.boards b on b.name=t.category;
insert into public.replies(id,topic_id,user_id,body,created_at,hidden)
 select m.reply_id,t.topic_id,a.user_id,r.body,r.created_at,r.hidden
 from old_replies r join bliss_legacy.replies m on m.legacy_id=r.id join bliss_legacy.topics t on t.legacy_id=r.topic_id
 join bliss_legacy.accounts a on a.legacy_id=r.user_id;
insert into public.reports(topic_id,user_id,reason,resolved,created_at)
 select t.topic_id,a.user_id,r.reason,r.resolved,r.created_at from old_reports r
 join bliss_legacy.topics t on t.legacy_id=r.topic_id join bliss_legacy.accounts a on a.legacy_id=r.user_id order by r.id;
insert into public.journal(user_id,body,created_at)
 select a.user_id,j.body,j.created_at from old_journal j join bliss_legacy.accounts a on a.legacy_id=j.user_id order by j.id;
insert into public.practice_sessions(user_id,minutes,created_at)
 select a.user_id,s.minutes,s.created_at from old_sessions s join bliss_legacy.accounts a on a.legacy_id=s.user_id order by s.id;
insert into public.board_moderators(board_id,user_id)
 select b.board_id,a.user_id from old_mods m join bliss_legacy.boards b on b.legacy_id=m.board_id
 join bliss_legacy.accounts a on a.legacy_id=m.user_id on conflict do nothing;
insert into public.reserved_names(pattern) select pattern from old_reserved on conflict do nothing;
insert into public.security_events(event,created_at) select event,created_at from old_events order by id;
-- Keep an unmodified record even for historical operators no longer in users.
create table bliss_legacy.admin_logs as select * from old_logs;
insert into public.admin_logs(actor_id,action,target,created_at)
 select a.user_id,'MySQL · '||l.action,'ID MySQL · '||l.target,l.created_at from old_logs l
 join bliss_legacy.accounts a on a.legacy_id=l.actor_id order by l.id;
revoke all on all tables in schema bliss_legacy from public,anon,authenticated;
select (select count(*) from old_topics) as topics,(select count(*) from old_replies) as replies,
 (select count(*) from old_journal) as notes,(select count(*) from old_sessions) as sessions,
 (select count(*) from old_logs l where not exists(select from bliss_legacy.accounts a where a.legacy_id=l.actor_id)) as unmapped_log_actors;

\if :{?apply}
  \if :apply
    commit;
  \else
    rollback;
  \endif
\else
  rollback;
\endif
