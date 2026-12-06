-- Role IDs match the APEX workspace (1 resident, 2 collector, 3 management, 4 admin).
insert into cw_roles (role_id, role_code, role_name) values
  (1, 'RESIDENT',   'Resident'),
  (2, 'COLLECTOR',  'Waste Collector'),
  (3, 'MANAGEMENT', 'Management / JMB'),
  (4, 'ADMIN',      'System Administrator');
select setval(pg_get_serial_sequence('cw_roles', 'role_id'), 4);

insert into cw_app_settings (singleton, reminder_lead_minutes)
values (true, 60);

-- Hidden resident that replies from the public demo page are filed under.
insert into cw_users (apex_username, full_name, role_id, account_status)
values ('demo-visitor', 'Poster visitor (demo)', 1, 'INACTIVE');
