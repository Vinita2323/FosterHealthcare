/**
 * Doctor availability and slot locks for the mock server.
 *
 * A slot is unavailable when it is outside the doctor's working hours or in a break, has
 * already started (30 minutes' notice), or is locked by a booking — confirmed, or pending
 * payment inside its 10-minute hold. Locks are shared by every account.
 */
import { sharedTable, userTable } from './db';
import { catalogue } from './seed';
import { addDays, fromISODate, toISODate } from '../../../utils/slots';
import { APPOINTMENT_STATUS, PAYMENT_STATUS } from '../../../constants/statuses';
import { nowIso } from './accounts';

const pad = (n) => String(n).padStart(2, '0');

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** 570 -> "09:30 AM" */
export const labelOf = (minutes) => {
  const h24 = Math.floor(minutes / 60);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${pad(h12)}:${pad(minutes % 60)} ${h24 >= 12 ? 'PM' : 'AM'}`;
};

export const lockKeyOf = (doctorId, date, time) => `${doctorId}|${date}|${time}`;

/** Every slot the doctor works on a date, ignoring bookings. */
export const workingSlots = (doctor, date) => {
  const { days, start, end, slotMinutes, breaks } = doctor.schedule;
  if (!days.includes(fromISODate(date).getDay())) return [];
  const slots = [];
  for (let t = toMinutes(start); t + slotMinutes <= toMinutes(end); t += slotMinutes) {
    const inBreak = breaks.some(([from, to]) => t < toMinutes(to) && t + slotMinutes > toMinutes(from));
    if (!inBreak) slots.push(t);
  }
  return slots;
};

const readLocks = () => sharedTable.get('slotLocks', {});

/** Slots for one date: [{ time, available }]. Past slots are left out. */
export const slotsFor = (doctor, date, now = new Date(), locks = readLocks()) => {
  const today = toISODate(now);
  if (date < today) return [];
  const cutoff = now.getHours() * 60 + now.getMinutes() + 30;
  return workingSlots(doctor, date)
    .filter((t) => date !== today || t >= cutoff)
    .map((t) => ({ time: labelOf(t), available: !locks[lockKeyOf(doctor.id, date, labelOf(t))] }));
};

/** The first free slot in the next 30 days, or null. */
export const nextAvailable = (doctor, now = new Date(), locks = readLocks()) => {
  for (let i = 0; i <= 30; i++) {
    const date = toISODate(addDays(now, i));
    const free = slotsFor(doctor, date, now, locks).find((s) => s.available);
    if (free) return { date, time: free.time };
  }
  return null;
};

export const doctorById = (id) => catalogue.doctors.find((d) => d.id === id) ?? null;

// ---------------------------------------------------------------------------
// Locks
// ---------------------------------------------------------------------------

export const takeLock = (doctorId, date, time, appointmentId, userId, holdExpiresAt = null) => {
  const locks = readLocks();
  locks[lockKeyOf(doctorId, date, time)] = { appointmentId, userId, holdExpiresAt };
  sharedTable.set('slotLocks', locks);
};

export const releaseLock = (doctorId, date, time, appointmentId) => {
  const locks = readLocks();
  const key = lockKeyOf(doctorId, date, time);
  const held = locks[key];
  if (held && (held.appointmentId === appointmentId || held === appointmentId)) {
    delete locks[key];
    sharedTable.set('slotLocks', locks);
  }
};

export const isLocked = (doctorId, date, time) => !!readLocks()[lockKeyOf(doctorId, date, time)];

/** Appointments waiting for payment lose their slot when the 10-minute hold runs out. */
export const releaseExpiredHolds = () => {
  const locks = readLocks();
  const now = Date.now();
  let changed = false;
  Object.entries(locks).forEach(([key, lock]) => {
    if (typeof lock !== 'object' || !lock.holdExpiresAt || lock.holdExpiresAt > now) return;
    const table = userTable(lock.userId);
    table.set('appointments', table.get('appointments', []).map((a) => {
      if (a.id !== lock.appointmentId || a.status !== APPOINTMENT_STATUS.PENDING_PAYMENT) return a;
      return {
        ...a,
        status: APPOINTMENT_STATUS.FAILED,
        timeline: [...a.timeline, { status: APPOINTMENT_STATUS.FAILED, at: nowIso(), note: 'The slot was released because payment was not completed in time' }]
      };
    }));
    table.set('payments', table.get('payments', []).map((p) => (
      p.refId === lock.appointmentId && p.status === PAYMENT_STATUS.PENDING ? { ...p, status: PAYMENT_STATUS.FAILED, failureReason: 'Hold expired' } : p
    )));
    delete locks[key];
    changed = true;
  });
  if (changed) sharedTable.set('slotLocks', locks);
};
