-- Lets a collector reverse their own check-in shortly after a mis-tap.
-- The 30-second limit is enforced here; the app offers undo for 10 seconds.
create function cw_undo_checkin(
  p_log_id       integer,
  p_collector_id integer
) returns void
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_schedule_id integer;
begin
  delete from cw_collection_logs
   where log_id = p_log_id
     and collector_id = p_collector_id
     and checkin_time > now() - interval '30 seconds'
  returning schedule_id into v_schedule_id;

  if v_schedule_id is null then
    raise exception 'This check-in can no longer be undone.';
  end if;

  update cw_collection_schedules
     set schedule_status = 'SCHEDULED', updated_at = now()
   where schedule_id = v_schedule_id;
end;
$$;

revoke execute on function cw_undo_checkin(integer, integer) from public, anon, authenticated;
grant execute on function cw_undo_checkin(integer, integer) to service_role;
