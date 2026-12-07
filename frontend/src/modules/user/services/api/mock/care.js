/**
 * Mock server handlers for doctors, appointments, payments, notifications,
 * consultations and prescriptions. Each handler receives { body, params, query, user }.
 */
import { userTable, newId, randomHex } from './db';
import { catalogue, patientSnapshot, doctorSnapshot } from './seed';
import { fail, requireString } from './helpers';
import { notify } from './notify';
import { settleLab, settleOrder } from './commerce';
export { notify };
import { nowIso } from './accounts';
import { doctorById, isLocked, nextAvailable, releaseLock, releaseExpiredHolds, slotsFor, takeLock } from './schedule';
import { APPOINTMENT_STATUS, PAYMENT_STATUS } from '../../../constants/statuses';
import {
  CONSULT_MODES, JOIN_WINDOW_MINUTES, REMINDER_HOURS, SLOT_HOLD_MINUTES, SLOT_PREVIEW_DAYS, SYMPTOMS, refundFor
} from '../../../constants/config';
import { addDays, formatSlot, isValidBookingDate, toISODate } from '../../../utils/slots';
import { ageFromDob } from '../../../utils/age';
import { endOf, hoursUntilStart, isUpcoming, startOf } from '../../../utils/appointments';

const HOLD_MS = SLOT_HOLD_MINUTES * 60 * 1000;
const PENDING_RESOLVES_AFTER_MS = 5000;

const table = (user) => userTable(user.id);
const readAppointments = (user) => table(user).get('appointments', []);
const saveAppointment = (user, updated) =>
  table(user).set('appointments', readAppointments(user).map((a) => (a.id === updated.id ? updated : a)));

const event = (status, note) => ({ status, at: nowIso(), note });

// ---------------------------------------------------------------------------
// Notifications (respect the user's in-app preference for the category)
// ---------------------------------------------------------------------------

/** The mock has no scheduler, so reminders are created when the app next asks for notifications. */
const createDueReminders = (user) => {
  const now = new Date();
  const list = readAppointments(user);
  let changed = false;
  const next = list.map((a) => {
    if (!isUpcoming(a, now)) return a;
    const flags = { ...(a.reminders || {}) };
    REMINDER_HOURS.forEach((h) => {
      const key = `h${h}`;
      const due = startOf(a).getTime() - h * 3600000;
      if (!flags[key] && now.getTime() >= due && now < startOf(a)) {
        flags[key] = true;
        notify(user.id, {
          title: h >= 24 ? 'Appointment tomorrow' : `Appointment in ${h} hour${h === 1 ? '' : 's'}`,
          body: `${a.doctor.name} · ${formatSlot(a.date, a.time)} · ${CONSULT_MODES[a.mode]?.label ?? 'Consultation'} for ${a.patient.name}`,
          link: `/user/bookings/${a.id}`
        });
        changed = true;
      }
    });
    return flags === a.reminders ? a : { ...a, reminders: flags };
  });
  if (changed) table(user).set('appointments', next);
};

// ---------------------------------------------------------------------------
// Doctors
// ---------------------------------------------------------------------------

const withAvailability = (doctor) => ({ ...doctor, nextAvailable: nextAvailable(doctor) });

export const doctors = {
  specialties: () => catalogue.specialties,

  list() {
    releaseExpiredHolds();
    return catalogue.doctors.map(withAvailability);
  },

  get({ params }) {
    releaseExpiredHolds();
    const doctor = doctorById(params.id);
    if (!doctor) fail(404, 'not_found', 'Doctor not found.');
    return withAvailability(doctor);
  },

  availability({ params, query }) {
    releaseExpiredHolds();
    const doctor = doctorById(params.id);
    if (!doctor) fail(404, 'not_found', 'Doctor not found.');
    const from = /^\d{4}-\d{2}-\d{2}$/.test(query.from || '') ? query.from : toISODate(new Date());
    const days = Math.min(Math.max(Number(query.days) || SLOT_PREVIEW_DAYS, 1), 31);
    const start = new Date(`${from}T00:00:00`);
    return Array.from({ length: days }, (_, i) => {
      const date = toISODate(addDays(start, i));
      return { date, slots: slotsFor(doctor, date) };
    });
  }
};

// ---------------------------------------------------------------------------
// Appointments
// ---------------------------------------------------------------------------

const memberFor = (user, memberId) => {
  const member = table(user).get('family', []).find((m) => m.id === memberId);
  if (!member) fail(422, 'validation_error', 'Choose who this booking is for.', 'memberId');
  if (member.manageMode === 'self' && member.relation !== 'Self') {
    fail(403, 'view_only', `${member.name} manages their own account, so you can only view their information.`, 'memberId');
  }
  return { ...member, age: member.dob ? ageFromDob(member.dob) : member.age ?? null };
};

const findAppointment = (user, id) => {
  const apt = readAppointments(user).find((a) => a.id === id);
  if (!apt) fail(404, 'not_found', 'Appointment not found.');
  return apt;
};

const checkSlot = (doctor, date, time, ignoreAppointmentId = null) => {
  if (!isValidBookingDate(date)) fail(422, 'validation_error', 'Choose a date within the next 30 days.', 'date');
  const slot = slotsFor(doctor, date).find((s) => s.time === time);
  if (!slot) fail(422, 'validation_error', 'That time is not available for this doctor. Please choose another.', 'time');
  if (!slot.available && !ignoreAppointmentId) {
    fail(409, 'slot_taken', 'This slot was just taken. Please choose another time.', 'time');
  }
};

const sponsoredUsedThisMonth = (user, memberId) => {
  const since = Date.now() - 30 * 86400000;
  return readAppointments(user).filter(
    (a) => a.memberId === memberId && a.sponsored && new Date(a.createdAt).getTime() >= since
      && ![APPOINTMENT_STATUS.CANCELLED_BY_PATIENT, APPOINTMENT_STATUS.FAILED, APPOINTMENT_STATUS.CANCELLED_BY_DOCTOR].includes(a.status)
  ).length;
};

const withIdempotency = (user, key, create) => {
  if (typeof key !== 'string' || key.length < 8) return create();
  const t = table(user);
  const seen = t.get('idempotency', {});
  if (seen[key]) return seen[key];
  const result = create();
  t.set('idempotency', { ...seen, [key]: result });
  return result;
};

export const appointments = {
  list({ user }) {
    releaseExpiredHolds();
    return readAppointments(user);
  },

  get({ user, params }) {
    releaseExpiredHolds();
    return findAppointment(user, params.id);
  },

  /**
   * Starts a booking. A paid doctor's slot is held for 10 minutes (status pending_payment)
   * until the payment succeeds; a sponsored (free) slot is confirmed straight away.
   */
  create({ user, body }) {
    releaseExpiredHolds();
    return withIdempotency(user, body?.idempotencyKey, () => {
      const doctor = doctorById(body?.doctorId);
      if (!doctor) fail(422, 'validation_error', 'Choose a doctor.', 'doctorId');
      if (!doctor.modes.includes(body?.mode)) fail(422, 'validation_error', 'This doctor does not offer that consultation type.', 'mode');
      const member = memberFor(user, body?.memberId);
      const reason = requireString(body?.reason, 'reason', 'Reason for visit', { min: 3, max: 300 });
      const symptoms = Array.isArray(body?.symptoms) ? body.symptoms.filter((s) => SYMPTOMS.includes(s)).slice(0, 8) : [];
      const remote = body.mode === 'video' || body.mode === 'audio';
      if (remote && body?.teleConsent !== true) {
        fail(422, 'consent_required', 'Please agree to the teleconsultation consent to continue.', 'teleConsent');
      }
      checkSlot(doctor, body?.date, body?.time);

      const free = !!doctor.sponsored;
      if (free && sponsoredUsedThisMonth(user, member.id) >= doctor.sponsored.maxPerMonth) {
        fail(422, 'not_eligible', `${member.name} has already used the ${doctor.sponsored.maxPerMonth} free consultations available this month.`, 'doctorId');
      }

      const id = newId('apt');
      const now = nowIso();
      const holdExpiresAt = free ? null : Date.now() + HOLD_MS;
      const status = free ? APPOINTMENT_STATUS.CONFIRMED : APPOINTMENT_STATUS.PENDING_PAYMENT;
      const appointment = {
        id,
        bookingId: `APT-${randomHex(3).toUpperCase()}`,
        doctorId: doctor.id,
        doctor: { ...doctorSnapshot(doctor), city: doctor.city ?? null },
        memberId: member.id,
        patient: patientSnapshot(member),
        mode: body.mode,
        type: CONSULT_MODES[body.mode].label,
        date: body.date,
        time: body.time,
        durationMinutes: doctor.schedule.slotMinutes,
        scheduledTime: formatSlot(body.date, body.time),
        reason,
        symptoms,
        teleConsentAt: remote ? now : null,
        status,
        fee: doctor.fee,
        sponsored: free ? doctor.sponsored.programme : null,
        paymentId: null,
        paymentStatus: null,
        holdExpiresAt,
        reminders: {},
        timeline: free
          ? [event(APPOINTMENT_STATUS.CONFIRMED, `Booked as a free sponsored consultation (${doctor.sponsored.programme})`)]
          : [event(APPOINTMENT_STATUS.PENDING_PAYMENT, `Slot held for ${SLOT_HOLD_MINUTES} minutes until payment`)],
        createdAt: now
      };
      takeLock(doctor.id, body.date, body.time, id, user.id, holdExpiresAt);
      table(user).set('appointments', [appointment, ...readAppointments(user)]);
      if (free) {
        notify(user.id, {
          title: 'Appointment confirmed',
          body: `${doctor.name} · ${appointment.scheduledTime} · Booking ${appointment.bookingId}`,
          link: `/user/bookings/${id}`
        });
      }
      return appointment;
    });
  },

  cancelPreview({ user, params }) {
    const apt = findAppointment(user, params.id);
    return cancelTerms(apt);
  },

  cancel({ user, params, body }) {
    releaseExpiredHolds();
    const apt = findAppointment(user, params.id);
    const reason = requireString(body?.reason, 'reason', 'Reason for cancelling', { min: 3, max: 200 });
    const terms = cancelTerms(apt);
    if (!terms.canCancel) fail(409, 'not_cancellable', terms.blockedReason || 'This appointment can no longer be cancelled.');

    const t = table(user);
    let refund = null;
    if (terms.refundAmount > 0 && apt.paymentId) {
      refund = { id: newId('rfd'), amount: terms.refundAmount, status: PAYMENT_STATUS.REFUND_INITIATED, at: nowIso(), reason: terms.rule };
      t.set('payments', t.get('payments', []).map((p) => (
        p.id === apt.paymentId ? { ...p, status: PAYMENT_STATUS.REFUND_INITIATED, refund } : p
      )));
    }
    releaseLock(apt.doctorId, apt.date, apt.time, apt.id);
    const updated = {
      ...apt,
      status: APPOINTMENT_STATUS.CANCELLED_BY_PATIENT,
      cancelReason: reason,
      refund,
      paymentStatus: refund ? PAYMENT_STATUS.REFUND_INITIATED : apt.paymentStatus,
      holdExpiresAt: null,
      timeline: [...apt.timeline, event(APPOINTMENT_STATUS.CANCELLED_BY_PATIENT, refund ? `Cancelled. Refund of ₹${refund.amount} started` : 'Cancelled. No refund due')]
    };
    saveAppointment(user, updated);
    notify(user.id, {
      title: 'Appointment cancelled',
      body: refund ? `${apt.doctor.name} · ₹${refund.amount} refund started` : `${apt.doctor.name} · ${apt.scheduledTime}`,
      link: `/user/bookings/${apt.id}`
    });
    return updated;
  },

  reschedule({ user, params, body }) {
    releaseExpiredHolds();
    const apt = findAppointment(user, params.id);
    if (![APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.RESCHEDULED].includes(apt.status) || startOf(apt) <= new Date()) {
      fail(409, 'not_reschedulable', 'This appointment can no longer be rescheduled.');
    }
    const doctor = doctorById(apt.doctorId);
    if (body?.date === apt.date && body?.time === apt.time) fail(422, 'validation_error', 'Choose a different time.', 'time');
    checkSlot(doctor, body?.date, body?.time);

    releaseLock(apt.doctorId, apt.date, apt.time, apt.id);
    takeLock(doctor.id, body.date, body.time, apt.id, user.id, null);
    const updated = {
      ...apt,
      date: body.date,
      time: body.time,
      scheduledTime: formatSlot(body.date, body.time),
      status: APPOINTMENT_STATUS.RESCHEDULED,
      reminders: {},
      timeline: [...apt.timeline, event(APPOINTMENT_STATUS.RESCHEDULED, `Moved from ${apt.scheduledTime} to ${formatSlot(body.date, body.time)}`)]
    };
    saveAppointment(user, updated);
    notify(user.id, {
      title: 'Appointment rescheduled',
      body: `${apt.doctor.name} · now ${updated.scheduledTime}`,
      link: `/user/bookings/${apt.id}`
    });
    return updated;
  }
};

/** What cancelling would do: allowed or not, and the refund under the refund policy. */
const cancelTerms = (apt) => {
  const pending = apt.status === APPOINTMENT_STATUS.PENDING_PAYMENT;
  const active = pending || ([APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.RESCHEDULED].includes(apt.status) && startOf(apt) > new Date());
  const paid = apt.paymentStatus === PAYMENT_STATUS.SUCCESS;
  const rule = refundFor(hoursUntilStart(apt));
  const refundAmount = paid ? Math.round((apt.fee * rule.percent) / 100) : 0;
  return {
    canCancel: active,
    blockedReason: active ? null : 'This appointment has already started, finished or been cancelled.',
    hoursBefore: Math.round(hoursUntilStart(apt) * 10) / 10,
    paid,
    percent: paid ? rule.percent : 0,
    refundAmount,
    rule: paid ? rule.label : pending ? 'You have not paid yet, so nothing is charged.' : 'No payment was taken for this appointment.'
  };
};

// ---------------------------------------------------------------------------
// Payments (test payments only — no card details are ever collected)
// ---------------------------------------------------------------------------

const readPayments = (user) => table(user).get('payments', []);
const savePayment = (user, updated) => table(user).set('payments', readPayments(user).map((p) => (p.id === updated.id ? updated : p)));

const findPayment = (user, id) => {
  const payment = readPayments(user).find((p) => p.id === id);
  if (!payment) fail(404, 'not_found', 'Payment not found.');
  return payment;
};

/** Marks a payment paid and confirms the appointment it was for. */
const applySuccess = (user, payment) => {
  if (payment.purpose === 'lab' || payment.purpose === 'order') {
    const paid = { ...payment, status: PAYMENT_STATUS.SUCCESS, reference: `TEST-${randomHex(4).toUpperCase()}`, paidAt: nowIso() };
    (payment.purpose === 'lab' ? settleLab : settleOrder)(user, paid);
    savePayment(user, paid);
    return paid;
  }
  const apt = readAppointments(user).find((a) => a.id === payment.refId);
  if (!apt || apt.status !== APPOINTMENT_STATUS.PENDING_PAYMENT) {
    fail(409, 'hold_expired', 'This slot was just taken. Please choose another time. No money was charged.');
  }
  const paid = { ...payment, status: PAYMENT_STATUS.SUCCESS, reference: `TEST-${randomHex(4).toUpperCase()}`, paidAt: nowIso() };
  savePayment(user, paid);
  takeLock(apt.doctorId, apt.date, apt.time, apt.id, user.id, null);
  saveAppointment(user, {
    ...apt,
    status: APPOINTMENT_STATUS.CONFIRMED,
    paymentId: paid.id,
    paymentStatus: PAYMENT_STATUS.SUCCESS,
    holdExpiresAt: null,
    timeline: [...apt.timeline, event(APPOINTMENT_STATUS.CONFIRMED, `Payment of ₹${paid.amount} received (test payment)`)]
  });
  notify(user.id, {
    title: 'Appointment confirmed',
    body: `${apt.doctor.name} · ${apt.scheduledTime} · Booking ${apt.bookingId}`,
    link: `/user/bookings/${apt.id}`
  });
  return paid;
};

const resolvePending = (user, payment) => {
  if (payment.status === PAYMENT_STATUS.PENDING && payment.outcome === 'pending' && Date.now() - payment.pendingAt >= PENDING_RESOLVES_AFTER_MS) {
    return applySuccess(user, payment);
  }
  return payment;
};

/** Payment for a lab booking or a medicine order. */
const createCommerceOrder = (user, body) => {
  const t = table(user);
  const isLab = body.purpose === 'lab';
  const item = t.get(isLab ? 'labBookings' : 'orders', []).find((x) => x.id === body.refId);
  if (!item) fail(404, 'not_found', isLab ? 'Lab booking not found.' : 'Order not found.');
  if (item.status === 'cancelled') fail(409, 'not_payable', 'This was cancelled, so it cannot be paid.');
  if (item.paymentStatus === PAYMENT_STATUS.SUCCESS) fail(409, 'already_paid', 'This is already paid.');
  const open = readPayments(user).find((p) => p.refId === item.id && p.status === PAYMENT_STATUS.PENDING && p.outcome !== 'pending');
  if (open) return open;
  const payment = {
    id: newId('pay'),
    purpose: body.purpose,
    refId: item.id,
    title: isLab ? `Lab tests: ${item.testTitle}` : `Medicine order ${item.id}`,
    memberId: item.memberId,
    patientName: item.patient.name,
    amount: isLab ? item.price : item.total,
    currency: 'INR',
    status: PAYMENT_STATUS.PENDING,
    method: 'Test payment',
    reference: null,
    createdAt: nowIso()
  };
  t.set('payments', [payment, ...readPayments(user)]);
  return payment;
};

export const payments = {
  list({ user }) {
    releaseExpiredHolds();
    return readPayments(user).map((p) => {
      try {
        return resolvePending(user, p);
      } catch {
        return readPayments(user).find((x) => x.id === p.id) ?? p;
      }
    });
  },

  get({ user, params }) {
    releaseExpiredHolds();
    const payment = findPayment(user, params.id);
    try {
      return resolvePending(user, payment);
    } catch {
      return findPayment(user, params.id);
    }
  },

  /** { purpose: 'appointment', refId } -> a payment waiting for the test checkout. */
  createOrder({ user, body }) {
    releaseExpiredHolds();
    if (body?.purpose === 'lab' || body?.purpose === 'order') return createCommerceOrder(user, body);
    if (body?.purpose !== 'appointment') fail(422, 'validation_error', 'Choose what you are paying for.', 'purpose');
    const apt = findAppointment(user, body?.refId);
    if (apt.status !== APPOINTMENT_STATUS.PENDING_PAYMENT) {
      fail(409, 'hold_expired', 'This slot was just taken. Please choose another time. No money was charged.');
    }
    const open = readPayments(user).find((p) => p.refId === apt.id && p.status === PAYMENT_STATUS.PENDING && p.outcome !== 'pending');
    if (open) return open;
    const payment = {
      id: newId('pay'),
      purpose: 'appointment',
      refId: apt.id,
      title: `Consultation with ${apt.doctor.name}`,
      memberId: apt.memberId,
      patientName: apt.patient.name,
      amount: apt.fee,
      currency: 'INR',
      status: PAYMENT_STATUS.PENDING,
      method: 'Test payment',
      reference: null,
      createdAt: nowIso()
    };
    table(user).set('payments', [payment, ...readPayments(user)]);
    return payment;
  },

  /** { outcome: 'success' | 'failure' | 'pending' } — what the test checkout simulates. */
  confirm({ user, params, body }) {
    releaseExpiredHolds();
    const payment = findPayment(user, params.id);
    if (payment.status === PAYMENT_STATUS.SUCCESS) return payment;
    if (!['success', 'failure', 'pending'].includes(body?.outcome)) fail(422, 'validation_error', 'Choose a test outcome.', 'outcome');
    if (payment.status !== PAYMENT_STATUS.PENDING) fail(409, 'payment_closed', 'This payment attempt has ended. Start a new one.');
    if (body.outcome === 'success') return applySuccess(user, payment);
    if (body.outcome === 'failure') {
      const failed = { ...payment, status: PAYMENT_STATUS.FAILED, failureReason: 'The test payment was declined.' };
      savePayment(user, failed);
      return failed;
    }
    const waiting = { ...payment, outcome: 'pending', pendingAt: Date.now() };
    savePayment(user, waiting);
    return waiting;
  }
};

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export const notifications = {
  list({ user }) {
    createDueReminders(user);
    return table(user).get('notifications', []);
  },

  markRead({ user, params }) {
    const t = table(user);
    t.set('notifications', t.get('notifications', []).map((n) => (n.id === params.id ? { ...n, read: true } : n)));
    return null;
  },

  markAllRead({ user }) {
    const t = table(user);
    t.set('notifications', t.get('notifications', []).map((n) => ({ ...n, read: true })));
    return null;
  }
};

// ---------------------------------------------------------------------------
// Consultations and prescriptions
// ---------------------------------------------------------------------------

const joinable = (apt) => {
  if (![APPOINTMENT_STATUS.CONFIRMED, APPOINTMENT_STATUS.RESCHEDULED, APPOINTMENT_STATUS.IN_PROGRESS].includes(apt.status)) {
    fail(403, 'not_joinable', 'Only confirmed appointments can be joined.');
  }
  if (apt.mode !== 'video' && apt.mode !== 'audio') fail(403, 'not_joinable', 'This is a clinic visit, so there is no online room.');
  const now = Date.now();
  if (now < startOf(apt).getTime() - JOIN_WINDOW_MINUTES * 60000) {
    fail(403, 'outside_window', `You can join ${JOIN_WINDOW_MINUTES} minutes before the start time.`);
  }
  if (now >= endOf(apt).getTime()) fail(403, 'outside_window', 'The time for this appointment is over.');
};

export const consultations = {
  /** Opens (or re-opens) the room for an appointment of the signed-in user. */
  createSession({ user, params }) {
    const apt = findAppointment(user, params.id);
    joinable(apt);
    if (apt.status !== APPOINTMENT_STATUS.IN_PROGRESS) {
      saveAppointment(user, {
        ...apt,
        status: APPOINTMENT_STATUS.IN_PROGRESS,
        timeline: [...apt.timeline, event(APPOINTMENT_STATUS.IN_PROGRESS, 'Patient opened the consultation room')]
      });
    }
    return {
      sessionId: `ses_${apt.id}`,
      appointmentId: apt.id,
      mode: apt.mode,
      endsAt: endOf(apt).toISOString(),
      recorded: false
    };
  },

  /** { connected: boolean } — a connected consultation is completed and produces a (sample) prescription. */
  end({ user, params, body }) {
    const apt = findAppointment(user, params.id);
    if (apt.status !== APPOINTMENT_STATUS.IN_PROGRESS) return apt;
    const t = table(user);
    if (body?.connected !== true) {
      const back = {
        ...apt,
        status: APPOINTMENT_STATUS.CONFIRMED,
        timeline: [...apt.timeline, event(APPOINTMENT_STATUS.CONFIRMED, 'Patient left before the doctor joined. The room stays open until the end of the slot')]
      };
      saveAppointment(user, back);
      return back;
    }
    const done = {
      ...apt,
      status: APPOINTMENT_STATUS.COMPLETED,
      timeline: [...apt.timeline, event(APPOINTMENT_STATUS.COMPLETED, 'Consultation completed')]
    };
    saveAppointment(user, done);
    t.set('prescriptions', [
      {
        id: newId('rx'),
        appointmentId: apt.id,
        memberId: apt.memberId,
        patient: apt.patient,
        doctor: apt.doctor,
        issuedAt: nowIso(),
        summary: 'Sample summary generated by the demo consultation. It is not medical advice.',
        medicines: [
          { name: 'Sample medicine A', dosage: '1 tablet twice a day', duration: '5 days' },
          { name: 'Sample medicine B', dosage: '1 tablet at night', duration: '5 days' }
        ],
        advice: 'Sample advice: drink enough water and rest. A real prescription would come from the doctor.',
        followUp: 'Sample follow-up: review in 1 week if symptoms continue.',
        isSampleData: true
      },
      ...t.get('prescriptions', [])
    ]);
    notify(user.id, {
      title: 'Prescription ready',
      body: `${apt.doctor.name} shared a (sample) prescription for ${apt.patient.name}`,
      link: `/user/bookings/${apt.id}`
    });
    return done;
  }
};

export const prescriptions = {
  list({ user, query }) {
    const all = table(user).get('prescriptions', []);
    return query.appointmentId ? all.filter((p) => p.appointmentId === query.appointmentId) : all;
  }
};

// ---------------------------------------------------------------------------
// Keeps older stored appointments working after the format changed
// ---------------------------------------------------------------------------

export const upgradeAppointments = (user) => {
  const list = readAppointments(user);
  if (list.every((a) => a.bookingId && a.date && a.timeline)) return;
  const upgraded = list.map((a) => {
    let next = { ...a };
    if (!next.date) {
      next = { ...next, date: toISODate(addDays(new Date(), 1)), time: '10:00 AM', mode: next.mode || 'video' };
      if (!isLocked(next.doctorId, next.date, next.time)) takeLock(next.doctorId, next.date, next.time, next.id, user.id, null);
    }
    return {
      bookingId: `APT-${randomHex(3).toUpperCase()}`,
      durationMinutes: 30,
      reason: 'Not provided',
      symptoms: [],
      reminders: {},
      holdExpiresAt: null,
      paymentId: null,
      timeline: [event(next.status, 'Booked')],
      ...next,
      scheduledTime: formatSlot(next.date, next.time)
    };
  });
  table(user).set('appointments', upgraded);
};
