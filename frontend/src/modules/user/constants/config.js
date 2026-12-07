/** App-wide settings that the product team may want to change. */

/** Version of the consent texts shown at sign-up. Bump it when the wording changes. */
export const CONSENT_VERSION = '2026-12-v1';

export const CONSENT_TYPES = {
  TERMS: 'terms',
  HEALTH_DATA: 'healthData',
  NOTIFICATIONS: 'notifications'
};

/** Consent wording. `required` consents are needed to use the app; the rest are optional. */
export const CONSENTS = [
  {
    type: CONSENT_TYPES.TERMS,
    required: true,
    title: 'Terms of Service and Privacy Policy',
    text: 'I agree to the Terms of Service and the Privacy Policy.'
  },
  {
    type: CONSENT_TYPES.HEALTH_DATA,
    required: true,
    title: 'Storing my health information',
    text: 'I agree to Foster Healthcare storing the health information I enter (profile, bookings, records) so the health features work.'
  },
  {
    type: CONSENT_TYPES.NOTIFICATIONS,
    required: false,
    title: 'Notifications',
    text: 'Send me reminders and updates by SMS, email or push notification.'
  }
];

/** Plain-language summary shown on the sign-up form. */
export const DATA_NOTICE = [
  'What we collect: your name, mobile number, date of birth and the health details you choose to add.',
  'Why: to create your account, book consultations, tests and medicines, and show your history.',
  'You can view, change or download your data, and withdraw optional consents, in Settings.'
];

export const LANGUAGES = [
  'English',
  'Hindi',
  'Marathi',
  'Bengali',
  'Tamil',
  'Telugu',
  'Kannada',
  'Gujarati'
];

export const GENDERS = ['Female', 'Male', 'Other', 'Prefer not to say'];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const FAMILY_RELATIONS = ['Child', 'Parent', 'Spouse', 'Sibling', 'Other'];
export const ADDRESS_LABELS = ['Home', 'Work', 'Other'];

export const MAX_EMERGENCY_CONTACTS = 5;

/** OTP rules (the mock server follows the same ones). */
export const OTP = { LENGTH: 6, RESEND_SECONDS: 30, EXPIRY_MINUTES: 5, MAX_ATTEMPTS: 5 };

/** Session rules. The idle limit is enforced by the server; the app also signs out an idle tab. */
export const SESSION = { IDLE_MINUTES: 30, ABSOLUTE_DAYS: 7 };

/** Notification categories and channels shown in Settings → Notifications. */
export const NOTIFICATION_CATEGORIES = [
  { id: 'appointments', label: 'Appointments', hint: 'Confirmations and reminders' },
  { id: 'reports', label: 'Reports', hint: 'When a lab report is ready' },
  { id: 'orders', label: 'Orders', hint: 'Medicine order updates' },
  { id: 'seva', label: 'Seva Healthcare', hint: 'Updates on your assistance requests' },
  { id: 'offers', label: 'Offers', hint: 'Promotions and health tips' }
];
export const NOTIFICATION_CHANNELS = [
  { id: 'inApp', label: 'In-app' },
  { id: 'push', label: 'Push' },
  { id: 'sms', label: 'SMS' },
  { id: 'email', label: 'Email' }
];
export const defaultNotificationPrefs = () =>
  Object.fromEntries(
    NOTIFICATION_CATEGORIES.map((c) => [
      c.id,
      { inApp: true, push: false, sms: false, email: false, ...(c.id === 'offers' ? { inApp: false } : {}) }
    ])
  );

// ---------------------------------------------------------------------------
// Appointments, payments and notifications (Phase 3)
// ---------------------------------------------------------------------------

/** A slot is held for this long while the user pays. */
export const SLOT_HOLD_MINUTES = 10;

/** "Join" opens this long before the slot starts, and stays open until the slot ends. */
export const JOIN_WINDOW_MINUTES = 10;

/** How far ahead the doctor page shows slots. */
export const SLOT_PREVIEW_DAYS = 7;

/**
 * Refund policy applied when a patient cancels. The first rule whose `minHoursBefore` is met applies.
 * Change the numbers here; the booking screens and the mock server both read them.
 */
export const REFUND_POLICY = [
  { minHoursBefore: 2, percent: 100, label: 'Full refund if you cancel at least 2 hours before the start' },
  { minHoursBefore: 0, percent: 0, label: 'No refund if you cancel less than 2 hours before the start' }
];

/** Reminders created before an appointment, in hours. */
export const REMINDER_HOURS = [24, 1];

export const CONSULT_MODES = {
  video: { label: 'Video consultation', short: 'Video', icon: 'videocam' },
  audio: { label: 'Audio consultation', short: 'Audio', icon: 'call' },
  clinic: { label: 'Clinic visit', short: 'Clinic', icon: 'apartment' }
};

export const SYMPTOMS = ['Fever', 'Cough or cold', 'Headache', 'Body ache', 'Stomach pain', 'Chest discomfort', 'Skin problem', 'Follow-up visit'];

export const refundFor = (hoursBefore) => REFUND_POLICY.find((rule) => hoursBefore >= rule.minHoursBefore) ?? REFUND_POLICY[REFUND_POLICY.length - 1];

// ---------------------------------------------------------------------------
// Records, labs and medicines (Phase 4)
// ---------------------------------------------------------------------------

export const RECORD_CATEGORIES = {
  prescription: { label: 'Prescriptions', icon: 'prescriptions' },
  lab_report: { label: 'Lab reports', icon: 'biotech' },
  other: { label: 'Other documents', icon: 'folder_open' }
};

/** What "Other documents" can be. */
export const OTHER_KINDS = {
  discharge: 'Discharge summary',
  scan: 'Scan or imaging',
  bill: 'Bill or receipt',
  vaccination: 'Vaccination record',
  other: 'Other'
};

export const UPLOAD_RULES = {
  maxBytes: 10 * 1024 * 1024,
  types: { 'application/pdf': 'PDF', 'image/jpeg': 'JPG', 'image/png': 'PNG' },
  accept: 'application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png'
};

/** Files up to this size are kept in the demo storage so they can be opened again after a reload. */
export const MOCK_FILE_KEEP_BYTES = 1024 * 1024;

export const SHARE_EXPIRIES = {
  '24h': 'For 24 hours',
  '7d': 'For 7 days',
  appointment_end: 'Until the appointment ends'
};

/** Lab bookings can be cancelled with a full refund this long before the slot. */
export const LAB_REFUND_HOURS = 4;

/** Demo only: how fast the mock lab and pharmacy move an order to its next status. */
export const DEMO_STEP_SECONDS = 20;

export const DELIVERY_FEE = { amount: 40, freeAbove: 500 };
export const GST_INCLUDED_PERCENT = 12;
export const RETURN_WINDOW_DAYS = 7;
