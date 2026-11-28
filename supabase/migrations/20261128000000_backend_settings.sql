create table if not exists cw_app_settings (
  singleton             boolean primary key default true check (singleton),
  reminder_lead_minutes integer not null default 60
                        check (reminder_lead_minutes between 1 and 10080),
  updated_at            timestamptz not null default now(),
  updated_by            integer references cw_users (user_id)
);

insert into cw_app_settings (singleton, reminder_lead_minutes)
values (true, 60)
on conflict (singleton) do nothing;

alter table cw_notification_logs
  add column if not exists idempotency_key text;

create unique index if not exists cw_notification_logs_idempotency_key_key
  on cw_notification_logs (idempotency_key);

alter table cw_app_settings enable row level security;

grant all on table cw_app_settings to service_role;
