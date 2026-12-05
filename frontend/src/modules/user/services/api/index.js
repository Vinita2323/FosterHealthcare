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
  /** Any of: name, email, dob, gender, bloodGroup, language, insurance ({provider, policyNumber} or null). Returns the updated account. */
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
  list: () => request('GET', '/doctors'),
  get: (doctorId) => request('GET', `/doctors/${encodeURIComponent(doctorId)}`)
};

export const appointmentsApi = {
  list: () => request('GET', '/appointments'),
  /** { doctorId, memberId, date: 'YYYY-MM-DD', time: '05:00 PM', mode: 'video'|'clinic', idempotencyKey } */
  create: (booking) => request('POST', '/appointments', booking)
};

export const labsApi = {
  catalogue: () => request('GET', '/labs/catalogue'),
  listBookings: () => request('GET', '/lab-bookings'),
  /** { packageId, memberId, dateSlot, mode: 'home'|'lab', address, idempotencyKey } */
  createBooking: (booking) => request('POST', '/lab-bookings', booking)
};

export const pharmacyApi = {
  products: () => request('GET', '/pharmacy/products')
};

export const ordersApi = {
  list: () => request('GET', '/orders'),
  get: (orderId) => request('GET', `/orders/${encodeURIComponent(orderId)}`),
  /** { items: [{ productId, qty }], address, memberId, idempotencyKey } */
  create: (order) => request('POST', '/orders', order)
};
