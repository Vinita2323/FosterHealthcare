/**
 * The patient app's API. Screens and hooks call these functions only — never
 * mock data or fetch directly — so switching to the real backend needs no UI changes.
 * Endpoint details: ./CONTRACT.md
 */
import { request, API_ADAPTER, onSessionEnded } from './client';
import { getToken, setToken, clearToken } from './tokenStore';

export { ApiError, errorMessage } from './errors';
export { API_ADAPTER, onSessionEnded };

/** Random key that lets the server spot a repeated submit (double tap, retry). */
export const newIdempotencyKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

export const authApi = {
  hasToken: () => !!getToken(),

  /** Password sign-in. */
  async login({ identifier, password }) {
    const { token, user } = await request('POST', '/auth/login', { identifier, password });
    setToken(token);
    return user;
  },

  /**
   * Sends a one-time code to a mobile number.
   * purpose: 'login' | 'register' | 'reset'.
   * Returns { resendInSec, expiresInSec }. The mock also returns { testCode, testCodeLabel } (never the real backend).
   */
  requestOtp: ({ phone, purpose }) => request('POST', '/auth/otp', { phone, purpose }),

  async loginWithOtp({ phone, otp }) {
    const { token, user } = await request('POST', '/auth/login-otp', { phone, otp });
    setToken(token);
    return user;
  },

  /** { name, phone, otp, dob, gender?, email?, language?, password?, consents: { terms, healthData, notifications } } */
  async register(details) {
    const { token, user } = await request('POST', '/auth/register', details);
    setToken(token);
    return user;
  },

  resetPassword: ({ phone, otp, newPassword }) => request('POST', '/auth/reset-password', { phone, otp, newPassword }),

  async me() {
    const { user } = await request('GET', '/auth/me');
    return user;
  },

  /** Tells the server the user is still active (restarts the idle timer). */
  keepalive: () => request('POST', '/auth/keepalive'),

  async logout() {
    try {
      await request('POST', '/auth/logout');
    } finally {
      clearToken();
    }
  },

  /** Forget the token locally (e.g. after the server says it has expired). */
  forgetSession: clearToken
};

export const profileApi = {
  get: () => request('GET', '/me/profile'),
  /** Any of: name, email, dob, gender, bloodGroup, language, abhaNumber (entered by the user, never verified), insurance ({provider, policyNumber} or null). Returns the updated account. */
  async update(changes) {
    const { user } = await request('PATCH', '/me/profile', changes);
    return user;
  },
  activity: () => request('GET', '/me/profile/activity'),
  requestPhoneOtp: (phone) => request('POST', '/me/phone/otp', { phone }),
  async verifyPhone({ phone, otp }) {
    const { user } = await request('POST', '/me/phone/verify', { phone, otp });
    return user;
  }
};

export const addressesApi = {
  list: () => request('GET', '/me/addresses'),
  /** { label: 'Home'|'Work'|'Other', line, pincode, isDefault? } */
  create: (address) => request('POST', '/me/addresses', address),
  update: (id, changes) => request('PATCH', `/me/addresses/${encodeURIComponent(id)}`, changes),
  remove: (id) => request('DELETE', `/me/addresses/${encodeURIComponent(id)}`)
};

export const emergencyContactsApi = {
  list: () => request('GET', '/me/emergency-contacts'),
  /** { name, relation, phone } */
  create: (contact) => request('POST', '/me/emergency-contacts', contact),
  /** Any of name, relation, phone, priority (1 = called first). */
  update: (id, changes) => request('PATCH', `/me/emergency-contacts/${encodeURIComponent(id)}`, changes),
  remove: (id) => request('DELETE', `/me/emergency-contacts/${encodeURIComponent(id)}`)
};

export const familyApi = {
  list: () => request('GET', '/me/family'),
  get: (id) => request('GET', `/me/family/${encodeURIComponent(id)}`),
  /** { name, relation, dob, gender?, manageMode?, declaration: true } — the declaration is required. */
  create: (member) => request('POST', '/me/family', member),
  update: (id, changes) => request('PATCH', `/me/family/${encodeURIComponent(id)}`, changes),
  remove: (id) => request('DELETE', `/me/family/${encodeURIComponent(id)}`)
};

export const privacyApi = {
  consents: () => request('GET', '/me/consents'),
  setConsent: (type, granted) => request('PUT', `/me/consents/${encodeURIComponent(type)}`, { granted }),
  notificationPrefs: () => request('GET', '/me/notification-preferences'),
  saveNotificationPrefs: (prefs) => request('PUT', '/me/notification-preferences', { prefs }),
  account: () => request('GET', '/me/account'),
  requestDeletion: () => request('POST', '/me/account/deletion'),
  cancelDeletion: () => request('DELETE', '/me/account/deletion'),
  exportData: () => request('GET', '/me/export')
};

export const doctorsApi = {
  specialties: () => request('GET', '/doctors/specialties'),
  /** Each doctor includes nextAvailable: { date, time } or null. */
  list: () => request('GET', '/doctors'),
  get: (doctorId) => request('GET', `/doctors/${encodeURIComponent(doctorId)}`),
  /** Slots per day: [{ date, slots: [{ time, available }] }] for `days` days from `from` (YYYY-MM-DD). */
  getAvailability: (doctorId, { from, days } = {}) => {
    const query = new URLSearchParams();
    if (from) query.set('from', from);
    if (days) query.set('days', String(days));
    return request('GET', `/doctors/${encodeURIComponent(doctorId)}/availability?${query}`);
  }
};

export const appointmentsApi = {
  list: () => request('GET', '/appointments'),
  get: (id) => request('GET', `/appointments/${encodeURIComponent(id)}`),
  /**
   * Starts a booking. { doctorId, memberId, date: 'YYYY-MM-DD', time: '05:00 PM', mode: 'video'|'audio'|'clinic',
   * reason, symptoms?, teleConsent (video/audio), idempotencyKey }.
   * A paid doctor's slot is held for 10 minutes (status pending_payment); a free sponsored slot is confirmed at once.
   */
  create: (booking) => request('POST', '/appointments', booking),
  /** What cancelling would do: { canCancel, refundAmount, percent, rule, ... } */
  cancelPreview: (id) => request('GET', `/appointments/${encodeURIComponent(id)}/cancel-preview`),
  cancel: (id, reason) => request('POST', `/appointments/${encodeURIComponent(id)}/cancel`, { reason }),
  reschedule: (id, { date, time }) => request('POST', `/appointments/${encodeURIComponent(id)}/reschedule`, { date, time })
};

/** Test payments only. A real gateway plugs in behind these three calls. */
export const paymentsApi = {
  list: () => request('GET', '/payments'),
  getStatus: (id) => request('GET', `/payments/${encodeURIComponent(id)}`),
  /** { purpose: 'appointment', refId } */
  createOrder: (order) => request('POST', '/payments', order),
  /** outcome (test checkout only): 'success' | 'failure' | 'pending' */
  confirm: (id, outcome) => request('POST', `/payments/${encodeURIComponent(id)}/confirm`, { outcome })
};

export const notificationsApi = {
  list: () => request('GET', '/notifications'),
  markRead: (id) => request('POST', `/notifications/${encodeURIComponent(id)}/read`),
  markAllRead: () => request('POST', '/notifications/read-all')
};

/** Server side of a consultation. The room itself is in ../consultations/. */
export const consultationsApi = {
  createSession: (appointmentId) => request('POST', `/consultations/${encodeURIComponent(appointmentId)}/session`),
  end: (appointmentId, { connected }) => request('POST', `/consultations/${encodeURIComponent(appointmentId)}/end`, { connected })
};

export const prescriptionsApi = {
  list: (appointmentId) => request('GET', `/prescriptions${appointmentId ? `?appointmentId=${encodeURIComponent(appointmentId)}` : ''}`)
};

const enc = encodeURIComponent;
const qs = (params) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && q.set(k, String(v)));
  const text = q.toString();
  return text ? `?${text}` : '';
};

export const labsApi = {
  /** { items: [test or package], categories, provider } — items have specimen, preparation, turnaround, price, requiresRx. */
  catalogue: () => request('GET', '/labs/catalogue'),
  /** { homeAvailable } for a 6-digit pincode */
  serviceability: (pincode) => request('GET', `/labs/serviceability${qs({ pincode })}`),
  /** [{ date, windows: [{ window, available }] }] */
  slots: ({ mode, days } = {}) => request('GET', `/labs/slots${qs({ mode, days })}`),
  listBookings: () => request('GET', '/lab-bookings'),
  getBooking: (id) => request('GET', `/lab-bookings/${enc(id)}`),
  /**
   * { items: [{ id }], memberId, mode: 'home'|'centre', branchId?, address?, pincode?, instructions?,
   *   date, window, prescriptionRecordId?, idempotencyKey }
   */
  createBooking: (booking) => request('POST', '/lab-bookings', booking),
  cancelPreview: (id) => request('GET', `/lab-bookings/${enc(id)}/cancel-preview`),
  cancel: (id, reason) => request('POST', `/lab-bookings/${enc(id)}/cancel`, { reason })
};

export const pharmacyApi = {
  products: () => request('GET', '/pharmacy/products'),
  /** Pharmacies with price and stock for the given product ids. */
  pharmacies: (productIds = []) => request('GET', `/pharmacy/pharmacies${qs({ productIds: productIds.join(',') })}`)
};

export const ordersApi = {
  list: () => request('GET', '/orders'),
  get: (orderId) => request('GET', `/orders/${enc(orderId)}`),
  /**
   * { items: [{ productId, qty }], pharmacyId, fulfilment: 'delivery'|'pickup', address?, memberId,
   *   prescriptionRecordId? (required when any item needs a prescription), idempotencyKey }
   */
  create: (order) => request('POST', '/orders', order),
  /** Approve or decline a substitute the pharmacy proposed. */
  decideProposal: (orderId, decision) => request('POST', `/orders/${enc(orderId)}/proposal`, { decision }),
  cancel: (orderId, reason) => request('POST', `/orders/${enc(orderId)}/cancel`, { reason }),
  requestReturn: (orderId, reason) => request('POST', `/orders/${enc(orderId)}/return`, { reason }),
  invoice: (orderId) => request('GET', `/orders/${enc(orderId)}/invoice`)
};

export const recordsApi = {
  /** Filters: memberId ('all' for everyone), category, from, to (YYYY-MM-DD), q (title). */
  list: (filters = {}) => request('GET', `/records${qs(filters)}`),
  get: (id) => request('GET', `/records/${enc(id)}`),
  /** { memberId, title, category, kind?, date, file: { name, mime, size, dataUrl? } } */
  upload: (record) => request('POST', '/records', record),
  remove: (id) => request('DELETE', `/records/${enc(id)}`),
  /** The file or structured content. Logged as a view, or as a download when { download: true }. */
  file: (id, { download = false } = {}) => request('POST', `/records/${enc(id)}/file`, { download }),
  /** Records that the detail page was opened. */
  logView: (id) => request('POST', `/records/${enc(id)}/view`),
  access: (id) => request('GET', `/records/${enc(id)}/access`)
};

export const sharesApi = {
  list: () => request('GET', '/shares'),
  /** { recordIds, appointmentId, purpose, expiry: '24h'|'7d'|'appointment_end' } */
  create: (share) => request('POST', '/shares', share),
  revoke: (id) => request('POST', `/shares/${enc(id)}/revoke`),
  /** Test only: what the provider would see. Fails with share_revoked / share_expired. */
  providerView: (id) => request('GET', `/shares/${enc(id)}/provider-view`)
};

export const hospitalsApi = {
  /** { q, specialty, service: 'opd'|'emergency'|'imaging'|'inpatient', type: 'government'|'private', emergency, lat, lng } */
  list: (filters = {}) => request('GET', `/hospitals${qs(filters)}`),
  get: (id) => request('GET', `/hospitals/${enc(id)}`),
  reportOutdated: (id, note) => request('POST', `/hospitals/${enc(id)}/report`, { note })
};

export const sevaApi = {
  programmes: () => request('GET', '/seva/programmes'),
  listCases: () => request('GET', '/seva/cases'),
  getCase: (id) => request('GET', `/seva/cases/${enc(id)}`),
  /** { programId, memberId, fields: {}, documents: [{ id, name, size }] } */
  createCase: (body) => request('POST', '/seva/cases', body),
  addDocuments: (id, documents) => request('POST', `/seva/cases/${enc(id)}/documents`, { documents }),
  reconsider: (id, reason) => request('POST', `/seva/cases/${enc(id)}/reconsider`, { reason })
};

export const emergencyApi = {
  partners: () => request('GET', '/emergency/partners'),
  /** { contactIds, location: { text, lat, lng } } → { message, deliveries: [{ contactId, name, status, note }] } */
  alertContacts: (body) => request('POST', '/emergency/alerts', body),
  listAlerts: () => request('GET', '/emergency/alerts'),
  /** { partnerId, location, callback, notes? } — only partners with live dispatch */
  createRequest: (body) => request('POST', '/emergency/requests', body),
  listRequests: () => request('GET', '/emergency/requests'),
  getRequest: (id) => request('GET', `/emergency/requests/${enc(id)}`),
  closeRequest: (id) => request('POST', `/emergency/requests/${enc(id)}/close`)
};

export const contentApi = { list: () => request('GET', '/content') };
