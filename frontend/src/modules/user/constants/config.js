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
    text: 'I agree to CuraHealth storing the health information I enter (profile, bookings, records) so the health features work.'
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
