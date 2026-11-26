/** Date + time-slot helpers for appointment booking. Dates are local "YYYY-MM-DD" strings. */

export const TIME_SLOTS = [
  '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
  '06:00 PM', '07:00 PM', '08:00 PM'
];

/** How far ahead appointments can be booked. */
export const MAX_DAYS_AHEAD = 30;

const pad = (n) => String(n).padStart(2, '0');

export const toISODate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const fromISODate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

export const todayISO = () => toISODate(new Date());
export const maxBookingISO = () => toISODate(addDays(new Date(), MAX_DAYS_AHEAD));

/** "05:00 PM" -> minutes since midnight */
const slotMinutes = (slot) => {
  const [, h, m, ap] = slot.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i) || [];
  if (!h) return 0;
  return ((Number(h) % 12) + (ap.toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(m);
};

/** The doctor's advertised time from the sample data, e.g. "10:30 AM". */
export const doctorTime = (doctor) => (doctor.slotDate.split('•')[1] || '').trim() || null;

/**
 * Time slots still bookable on a date: the standard slots plus any `extra` times
 * (e.g. the doctor's own advertised slot), sorted. Past times today are removed (30 min notice).
 */
export const availableSlots = (iso, now = new Date(), extra = []) => {
  const all = [...new Set([...TIME_SLOTS, ...extra.filter(Boolean)])].sort((a, b) => slotMinutes(a) - slotMinutes(b));
  if (iso !== toISODate(now)) return all;
  const cutoff = now.getHours() * 60 + now.getMinutes() + 30;
  return all.filter((s) => slotMinutes(s) >= cutoff);
};

export const isValidBookingDate = (iso) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso >= todayISO() && iso <= maxBookingISO();

/** ("2026-11-26", "05:00 PM") -> "Today, 26 Nov • 05:00 PM" */
export const formatSlot = (iso, time) => {
  const date = fromISODate(iso);
  const diff = Math.round((date - fromISODate(todayISO())) / 86400000);
  const day =
    diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : date.toLocaleDateString('en-IN', { weekday: 'short' });
  const dayMonth = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return time ? `${day}, ${dayMonth} • ${time}` : `${day}, ${dayMonth}`;
};

/**
 * A doctor's next slot from the sample data ("Today, 24 Oct • 05:00 PM") as a real
 * date + time. If that time has already passed today, moves to the next free slot.
 */
export const defaultSlotFor = (doctor, now = new Date()) => {
  const offset = /^tomorrow/i.test(doctor.slotDate) ? 1 : 0;
  const time = doctorTime(doctor) || '05:00 PM';
  let iso = toISODate(addDays(now, offset));
  const slots = availableSlots(iso, now, [time]);
  if (slots.includes(time)) return { date: iso, time };
  const laterToday = slots[0];
  if (laterToday) return { date: iso, time: laterToday };
  iso = toISODate(addDays(now, offset + 1));
  return { date: iso, time };
};
