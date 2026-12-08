import { iso, toMin } from './time';

/** A consultation can start 15 minutes before its slot until 30 minutes after it ends. */
export const consultEligibility = (a, doctor, duration = 20, now = new Date()) => {
  if (doctor.status !== 'approved') return { ok: false, reason: 'Consultations unlock once your profile is approved.' };
  if (a.status !== 'confirmed') return { ok: false, reason: a.status === 'requested' ? 'Accept this booking first.' : 'This appointment is not active.' };
  if (a.mode === 'chat') return { ok: true, reason: '' };
  if (a.date !== iso(now)) return { ok: false, reason: a.date > iso(now) ? 'Available on the day of the appointment.' : 'This appointment day has passed.' };
  const mins = now.getHours() * 60 + now.getMinutes();
  const start = toMin(a.time);
  if (mins < start - 15) return { ok: false, reason: `Opens 15 minutes before the slot (${a.time}).` };
  if (mins > start + duration + 30) return { ok: false, reason: 'The time window for this consultation has ended.' };
  return { ok: true, reason: '' };
};
