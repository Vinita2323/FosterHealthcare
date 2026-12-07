import { fromISODate, formatSlot } from './slots';
import { APPOINTMENT_STATUS } from '../constants/statuses';
import { JOIN_WINDOW_MINUTES } from '../constants/config';

const minutesOf = (time) => {
  const [, h, m, ap] = String(time).match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i) || [];
  if (!h) return 0;
  return ((Number(h) % 12) + (ap.toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(m);
};

/** When the appointment starts, as a Date. */
export const startOf = (apt) => {
  const day = fromISODate(apt.date);
  day.setMinutes(minutesOf(apt.time));
  return day;
};

export const endOf = (apt) => new Date(startOf(apt).getTime() + (apt.durationMinutes || 30) * 60000);

const UPCOMING = [APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.RESCHEDULED, APPOINTMENT_STATUS.IN_PROGRESS];
const CANCELLED = [APPOINTMENT_STATUS.CANCELLED_BY_PATIENT, APPOINTMENT_STATUS.CANCELLED_BY_DOCTOR, APPOINTMENT_STATUS.FAILED];

/** upcoming | pending | completed | cancelled — which tab an appointment belongs in. */
export const bucketOf = (apt, now = new Date()) => {
  if (apt.status === APPOINTMENT_STATUS.PENDING_PAYMENT) return 'pending';
  if (CANCELLED.includes(apt.status)) return 'cancelled';
  if (apt.status === APPOINTMENT_STATUS.COMPLETED || apt.status === APPOINTMENT_STATUS.NO_SHOW) return 'completed';
  return endOf(apt) > now ? 'upcoming' : 'completed';
};

export const isUpcoming = (apt, now = new Date()) => UPCOMING.includes(apt.status) && endOf(apt) > now;

/** The soonest appointment that has not finished yet. */
export const nextUpcoming = (appointments, now = new Date()) =>
  appointments.filter((a) => isUpcoming(a, now)).sort((a, b) => startOf(a) - startOf(b))[0] ?? null;

/** True only for a confirmed video/audio appointment, from 10 minutes before the start until it ends. */
export const canJoin = (apt, now = new Date()) =>
  UPCOMING.includes(apt.status) &&
  (apt.mode === 'video' || apt.mode === 'audio') &&
  now >= new Date(startOf(apt).getTime() - JOIN_WINDOW_MINUTES * 60000) &&
  now < endOf(apt);

/** "Starts in 45 min", "Starts in 3 hr", "Tomorrow, 10:00 AM", or "Started". */
export const timeUntil = (apt, now = new Date()) => {
  const minutes = Math.round((startOf(apt) - now) / 60000);
  if (endOf(apt) <= now) return 'Finished';
  if (minutes <= 0) return 'In progress';
  if (minutes < 60) return `Starts in ${minutes} min`;
  if (minutes < 24 * 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `Starts in ${hours} hr${rest ? ` ${rest} min` : ''}`;
  }
  return formatSlot(apt.date, apt.time);
};

/** Within the next hour: shown as urgent. */
export const isSoon = (apt, now = new Date()) => {
  const minutes = (startOf(apt) - now) / 60000;
  return minutes > -((apt.durationMinutes || 30)) && minutes <= 60;
};

export const hoursUntilStart = (apt, now = new Date()) => (startOf(apt) - now) / 3600000;

export const modeLabel = (mode) => ({ video: 'Video consultation', audio: 'Audio consultation', clinic: 'Clinic visit' })[mode] ?? 'Consultation';
