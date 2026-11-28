-- One 5pm collection today (Malaysian time) for every active floor.
insert into cw_collection_schedules (floor_id, collection_date, start_time)
select floor_id,
       (now() at time zone 'Asia/Kuala_Lumpur')::date,
       ((now() at time zone 'Asia/Kuala_Lumpur')::date + time '17:00') at time zone 'Asia/Kuala_Lumpur'
from cw_floors
where is_active;

notify pgrst, 'reload schema';
