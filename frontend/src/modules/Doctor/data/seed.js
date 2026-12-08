import { iso, addDays } from '../utils/time';

const now = new Date();
const rounded = new Date(now.getTime() - (now.getMinutes() % 5) * 60000);
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const today = iso(now);
const day = (n) => iso(addDays(now, n));
// A consultation that is inside its window right now, and one a little later.
const nowSlot = hhmm(rounded);
const laterSlot = hhmm(new Date(rounded.getTime() + 90 * 60000));

const week = (on = ['mon', 'tue', 'wed', 'thu', 'fri']) =>
  Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, { on: on.includes(d), start: '10:00', end: '17:00' }]));

export const SEED_DOCTORS = [
  {
    id: 'doc_meenakshi', name: 'Dr. Meenakshi Rao', phone: '9000000001', status: 'approved', reviewNote: '', isSample: true,
    profile: { qualifications: 'MBBS, MD (General Medicine)', specialty: 'General Medicine', regNo: 'MP-48213', council: 'Madhya Pradesh Medical Council', experience: 12, languages: ['English', 'Hindi'], hospital: 'Foster Care Clinic, Indore', bio: 'Family physician focused on preventive care, diabetes and hypertension.', modes: ['video', 'audio', 'chat'], fee: 600 },
    documents: [{ name: 'registration-certificate.pdf', size: 412000 }, { name: 'mbbs-degree.pdf', size: 880000 }]
  },
  {
    id: 'doc_arjun', name: 'Dr. Arjun Menon', phone: '9000000002', status: 'under_review', reviewNote: '', isSample: true,
    profile: { qualifications: 'MBBS, DNB (Paediatrics)', specialty: 'Paediatrics', regNo: 'KL-30977', council: 'Kerala Medical Council', experience: 7, languages: ['English', 'Malayalam'], hospital: 'Little Steps Children Clinic', bio: '', modes: ['video'], fee: 500 },
    documents: [{ name: 'registration-certificate.pdf', size: 398000 }]
  },
  {
    id: 'doc_sana', name: 'Dr. Sana Qureshi', phone: '9000000003', status: 'rejected', reviewNote: 'The registration number could not be matched with the council register. Please upload a clearer certificate and resubmit.', isSample: true,
    profile: { qualifications: 'MBBS', specialty: 'Dermatology', regNo: 'DL-11002', council: 'Delhi Medical Council', experience: 3, languages: ['English', 'Hindi', 'Urdu'], hospital: '', bio: '', modes: ['chat'], fee: 400 },
    documents: [{ name: 'certificate-blurry.jpg', size: 150000 }]
  }
];

export const SEED_AVAILABILITY = {
  doc_meenakshi: { duration: 20, buffer: 5, days: week(), breaks: [{ id: 'b1', start: '13:00', end: '14:00' }], leaves: [{ id: 'l1', date: day(12), reason: 'Conference' }] },
  doc_arjun: { duration: 20, buffer: 0, days: week(), breaks: [], leaves: [] },
  doc_sana: { duration: 15, buffer: 0, days: week(['mon', 'wed']), breaks: [], leaves: [] }
};

const shared = (...titles) => titles.map((t, i) => ({ id: `r${i}${t.length}`, title: t.split('|')[0], type: t.split('|')[1] }));

const A = (id, patient, date, time, mode, status, extra = {}) => ({
  id, doctorId: 'doc_meenakshi', patient, date, time, mode, status, reason: '', fee: 600, sponsored: false, sharedRecords: [], followUp: null, declineReason: '', isSample: true, ...extra
});

export const SEED_APPOINTMENTS = [
  A('apt_1001', { name: 'Nancy Verma', age: 34, gender: 'Female' }, today, nowSlot, 'video', 'confirmed', { reason: 'Recurring headaches for two weeks, worse in the evening.', sharedRecords: shared('Blood pressure log|Document', 'CBC report, Nov 2026|Lab report') }),
  A('apt_1002', { name: 'Rohan Patel', age: 52, gender: 'Male' }, today, laterSlot, 'audio', 'requested', { reason: 'Follow-up for diabetes medicines.', sharedRecords: shared('HbA1c report|Lab report') }),
  A('apt_1003', { name: 'Imran Sheikh', age: 8, gender: 'Male' }, day(1), '11:00', 'video', 'confirmed', { reason: 'Fever and sore throat since yesterday.' }),
  A('apt_1004', { name: 'Lakshmi Iyer', age: 61, gender: 'Female' }, day(2), '15:20', 'chat', 'requested', { reason: 'Knee pain while climbing stairs.', sharedRecords: shared('Knee X-ray|Scan') }),
  A('apt_1005', { name: 'Free OPD · Asha Bai', age: 45, gender: 'Female' }, day(3), '10:40', 'audio', 'confirmed', { reason: 'General check-up (sponsored consultation).', sponsored: true, fee: 0 }),
  A('apt_0990', { name: 'Vikram Joshi', age: 41, gender: 'Male' }, day(-2), '10:20', 'video', 'completed', { reason: 'Acidity and bloating.', sharedRecords: shared('Endoscopy summary|Document'), rxId: 'rx_1' }),
  A('apt_0988', { name: 'Pooja Nair', age: 29, gender: 'Female' }, day(-5), '12:00', 'video', 'completed', { reason: 'Thyroid review.', sharedRecords: shared('TSH report|Lab report'), followUp: { date: day(3), instructions: 'Repeat TSH test one week before the visit. Take the tablet on an empty stomach.' } }),
  A('apt_0985', { name: 'Free OPD · Ramesh Kumar', age: 58, gender: 'Male' }, day(-9), '10:00', 'audio', 'completed', { reason: 'Blood pressure check (sponsored).', sponsored: true, fee: 0 }),
  // Dr. Arjun (under review): shown locked, but with realistic bookings so every screen has something to read.
  ...[
    ['apt_2001', { name: 'Aarav Mehta', age: 6, gender: 'Male' }, day(1), '10:00', 'video', 'requested', { reason: 'Recurring cough at night.' }],
    ['apt_2002', { name: 'Ishita Bansal', age: 3, gender: 'Female' }, today, '10:20', 'video', 'confirmed', { reason: 'Fever for two days, taking fluids well.', sharedRecords: shared('Vaccination card|Document') }],
    ['apt_2003', { name: 'Kabir Singh', age: 9, gender: 'Male' }, today, '11:40', 'audio', 'requested', { reason: 'Stomach ache after meals.' }],
    ['apt_2004', { name: 'Anaya Gupta', age: 1, gender: 'Female' }, day(2), '12:00', 'video', 'confirmed', { reason: 'Routine growth check and feeding advice.' }],
    ['apt_2005', { name: 'Myra Kapoor', age: 5, gender: 'Female' }, day(-3), '11:00', 'video', 'completed', { reason: 'Skin rash on arms.', followUp: { date: day(4), instructions: 'Apply the cream twice daily. Come back if the rash spreads.' } }],
    ['apt_2006', { name: 'Reyansh Das', age: 7, gender: 'Male' }, day(-6), '15:00', 'audio', 'cancelled', { reason: 'Ear pain.' }]
  ].map(([id, patient, date, time, mode, status, extra]) => ({ ...A(id, patient, date, time, mode, status, extra), doctorId: 'doc_arjun', fee: 500 })),
  // Dr. Sana (rejected): a couple of bookings so her screens are not blank either.
  ...[
    ['apt_3001', { name: 'Neha Arora', age: 26, gender: 'Female' }, day(1), '10:30', 'chat', 'requested', { reason: 'Acne that keeps coming back.' }],
    ['apt_3002', { name: 'Farhan Ali', age: 31, gender: 'Male' }, day(-4), '12:15', 'chat', 'completed', { reason: 'Dandruff and itchy scalp.' }]
  ].map(([id, patient, date, time, mode, status, extra]) => ({ ...A(id, patient, date, time, mode, status, extra), doctorId: 'doc_sana', fee: 400 })),
  A('apt_0979', { name: 'Sunita Rao', age: 37, gender: 'Female' }, day(-3), '16:00', 'audio', 'cancelled', { reason: 'Seasonal allergy.' }),
  A('apt_0975', { name: 'Deepak Chawla', age: 49, gender: 'Male' }, day(-4), '14:20', 'video', 'missed', { reason: 'Chest discomfort review.' })
];

export const SEED_PRESCRIPTIONS = [
  {
    id: 'rx_1', apptId: 'apt_0990', doctorId: 'doc_meenakshi', patientName: 'Vikram Joshi',
    versions: [
      { v: 1, at: Date.now() - 2 * 86400000, reason: 'First issue', diagnosis: 'Gastritis', medicines: [{ name: 'Pantoprazole 40 mg', dosage: '1 tablet', route: 'Oral', frequency: 'Once daily, before breakfast', duration: '14 days', notes: '' }], advice: 'Avoid spicy food. Small, frequent meals.', tests: '' },
      { v: 2, at: Date.now() - 86400000, reason: 'Added antacid after patient call', diagnosis: 'Gastritis', medicines: [{ name: 'Pantoprazole 40 mg', dosage: '1 tablet', route: 'Oral', frequency: 'Once daily, before breakfast', duration: '14 days', notes: '' }, { name: 'Antacid syrup', dosage: '10 ml', route: 'Oral', frequency: 'After meals if needed', duration: '7 days', notes: 'Maximum 3 times a day' }], advice: 'Avoid spicy food. Small, frequent meals.', tests: '' }
    ]
  }
];

export const SEED_NOTIFICATIONS_BASE = [
  { id: 'n1', doctorId: 'doc_meenakshi', icon: 'event_available', title: 'New booking request', body: 'Rohan Patel requested an audio consultation today.', at: Date.now() - 3600000, read: false },
  { id: 'n2', doctorId: 'doc_meenakshi', icon: 'event_busy', title: 'Appointment cancelled', body: 'Sunita Rao cancelled her appointment.', at: Date.now() - 86400000 * 3, read: true },
  { id: 'n3', doctorId: 'doc_meenakshi', icon: 'verified', title: 'Profile approved', body: 'Your registration was verified. Consultations are now unlocked.', at: Date.now() - 86400000 * 20, read: true }
];

export const SEED_NOTIFICATIONS_EXTRA = [
  { id: 'n4', doctorId: 'doc_arjun', icon: 'manage_search', title: 'Application under review', body: 'We are checking your registration. Consultations unlock after approval.', at: Date.now() - 7200000, read: false },
  { id: 'n5', doctorId: 'doc_sana', icon: 'cancel', title: 'Application not approved', body: 'Please upload a clearer registration certificate and resubmit.', at: Date.now() - 86400000, read: false }
];

export const SEED_REPORTS = [
  { id: 'rep_1', doctorId: 'doc_meenakshi', at: Date.now() - 5 * 86400000, kind: 'technical', subject: 'Video was blurry on a call', details: 'The patient video froze twice during a consultation on mobile data. Audio stayed clear.' }
];

export const SEED_PATIENT_NOTES = {};
export const EMPTY_AVAILABILITY = () => ({ duration: 20, buffer: 5, days: week(), breaks: [], leaves: [] });

export const SEED_NOTIFICATIONS = [...SEED_NOTIFICATIONS_BASE, ...SEED_NOTIFICATIONS_EXTRA];
