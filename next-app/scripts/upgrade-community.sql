-- Bliss Way | Upgrade dello schema iniziale (0001) in una singola transazione.
-- Generato da scripts/build-upgrade.mjs. Non eseguire dopo le migrazioni singole.
-- Eseguire come proprietario dopo backup. Interrompe il lavoro in caso di conflitto.
begin;
do $preflight$
begin
 if to_regclass('public.boards') is null or to_regclass('public.profiles') is null
   or to_regprocedure('public.active_member()') is null then
   raise exception 'Schema iniziale di Bliss Way non trovato. Verifica progetto e migrazione 0001.';
 end if;
 if to_regclass('public.community_spaces') is not null or to_regprocedure('public.my_profile()') is not null
   or to_regclass('public.practice_sessions') is not null then
   raise exception 'Aggiornamento gia presente o parziale. Controlla le migrazioni e la cache PostgREST.';
 end if;
end $preflight$;
-- 202612270002_community_admin
-- Apply once after 202612270001_initial.sql. No data reset or role bootstrap.
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles where id=auth.uid() and role in ('admin','founder') and not suspended)
$$;
create function public.is_founder() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles where id=auth.uid() and role='founder' and not suspended)
$$;
create function public.my_profile() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',id,'name',name,'role',role,'suspended',suspended)
 from public.profiles where id=auth.uid()
$$;

-- Author names are only readable where their contributions or assignments are visible.
drop policy profiles_public on public.profiles;
create policy author_names on public.profiles for select using (
 id=auth.uid() or public.is_admin()
 or exists(select from public.topics t where t.user_id=profiles.id)
 or exists(select from public.replies r where r.user_id=profiles.id)
 or exists(select from public.board_moderators m where m.user_id=profiles.id)
);
create index topics_author on public.topics(user_id);
create index replies_author on public.replies(user_id);
create index assignments_author on public.board_moderators(user_id);
grant select on public.board_moderators to anon,authenticated;
create function public.eligible_moderator(person uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles where id=person and not suspended and role in ('moderator','admin','founder'))
$$;
create policy visible_assignments on public.board_moderators for select
 using(public.can_read_board(board_id) and public.eligible_moderator(user_id));

-- Never grant suspended or email columns through the public author relationship.
create function public.admin_users() returns table(id uuid,name text,role text,suspended boolean,created_at timestamptz)
 language sql stable security definer set search_path='' as $$
 select p.id,p.name,p.role,p.suspended,p.created_at from public.profiles p where public.is_admin()
$$;
create function public.admin_stats() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('users',(select count(*) from public.profiles),'boards',(select count(*) from public.boards),
  'topics',(select count(*) from public.topics),'reports',(select count(*) from public.reports where not resolved))
 where public.staff_member()
$$;
grant select on public.admin_logs,public.reserved_names,public.security_events to authenticated;
create policy audit_read on public.admin_logs for select using(public.is_admin());
create policy reserved_read on public.reserved_names for select using(public.is_founder());
create policy events_read on public.security_events for select using(public.is_founder());

alter table public.reserved_names add column permanent boolean not null default false;
update public.reserved_names set permanent=true where pattern in
 ('bliss','blisway','bllssway','admin','administrator','founder','fondatore','moderator','moderatore',
  'staff','official','ufficiale','support','assistenza','webmaster','superuser','system','sistema','root');

create function public.change_user(person uuid, operation text, new_role text default null)
 returns void language plpgsql security definer set search_path='' as $$
declare old_role text; was_suspended boolean; action_taken text;
begin
 -- Serialize role decisions, including simultaneous requests between two operators.
 perform 1 from public.profiles where id in (auth.uid(),person) order by id for update;
 select role,suspended into old_role,was_suspended from public.profiles where id=person;
 if not public.is_admin() or person=auth.uid() or old_role is null or old_role='founder'
   or (old_role='admin' and not public.is_founder()) then
   raise exception 'Account protetto'; end if;
 if operation='role' and (new_role in ('member','moderator') or (new_role='admin' and public.is_founder())) then
   update public.profiles set role=new_role where id=person;
   action_taken:='role '||old_role||' → '||new_role;
 elsif (operation='suspend' and not was_suspended) or (operation='restore' and was_suspended) then
   update public.profiles set suspended=(operation='suspend') where id=person;
   action_taken:=operation;
 else raise exception 'Operazione non valida'; end if;
 if not public.eligible_moderator(person) then
   delete from public.board_moderators where user_id=person;
 end if;
 insert into public.admin_logs(actor_id,action,target) values(auth.uid(),action_taken,person::text);
 insert into public.security_events(event) values(action_taken||' · '||person::text);
end $$;

create function public.change_reserved(fragment text, adding boolean)
 returns void language plpgsql security definer set search_path='' as $$
declare normalized text:=public.normalize_name(fragment); op text;
begin
 perform 1 from public.profiles where id=auth.uid() for share;
 if not public.is_founder() or normalized is null or length(normalized) not between 2 and 60 or adding is null
 then raise exception 'Operazione non valida'; end if;
 if adding then
   insert into public.reserved_names(pattern) values(normalized);
   op:='reserved_add';
 else
   delete from public.reserved_names where pattern=normalized and not permanent;
   if not found then raise exception 'Nome protetto'; end if;
   op:='reserved_delete';
 end if;
 insert into public.admin_logs(actor_id,action,target) values(auth.uid(),op,normalized);
 insert into public.security_events(event) values(op||' · '||normalized);
end $$;

create function public.save_board(target_id bigint, settings jsonb, moderators uuid[])
 returns bigint language plpgsql security definer set search_path='' as $$
declare
 b public.boards%rowtype;
 result_id bigint;
begin
 perform 1 from public.profiles where id=auth.uid() or id=any(moderators) order by id for share;
 if not public.is_admin() or moderators is null then raise exception 'Accesso riservato'; end if;
 b.name:=trim(settings->>'name'); b.area:=trim(settings->>'area');
 b.icon:=trim(settings->>'icon'); b.description:=trim(coalesce(settings->>'description',''));
 b.sort_order:=(settings->>'sort_order')::int;
 b.read_access:=settings->>'read_access'; b.post_access:=settings->>'post_access';
 if length(b.name) not between 1 and 60 or length(b.area) not between 1 and 80
    or length(b.icon) not between 1 and 16 or length(b.description)>255
    or b.sort_order not between 0 and 9999 or exists(
      select from unnest(moderators) m where not public.eligible_moderator(m)
    ) then raise exception 'Impostazioni non valide'; end if;
 if target_id is null then
   insert into public.boards(name,area,icon,description,sort_order,read_access,post_access)
    values(b.name,b.area,b.icon,b.description,b.sort_order,b.read_access,b.post_access) returning id into result_id;
 else
   update public.boards set name=b.name,area=b.area,icon=b.icon,description=b.description,
     sort_order=b.sort_order,read_access=b.read_access,post_access=b.post_access
     where id=target_id returning id into result_id;
   if not found then raise exception 'Board non trovata'; end if;
   delete from public.board_moderators where board_id=result_id;
 end if;
 insert into public.board_moderators(board_id,user_id) select distinct result_id,m from unnest(moderators) m;
 insert into public.admin_logs(actor_id,action,target)
 values(auth.uid(),case when target_id is null then 'board_add' else 'board_save' end,result_id::text||' · '||b.name);
 return result_id;
end $$;

create or replace function public.moderate(action_name text,target_id bigint)
 returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.profiles where id=auth.uid() for share;
 if not public.staff_member() then raise exception 'Accesso riservato'; end if;
 case action_name
 when 'pin' then update public.topics set pinned=not pinned where id=target_id;
 when 'close' then update public.topics set closed=not closed where id=target_id;
 when 'hide' then update public.topics set hidden=not hidden where id=target_id;
 when 'hide_reply' then update public.replies set hidden=not hidden where id=target_id;
 when 'resolve' then update public.reports set resolved=true where id=target_id and not resolved;
 when 'board_toggle' then update public.boards set active=not active where id=target_id and public.is_admin();
 else raise exception 'Azione non valida'; end case;
 if not found then raise exception 'Destinazione non disponibile'; end if;
 insert into public.admin_logs(actor_id,action,target) values(auth.uid(),action_name,target_id::text);
end $$;

-- Restrict EXECUTE explicitly even when the project has Supabase default grants.
revoke all on function public.my_profile(),public.admin_users(),public.admin_stats(),public.change_user(uuid,text,text),
 public.change_reserved(text,boolean),public.save_board(bigint,jsonb,uuid[]),public.moderate(text,bigint)
 from public,anon,authenticated;
grant execute on function public.my_profile(),public.admin_users(),public.admin_stats(),public.change_user(uuid,text,text),
 public.change_reserved(text,boolean),public.save_board(bigint,jsonb,uuid[]),public.moderate(text,bigint) to authenticated;
-- The portal runs with the reader's RLS policies. Hidden content is excluded
-- from aggregates, suggestions and personal activity even when read by staff.
create view public.community_spaces with (security_invoker=true) as
 select b.*, s.topics,s.replies,s.latest,
  array(select p.name from public.board_moderators m join public.profiles p on p.id=m.user_id
         where m.board_id=b.id order by p.name) as moderators,
  array(select m.user_id from public.board_moderators m where m.board_id=b.id) as moderator_ids
 from public.boards b cross join lateral (
   select count(distinct t.id) as topics,count(r.id) as replies,greatest(max(t.created_at),max(r.created_at)) as latest
   from public.topics t left join public.replies r on r.topic_id=t.id and not r.hidden
   where t.board_id=b.id and not t.hidden
 ) s;

create view public.community_feed with (security_invoker=true) as
 select t.id,t.user_id,t.title,t.created_at,t.pinned,t.closed,b.name as category,b.area,
  p.name,p.role,left(t.body,300) as preview,counts.replies,
  coalesce(lr.created_at,t.created_at) as latest,lr.id as last_id,
  left(lr.body,350) as last_body,lp.name as last_author,
  (t.user_id=auth.uid() or coalesce(counts.participated,false)) as mine,
  (not t.closed and b.active and (b.post_access='member' or public.staff_member()) and counts.replies=0) as unanswered,
  concat_ws(' ',t.title,t.body,p.name,b.name) as searchable
 from public.topics t join public.boards b on b.id=t.board_id join public.profiles p on p.id=t.user_id
 cross join lateral (
   select count(*) as replies,max(r.id) as last_id,bool_or(r.user_id=auth.uid()) as participated
   from public.replies r where r.topic_id=t.id and not r.hidden
 ) counts
 left join public.replies lr on lr.id=counts.last_id
 left join public.profiles lp on lp.id=lr.user_id
 where not t.hidden;

revoke all on public.community_spaces,public.community_feed from public,anon,authenticated;
grant select on public.community_spaces,public.community_feed to anon,authenticated;

create function public.forum_page(space_name text,area_name text,term text,sort_by text,personal boolean,requested integer)
 returns jsonb language sql stable security invoker set search_path='' as $$
 with scope as materialized (
   select * from public.community_feed
    where (space_name='' or category=space_name) and (area_name='' or area=area_name)
 ), matches as (
   select * from scope where (not personal or mine)
    and (sort_by<>'aperte' or unanswered)
    and strpos(lower(searchable),lower(left(term,100)))>0
 ), page as (
   select count(*) as total,least(greatest(requested,1),greatest(1,(count(*)+14)/15)) as current_page from matches
 )
 select jsonb_build_object('total',total,'current',current_page,
   'topics',array(select to_jsonb(m)-'searchable' from matches m
     order by case when sort_by='discusse' then replies else pinned::int end desc,latest desc,id desc
     limit 15 offset (current_page-1)*15),
   'voices',array(select jsonb_build_object('id',id,'title',title,'name',name) from scope
     where unanswered and user_id is distinct from auth.uid() order by created_at desc,id desc limit 5))
 from page
$$;
grant execute on function public.forum_page(text,text,text,text,boolean,integer) to anon,authenticated;

-- Editing cannot move a note to another account. Preserve the PHP V1 body format.
grant update(body) on public.journal to authenticated;
create policy journal_edit on public.journal for update to authenticated
 using(user_id=auth.uid() and public.active_member()) with check(user_id=auth.uid() and public.active_member());
alter table public.journal add constraint valid_review check (
 not starts_with(body,'BLISS_REVIEW_V1') or split_part(body,E'\n',1) ~ '^BLISS_REVIEW_V1 ([0-9]|10)(,([0-9]|10)){7}$'
) not valid;

create table public.practice_sessions(
 id bigint generated by default as identity primary key,
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 minutes smallint not null check(minutes in (5,10,20)),
 created_at timestamptz not null default now()
);
create index sessions_owner on public.practice_sessions(user_id,created_at desc);
alter table public.practice_sessions enable row level security;
revoke all on public.practice_sessions from public,anon,authenticated;
grant select,insert(minutes) on public.practice_sessions to authenticated;
grant usage on sequence public.practice_sessions_id_seq to authenticated;
create policy sessions_read on public.practice_sessions for select to authenticated using(user_id=auth.uid() and public.active_member());
create policy sessions_add on public.practice_sessions for insert to authenticated with check(user_id=auth.uid() and public.active_member());

-- Fixed 15-minute windows as in personal-actions. Atomic even for simultaneous writes.
create table public.post_limits(
 user_id uuid references public.profiles on delete cascade,
 kind text, attempts int not null, expires_at timestamptz not null,
 primary key(user_id,kind)
);
alter table public.post_limits enable row level security;
revoke all on public.post_limits from public,anon,authenticated;
create function public.check_post_limit() returns trigger language plpgsql security definer set search_path='' as $$
declare used int;
begin
 if auth.uid() is null then return new; end if;
 insert into public.post_limits as l values(auth.uid(),tg_table_name,1,now()+interval '15 minutes')
 on conflict(user_id,kind) do update set
   attempts=case when l.expires_at<=now() then 1 else l.attempts+1 end,
   expires_at=case when l.expires_at<=now() then excluded.expires_at else l.expires_at end
 returning attempts into used;
 if used>tg_argv[0]::int then raise exception 'Limite temporaneo raggiunto'; end if;
 return new;
end $$;
revoke all on function public.check_post_limit() from public,anon,authenticated;
create trigger topic_limit before insert on public.topics for each row execute function public.check_post_limit('8');
create trigger reply_limit before insert on public.replies for each row execute function public.check_post_limit('30');
create trigger report_limit before insert on public.reports for each row execute function public.check_post_limit('10');

-- A staff reader cannot file reports for hidden topics.
alter policy reports_new on public.reports with check(
 user_id=auth.uid() and public.active_member() and not resolved and
 exists(select from public.topics t where t.id=topic_id and not t.hidden)
);
notify pgrst,'reload schema';
-- 202612270003_returning
-- INSERT ... RETURNING must evaluate the new row directly, before it is
-- visible to the stable can_read_topic lookup used by replies.
alter policy topics_read on public.topics using (
 public.can_read_board(board_id) and (not hidden or public.staff_member())
);
-- 202612270004_security
-- Prevent arbitrary probes of the suspension status of staff. Only confirm
-- assignments on boards that the caller can see.
create function public.visible_assignment(space_id bigint,person uuid)
 returns boolean language sql stable security definer set search_path='' as $$
 select public.can_read_board(space_id) and public.eligible_moderator(person)
 and exists(select from public.board_moderators where board_id=space_id and user_id=person)
$$;
alter policy visible_assignments on public.board_moderators using(public.visible_assignment(board_id,user_id));
revoke all on function public.eligible_moderator(uuid) from public,anon,authenticated;
grant execute on function public.visible_assignment(bigint,uuid) to anon,authenticated;

-- Only the event type and timestamp leave Auth. Postgres audit storage is optional.
create function public.security_history()
 returns table(id text,event text,created_at timestamptz)
 language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_founder() then raise exception 'Accesso riservato'; end if;
 return query select 'app-'||s.id::text,s.event,s.created_at from public.security_events s;
 if to_regclass('auth.audit_log_entries') is not null then
   return query select 'auth-'||a.id::text,'Auth · '||(a.payload->>'action'),a.created_at::timestamptz
    from auth.audit_log_entries a where a.payload->>'action' in
    ('login','logout','user_signedup','user_recovery_requested','user_repeated_signup',
     'user_updated','user_deleted','user_confirmation_requested','user_password_updated','user_signedin','login_failed');
 end if;
end $$;
revoke all on function public.security_history() from public,anon,authenticated;
grant execute on function public.security_history() to authenticated;
notify pgrst,'reload schema';
commit;
