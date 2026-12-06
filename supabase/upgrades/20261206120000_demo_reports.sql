-- Replies from the public "try as a resident" page, filed under one hidden demo resident.
alter table cw_missed_reports add column is_demo boolean not null default false;

insert into cw_users (apex_username, full_name, role_id, account_status)
values ('demo-visitor', 'Poster visitor (demo)', 1, 'INACTIVE')
on conflict (apex_username) do nothing;
