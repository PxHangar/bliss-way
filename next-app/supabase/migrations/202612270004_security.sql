begin;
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
