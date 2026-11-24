alter table public.weekly_schedule
  drop constraint if exists weekly_schedule_quarter_hour_slots;

update public.weekly_schedule
set slot_minutes = 20
where slot_minutes <> 20
  and weekday between 1 and 5
  and start_time >= time '08:00'
  and end_time <= time '20:00';

alter table public.weekly_schedule
  add constraint weekly_schedule_twenty_minute_slots
  check (slot_minutes = 20) not valid;
