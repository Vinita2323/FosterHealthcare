/**
 * In-browser mock server.
 *
 * Behaves like the real backend described in ../CONTRACT.md: it checks the access
 * token, validates every request, owns prices and IDs, and refuses bookings for a
 * slot that is already taken. Data is kept in localStorage (see ./db.js).
 *
 * It is NOT secure — anything in the browser can be read or changed — and exists
 * only until the real backend is connected (VITE_API_ADAPTER=http).
 *
 * To test how screens handle failures, set a failure rate in the browser console:
 *   localStorage.setItem('curahealth:v1:mock:failureRate', '0.3')   // 30% of requests fail
 */
import { sharedTable } from './db';
import { fail, clone } from './helpers';
import { ensureUserData, resolveSession } from './accounts';
import { auth, me, family, privacy } from './identity';
import { doctors, appointments, payments, notifications, consultations, prescriptions, upgradeAppointments } from './care';
import { releaseExpiredHolds } from './schedule';
import { records, shares } from './records';
import { labs, pharmacy, orders } from './commerce';
import { hospitals, seva, emergency, content } from './civic';

const delay = () => new Promise((resolve) => setTimeout(resolve, 250 + Math.random() * 350));

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

const PUBLIC = { auth: false };

const ROUTES = [
  ['POST', '/auth/otp', auth.requestOtp, PUBLIC],
  ['POST', '/auth/register', auth.register, PUBLIC],
  ['POST', '/auth/login', auth.login, PUBLIC],
  ['POST', '/auth/login-otp', auth.loginWithOtp, PUBLIC],
  ['POST', '/auth/reset-password', auth.resetPassword, PUBLIC],
  ['POST', '/auth/logout', auth.logout, PUBLIC],
  ['GET', '/auth/me', auth.me],
  ['POST', '/auth/keepalive', auth.keepalive],
  ['GET', '/me/profile', me.profile],
  ['PATCH', '/me/profile', me.updateProfile],
  ['GET', '/me/profile/activity', me.activity],
  ['POST', '/me/phone/otp', me.phoneOtp],
  ['POST', '/me/phone/verify', me.phoneVerify],
  ['GET', '/me/addresses', me.addresses],
  ['POST', '/me/addresses', me.addAddress],
  ['PATCH', '/me/addresses/:id', me.updateAddress],
  ['DELETE', '/me/addresses/:id', me.deleteAddress],
  ['GET', '/me/emergency-contacts', me.emergencyContacts],
  ['POST', '/me/emergency-contacts', me.addEmergencyContact],
  ['PATCH', '/me/emergency-contacts/:id', me.updateEmergencyContact],
  ['DELETE', '/me/emergency-contacts/:id', me.deleteEmergencyContact],
  ['GET', '/me/family', family.list],
  ['POST', '/me/family', family.add],
  ['GET', '/me/family/:id', family.get],
  ['PATCH', '/me/family/:id', family.update],
  ['DELETE', '/me/family/:id', family.remove],
  ['GET', '/me/consents', privacy.consents],
  ['PUT', '/me/consents/:type', privacy.setConsent],
  ['GET', '/me/notification-preferences', privacy.notificationPrefs],
  ['PUT', '/me/notification-preferences', privacy.setNotificationPrefs],
  ['GET', '/me/account', privacy.account],
  ['POST', '/me/account/deletion', privacy.requestDeletion],
  ['DELETE', '/me/account/deletion', privacy.cancelDeletion],
  ['GET', '/me/export', privacy.exportData],
  ['GET', '/doctors/specialties', doctors.specialties, PUBLIC],
  ['GET', '/doctors', doctors.list, PUBLIC],
  ['GET', '/doctors/:id', doctors.get, PUBLIC],
  ['GET', '/doctors/:id/availability', doctors.availability, PUBLIC],
  ['GET', '/appointments', appointments.list],
  ['POST', '/appointments', appointments.create],
  ['GET', '/appointments/:id', appointments.get],
  ['GET', '/appointments/:id/cancel-preview', appointments.cancelPreview],
  ['POST', '/appointments/:id/cancel', appointments.cancel],
  ['POST', '/appointments/:id/reschedule', appointments.reschedule],
  ['GET', '/payments', payments.list],
  ['POST', '/payments', payments.createOrder],
  ['GET', '/payments/:id', payments.get],
  ['POST', '/payments/:id/confirm', payments.confirm],
  ['GET', '/notifications', notifications.list],
  ['POST', '/notifications/read-all', notifications.markAllRead],
  ['POST', '/notifications/:id/read', notifications.markRead],
  ['POST', '/consultations/:id/session', consultations.createSession],
  ['POST', '/consultations/:id/end', consultations.end],
  ['GET', '/prescriptions', prescriptions.list],
  ['GET', '/labs/catalogue', labs.catalogue, PUBLIC],
  ['GET', '/labs/serviceability', labs.serviceability, PUBLIC],
  ['GET', '/labs/slots', labs.slots, PUBLIC],
  ['GET', '/lab-bookings', labs.listBookings],
  ['POST', '/lab-bookings', labs.createBooking],
  ['GET', '/lab-bookings/:id', labs.getBooking],
  ['GET', '/lab-bookings/:id/cancel-preview', labs.cancelPreview],
  ['POST', '/lab-bookings/:id/cancel', labs.cancel],
  ['GET', '/pharmacy/products', pharmacy.products, PUBLIC],
  ['GET', '/pharmacy/pharmacies', pharmacy.pharmacies, PUBLIC],
  ['GET', '/orders', orders.list],
  ['POST', '/orders', orders.create],
  ['GET', '/orders/:id', orders.get],
  ['POST', '/orders/:id/proposal', orders.decideProposal],
  ['POST', '/orders/:id/cancel', orders.cancel],
  ['POST', '/orders/:id/return', orders.requestReturn],
  ['GET', '/orders/:id/invoice', orders.invoice],
  ['GET', '/records', records.list],
  ['POST', '/records', records.upload],
  ['GET', '/records/:id', records.get],
  ['DELETE', '/records/:id', records.remove],
  ['POST', '/records/:id/file', records.file],
  ['POST', '/records/:id/view', records.view],
  ['GET', '/records/:id/access', records.access],
  ['GET', '/shares', shares.list],
  ['POST', '/shares', shares.create],
  ['POST', '/shares/:id/revoke', shares.revoke],
  ['GET', '/shares/:id/provider-view', shares.providerView],
  ['GET', '/hospitals', hospitals.list, PUBLIC],
  ['GET', '/hospitals/:id', hospitals.get, PUBLIC],
  ['POST', '/hospitals/:id/report', hospitals.report],
  ['GET', '/seva/programmes', seva.programmes, PUBLIC],
  ['GET', '/seva/cases', seva.listCases],
  ['POST', '/seva/cases', seva.createCase],
  ['GET', '/seva/cases/:id', seva.getCase],
  ['POST', '/seva/cases/:id/documents', seva.addDocuments],
  ['POST', '/seva/cases/:id/reconsider', seva.reconsider],
  ['GET', '/emergency/partners', emergency.partners, PUBLIC],
  ['GET', '/emergency/alerts', emergency.listAlerts],
  ['POST', '/emergency/alerts', emergency.alertContacts],
  ['GET', '/emergency/requests', emergency.listRequests],
  ['POST', '/emergency/requests', emergency.createRequest],
  ['GET', '/emergency/requests/:id', emergency.getRequest],
  ['POST', '/emergency/requests/:id/close', emergency.closeRequest],
  ['GET', '/content', content.list, PUBLIC]
];

const matchRoute = (method, path) => {
  const [pathOnly, queryString = ''] = path.split('?');
  const query = Object.fromEntries(new URLSearchParams(queryString));
  const parts = pathOnly.split('/').filter(Boolean);
  for (const [routeMethod, pattern, handler, options = {}] of ROUTES) {
    if (routeMethod !== method) continue;
    const patternParts = pattern.split('/').filter(Boolean);
    if (patternParts.length !== parts.length) continue;
    const params = {};
    const ok = patternParts.every((p, i) => {
      if (p.startsWith(':')) {
        params[p.slice(1)] = decodeURIComponent(parts[i]);
        return true;
      }
      return p === parts[i];
    });
    if (ok) return { handler, params, query, needsAuth: options.auth !== false };
  }
  return null;
};

export const mockTransport = async ({ method, path, body, token }) => {
  await delay();

  const failureRate = Number(sharedTable.get('mock:failureRate', 0)) || 0;
  if (failureRate > 0 && Math.random() < failureRate) {
    fail(503, 'simulated_failure', 'The service is temporarily unavailable. Please try again.');
  }

  const route = matchRoute(method, path);
  if (!route) fail(404, 'not_found', `No such endpoint: ${method} ${path}`);

  const { user, expired } = resolveSession(token);
  if (route.needsAuth && !user) {
    if (expired) fail(401, 'session_expired', 'Your session has expired. Please log in again.');
    fail(401, 'unauthorized', 'Your session has ended. Please log in again.');
  }
  if (user) {
    ensureUserData(user);
    upgradeAppointments(user);
  }
  releaseExpiredHolds();

  const result = await route.handler({ body: clone(body), params: route.params, query: route.query, user, token });
  return clone(result);
};
