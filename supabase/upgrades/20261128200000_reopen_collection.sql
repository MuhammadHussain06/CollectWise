-- Lets the JMB mark a collected floor as not collected again, with no time limit.
create function cw_reopen_collection(p_schedule_id integer) returns void
language plpgsql
set search_path = public, pg_temp
as $$
begin
  delete from cw_collection_logs where schedule_id = p_schedule_id;
  if not found then
    raise exception 'This collection is not marked as collected.';
  end if;

  update cw_collection_schedules
     set schedule_status = 'SCHEDULED', updated_at = now()
   where schedule_id = p_schedule_id;
end;
$$;

revoke execute on function cw_reopen_collection(integer) from public, anon, authenticated;
grant execute on function cw_reopen_collection(integer) to service_role;
