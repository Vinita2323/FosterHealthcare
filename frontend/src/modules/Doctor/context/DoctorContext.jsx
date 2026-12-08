import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { EMPTY_AVAILABILITY, SEED_APPOINTMENTS, SEED_AVAILABILITY, SEED_DOCTORS, SEED_NOTIFICATIONS, SEED_PRESCRIPTIONS, SEED_REPORTS } from '../data/seed';
import { validateAvailability } from '../utils/availability';

/**
 * Front-end only store. Every action here is the seam where a real API call goes later:
 * replace the body of an action with a request and keep the same return shape ({ ok, error }).
 * Data persists in localStorage so the demo survives a refresh. "Reset demo" restores the seed.
 */
const KEY = 'doctor.state.v4';
const SESSION = 'doctor.session';
const MATERIAL = ['qualifications', 'specialty', 'regNo', 'council'];
export const DEMO_OTP = '123456';
/** No SMS provider exists in this front-end build, so a fixed code is accepted. Set to false once real OTP is wired up. */
export const DEMO_MODE = true;

const seed = () => ({
  doctors: SEED_DOCTORS, appointments: SEED_APPOINTMENTS, prescriptions: SEED_PRESCRIPTIONS, availability: SEED_AVAILABILITY,
  notifications: SEED_NOTIFICATIONS, reports: SEED_REPORTS, audit: []
});
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { return seed(); } };

const Ctx = createContext(null);
export const useDoctor = () => useContext(Ctx);
let uid = 0;
const nid = (p) => `${p}_${Date.now().toString(36)}${(uid += 1)}`;

export const DoctorProvider = ({ children }) => {
  const [db, setDb] = useState(load);
  const [sessionId, setSessionId] = useState(() => localStorage.getItem(SESSION) || '');
  const [toast, setToast] = useState(null);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(db)); }, [db]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); } return undefined; }, [toast]);

  const doctor = db.doctors.find((d) => d.id === sessionId) || null;
  const approved = doctor?.status === 'approved';
  const mine = (list) => list.filter((x) => x.doctorId === doctor?.id);
  const notify = (d, icon, title, body) => ({ ...d, notifications: [{ id: nid('n'), doctorId: doctor.id, icon, title, body, at: Date.now(), read: false }, ...d.notifications] });
  const say = useCallback((msg, tone = 'ok') => setToast({ msg, tone, k: Date.now() }), []);

  const api = useMemo(() => ({
    // ── auth ────────────────────────────────────────────────
    login(phone, otp, signup = null) {
      if (otp !== DEMO_OTP) return { ok: false, error: 'That code is not correct. Check the SMS and try again.' };
      let found = db.doctors.find((d) => d.phone === phone);
      if (signup) {
        if (found) return { ok: false, error: 'This number already has an account. Please sign in.' };
        found = {
          id: nid('doc'), name: signup.name, phone, email: signup.email, status: 'draft', reviewNote: '', consentAt: Date.now(),
          profile: { qualifications: '', specialty: signup.specialty, regNo: signup.regNo, council: signup.council, experience: '', languages: [], hospital: '', bio: '', modes: ['video'], fee: '' }, documents: []
        };
        setDb((d) => ({ ...d, doctors: [...d.doctors, found], availability: { ...d.availability, [found.id]: EMPTY_AVAILABILITY() } }));
      } else if (!found) {
        return { ok: false, error: 'No account found for this number. Please sign up first.' };
      }
      localStorage.setItem(SESSION, found.id);
      setSessionId(found.id);
      return { ok: true, doctor: found };
    },
    regTaken(regNo, council) { return db.doctors.some((d) => d.profile.regNo.trim().toLowerCase() === regNo.trim().toLowerCase() && d.profile.council === council); },
    exists(phone) { return db.doctors.some((d) => d.phone === phone); },
    logout() { localStorage.removeItem(SESSION); setSessionId(''); },
    resetDemo() { localStorage.removeItem(KEY); localStorage.removeItem(SESSION); setSessionId(''); setDb(seed()); },

    // ── onboarding & profile ────────────────────────────────
    saveDraft(patch) {
      setDb((d) => ({ ...d, doctors: d.doctors.map((x) => (x.id === doctor.id ? { ...x, ...patch, profile: { ...x.profile, ...(patch.profile || {}) } } : x)) }));
    },
    submitApplication() {
      setDb((d) => notify({ ...d, doctors: d.doctors.map((x) => (x.id === doctor.id ? { ...x, status: 'submitted', reviewNote: '' } : x)), audit: [...d.audit, { at: Date.now(), who: doctor.name, what: 'Application submitted' }] }, 'upload_file', 'Application submitted', 'Our team will review your registration and documents.'));
    },
    /** Returns { rereview } so the UI can warn before saving. */
    saveProfile(profile) {
      const rereview = approved && MATERIAL.some((k) => String(profile[k] ?? '') !== String(doctor.profile[k] ?? ''));
      setDb((d) => {
        const next = { ...d, doctors: d.doctors.map((x) => (x.id === doctor.id ? { ...x, profile: { ...x.profile, ...profile }, status: rereview ? 'under_review' : x.status } : x)) };
        return rereview ? notify(next, 'manage_search', 'Profile sent for re-review', 'You changed a credential, so consultations are paused until it is re-checked.') : next;
      });
      return { rereview };
    },
    /** Demo control – stands in for the admin reviewer, which is out of scope for this front-end module. */
    demoSetStatus(status, note = '') {
      setDb((d) => ({ ...d, doctors: d.doctors.map((x) => (x.id === doctor.id ? { ...x, status, reviewNote: note } : x)), audit: [...d.audit, { at: Date.now(), who: 'Demo reviewer', what: `Status set to ${status}`, note }] }));
    },

    // ── appointments ────────────────────────────────────────
    decide(id, decision, reason = '') {
      if (!approved) return { ok: false, error: 'Your profile must be approved first.' };
      if (decision === 'decline' && reason.trim().length < 3) return { ok: false, error: 'Please give a short reason for declining.' };
      setDb((d) => notify({ ...d, appointments: d.appointments.map((a) => (a.id === id ? { ...a, status: decision === 'accept' ? 'confirmed' : 'cancelled', declineReason: reason } : a)) }, decision === 'accept' ? 'event_available' : 'event_busy', decision === 'accept' ? 'Booking accepted' : 'Booking declined', decision === 'accept' ? 'The patient has been told their booking is confirmed.' : `The patient will be told: "${reason}"`));
      return { ok: true };
    },
    completeAppointment(id) { setDb((d) => ({ ...d, appointments: d.appointments.map((a) => (a.id === id ? { ...a, status: 'completed' } : a)) })); },
    setFollowUp(id, followUp) {
      setDb((d) => notify({ ...d, appointments: d.appointments.map((a) => (a.id === id ? { ...a, followUp } : a)) }, 'update', 'Follow-up scheduled', `Follow-up on ${followUp.date} was shared with the patient.`));
    },

    // ── prescriptions (versioned, never overwritten) ─────────
    issueRx(apptId, data) {
      if (!approved) return { ok: false, error: 'Only approved doctors can issue prescriptions.' };
      const a = db.appointments.find((x) => x.id === apptId);
      const id = nid('rx');
      const rx = { id, apptId, doctorId: doctor.id, patientName: a.patient.name, versions: [{ v: 1, at: Date.now(), reason: 'First issue', ...data }] };
      setDb((d) => notify({ ...d, prescriptions: [rx, ...d.prescriptions], appointments: d.appointments.map((x) => (x.id === apptId ? { ...x, rxId: id, status: x.status === 'confirmed' ? 'completed' : x.status } : x)) }, 'prescriptions', 'Prescription issued', `${a.patient.name} can now see it in their records.`));
      return { ok: true, id };
    },
    amendRx(rxId, data, reason) {
      if (reason.trim().length < 3) return { ok: false, error: 'An amendment needs a reason.' };
      setDb((d) => ({ ...d, prescriptions: d.prescriptions.map((r) => (r.id === rxId ? { ...r, versions: [...r.versions, { v: r.versions.length + 1, at: Date.now(), reason, ...data }] } : r)) }));
      return { ok: true };
    },

    // ── availability ────────────────────────────────────────
    saveAvailability(next) {
      if (!approved) return { ok: false, error: 'Slots can be opened once your profile is approved.' };
      const error = validateAvailability(next, mine(db.appointments));
      if (error) return { ok: false, error };
      setDb((d) => ({ ...d, availability: { ...d.availability, [doctor.id]: next } }));
      return { ok: true };
    },

    // ── notifications / support ─────────────────────────────
    markRead(id) { setDb((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })); },
    markAllRead() { setDb((d) => ({ ...d, notifications: d.notifications.map((n) => (n.doctorId === doctor.id ? { ...n, read: true } : n)) })); },
    addReport(r) { setDb((d) => ({ ...d, reports: [{ id: nid('rep'), doctorId: doctor.id, at: Date.now(), ...r }, ...d.reports] })); }
  }), [db, doctor, approved]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    doctor, approved, say, toast, ...api,
    appointments: doctor ? mine(db.appointments) : [],
    prescriptions: doctor ? mine(db.prescriptions) : [],
    notifications: doctor ? mine(db.notifications) : [],
    reports: doctor ? mine(db.reports) : [],
    audit: db.audit,
    availability: doctor ? db.availability[doctor.id] || EMPTY_AVAILABILITY() : null,
    allDoctors: db.doctors
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};
