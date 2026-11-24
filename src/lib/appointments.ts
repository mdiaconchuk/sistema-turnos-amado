import { createAdminClient } from "@/lib/supabase/admin";
import {
  APPOINTMENT_SLOT_MINUTES,
  MAX_SCHEDULE_MINUTES,
  MIN_SCHEDULE_MINUTES,
  isAppointmentStartInFuture,
  timeToMinutes,
  weekdayOf,
} from "@/lib/validation";

export type AppointmentRow = {
  id: number;
  date: string;
  start_time: string;
  patient_name: string;
  dni: string;
  obra_social: string;
  phone: string | null;
  status: string;
};

export function toApiAppointment(row: AppointmentRow) {
  return {
    id: row.id,
    date: row.date,
    startTime: row.start_time.slice(0, 5), // "09:30:00" -> "09:30"
    patientName: row.patient_name,
    dni: row.dni,
    obraSocial: row.obra_social,
    phone: row.phone,
    status: row.status,
  };
}

// Verifica que la fecha no esté bloqueada y que el horario caiga en un espacio del patrón semanal.
export async function checkSlotAvailable(
  date: string,
  startTime: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  const weekday = weekdayOf(date);
  const start = timeToMinutes(startTime);
  if (weekday === 0 || weekday === 6) {
    return { ok: false, message: "No se pueden asignar turnos los fines de semana" };
  }
  if (
    start < MIN_SCHEDULE_MINUTES ||
    start + APPOINTMENT_SLOT_MINUTES > MAX_SCHEDULE_MINUTES
  ) {
    return { ok: false, message: "El horario debe estar entre las 08:00 y las 20:00" };
  }
  if (!isAppointmentStartInFuture(date, startTime)) {
    return { ok: false, message: "No se pueden asignar turnos en horarios que ya pasaron" };
  }

  const admin = createAdminClient();

  const { data: blocked, error: blockedError } = await admin
    .from("blocked_dates")
    .select("date")
    .eq("date", date)
    .maybeSingle();
  if (blockedError) throw blockedError;
  if (blocked) return { ok: false, message: "La fecha está bloqueada" };

  const { data: ranges, error: rangesError } = await admin
    .from("weekly_schedule")
    .select("start_time, end_time")
    .eq("weekday", weekday);
  if (rangesError) throw rangesError;

  const fits = (ranges ?? []).some((r) => {
    const rangeStart = timeToMinutes(r.start_time.slice(0, 5));
    const rangeEnd = timeToMinutes(r.end_time.slice(0, 5));
    return (
      start >= rangeStart &&
      start + APPOINTMENT_SLOT_MINUTES <= rangeEnd &&
      (start - rangeStart) % APPOINTMENT_SLOT_MINUTES === 0
    );
  });
  if (!fits) return { ok: false, message: "El horario no está dentro de la atención" };

  return { ok: true };
}