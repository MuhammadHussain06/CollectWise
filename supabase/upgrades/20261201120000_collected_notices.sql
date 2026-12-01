alter table cw_app_settings
  add column reminders_enabled     boolean not null default true,
  add column collected_sms_enabled boolean not null default true;

-- Residents to tell that their floor was collected: check-ins past the 30-second undo window,
-- from the last hour so old check-ins are never announced late.
create function cw_collected_notices_due(p_log_id integer default null)
returns table (
  log_id integer,
  schedule_id integer,
  user_id integer,
  phone_number text,
  floor_number integer,
  checkin_time timestamptz
)
language sql
stable
set search_path = public, pg_temp
as $$
  select l.log_id, l.schedule_id, u.user_id, u.phone_number, f.floor_number, l.checkin_time
    from cw_collection_logs l
    join cw_collection_schedules s on s.schedule_id = l.schedule_id
    join cw_floors f on f.floor_id = s.floor_id
    join cw_users u on u.floor_id = s.floor_id
   where u.role_id = 1
     and u.account_status = 'ACTIVE'
     and coalesce(u.phone_number, '') <> ''
     and l.checkin_time <= now() - interval '30 seconds'
     and l.checkin_time > now() - interval '1 hour'
     and (p_log_id is null or l.log_id = p_log_id)
     and not exists (
       select 1 from cw_notification_logs n
        where n.idempotency_key = 'collection-done:' || l.log_id || ':' || u.user_id
     )
   order by l.log_id, u.user_id;
$$;

revoke execute on function cw_collected_notices_due(integer) from public, anon, authenticated;
grant execute on function cw_collected_notices_due(integer) to service_role;
