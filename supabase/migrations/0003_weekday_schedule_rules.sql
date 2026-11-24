alter table public.weekly_schedule
  add constraint weekly_schedule_weekdays_only
  check (weekday between 1 and 5) not valid;

alter table public.weekly_schedule
  add constraint weekly_schedule_quarter_hour_slots
  check (slot_minutes = 15) not valid;

alter table public.weekly_schedule
  add constraint weekly_schedule_business_hours
  check (start_time >= time '08:00' and end_time <= time '20:00') not valid;
