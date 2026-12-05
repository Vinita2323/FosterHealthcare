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
import { sharedTable, userTable, newId, newOrderNumber } from './db';
import { catalogue, patientSnapshot, doctorSnapshot } from './seed';
import { APPOINTMENT_STATUS, LAB_BOOKING_STATUS, ORDER_STATUS } from '../../../constants/statuses';
import { availableSlots, formatSlot, isValidBookingDate } from '../../../utils/slots';
import { ageFromDob } from '../../../utils/age';
import { fail, clone, requireString } from './helpers';
import { ensureUserData, resolveSession } from './accounts';
import { auth, me, family, privacy } from './identity';

const MAX_ITEM_QTY = 20;

const delay = () => new Promise((resolve) => setTimeout(resolve, 250 + Math.random() * 350));

/** The family member a booking or order is for. Members who manage their own account are view-only. */
const findMember = (user, memberId) => {
  const member = userTable(user.id).get('family', []).find((m) => m.id === memberId);
  if (!member) fail(422, 'validation_error', 'Choose who this booking is for.', 'memberId');
  if (member.manageMode === 'self' && member.relation !== 'Self') {
    fail(403, 'view_only', `${member.name} manages their own account, so you can only view their information.`, 'memberId');
  }
  return { ...member, age: member.dob ? ageFromDob(member.dob) : member.age ?? null };
};

/** Returns the earlier result when the same request is sent twice (e.g. a double tap). */
const withIdempotency = (user, key, create) => {
  if (typeof key !== 'string' || key.length < 8) return create();
  const table = userTable(user.id);
  const seen = table.get('idempotency', {});
  if (seen[key]) return seen[key];
  const result = create();
  table.set('idempotency', { ...seen, [key]: result });
  return result;
};

const doctors = {
  specialties() {
    return catalogue.specialties;
  },
  list() {
    return catalogue.doctors;
  },
  get({ params }) {
    const doctor = catalogue.doctors.find((d) => d.id === params.id);
    if (!doctor) fail(404, 'not_found', 'Doctor not found.');
    return doctor;
  }
};

const appointments = {
  list({ user }) {
    return userTable(user.id).get('appointments', []);
  },

  create({ user, body }) {
    return withIdempotency(user, body?.idempotencyKey, () => {
      const doctor = catalogue.doctors.find((d) => d.id === body?.doctorId);
      if (!doctor) fail(422, 'validation_error', 'Choose a doctor.', 'doctorId');
      if (!doctor.modes.includes(body?.mode)) {
        fail(422, 'validation_error', 'This doctor does not offer that consultation type.', 'mode');
      }
      const member = findMember(user, body?.memberId);
      const { date, time } = body || {};
      if (!isValidBookingDate(date)) fail(422, 'validation_error', 'Choose a date within the next 30 days.', 'date');
      if (typeof time !== 'string' || !/^\d{2}:\d{2} (AM|PM)$/.test(time) || !availableSlots(date, new Date(), [time]).includes(time)) {
        fail(422, 'validation_error', 'That time is no longer available. Please choose another.', 'time');
      }

      // A slot can hold only one booking, across all accounts.
      const lockKey = `${doctor.id}|${date}|${time}`;
      const locks = sharedTable.get('slotLocks', {});
      if (locks[lockKey]) {
        fail(409, 'slot_taken', 'This slot was just booked by someone else. Please choose another time.', 'time');
      }

      const appointment = {
        id: newId('apt'),
        doctorId: doctor.id,
        doctor: doctorSnapshot(doctor),
        memberId: member.id,
        patient: patientSnapshot(member),
        mode: body.mode,
        type: body.mode === 'clinic' ? 'Clinic Visit' : 'Video Consultation',
        date,
        time,
        scheduledTime: formatSlot(date, time),
        status: APPOINTMENT_STATUS.CONFIRMED,
        fee: doctor.fee,
        paymentStatus: null,
        createdAt: new Date().toISOString()
      };

      sharedTable.set('slotLocks', { ...locks, [lockKey]: appointment.id });
      const table = userTable(user.id);
      table.set('appointments', [appointment, ...table.get('appointments', [])]);
      return appointment;
    });
  }
};

const labs = {
  catalogue() {
    return { package: catalogue.labPackage, tests: catalogue.labTests, categories: catalogue.labCategories };
  },

  listBookings({ user }) {
    return userTable(user.id).get('labBookings', []);
  },

  createBooking({ user, body }) {
    return withIdempotency(user, body?.idempotencyKey, () => {
      const pkg = catalogue.labPackage;
      if (body?.packageId !== pkg.id) fail(422, 'validation_error', 'Choose a test package.', 'packageId');
      const member = findMember(user, body?.memberId);
      const dateSlot = requireString(body?.dateSlot, 'dateSlot', 'Time slot', { max: 80 });
      if (!['home', 'lab'].includes(body?.mode)) fail(422, 'validation_error', 'Choose home collection or a lab visit.', 'mode');
      const address = body.mode === 'home' ? requireString(body?.address, 'address', 'Collection address', { min: 5 }) : null;

      const booking = {
        id: newId('labbk'),
        packageId: pkg.id,
        testTitle: pkg.title,
        memberId: member.id,
        patient: patientSnapshot(member),
        dateSlot,
        mode: body.mode === 'home' ? 'Home sample collection' : 'Walk-in to lab',
        address,
        status: LAB_BOOKING_STATUS.BOOKED,
        price: pkg.price,
        paymentStatus: null,
        createdAt: new Date().toISOString()
      };
      const table = userTable(user.id);
      table.set('labBookings', [booking, ...table.get('labBookings', [])]);
      return booking;
    });
  }
};

const pharmacy = {
  products() {
    return catalogue.products;
  }
};

const orders = {
  list({ user }) {
    return userTable(user.id).get('orders', []);
  },

  get({ user, params }) {
    const order = userTable(user.id).get('orders', []).find((o) => o.id === params.id);
    if (!order) fail(404, 'not_found', 'Order not found.');
    return order;
  },

  create({ user, body }) {
    return withIdempotency(user, body?.idempotencyKey, () => {
      const lines = Array.isArray(body?.items) ? body.items : [];
      if (lines.length === 0) fail(422, 'validation_error', 'Your cart is empty.', 'items');
      // Prices always come from the catalogue, never from the request.
      const items = lines.map(({ productId, qty }) => {
        const product = catalogue.products.find((p) => p.id === productId);
        if (!product) fail(422, 'validation_error', 'An item in your cart is no longer available.', 'items');
        if (!Number.isInteger(qty) || qty < 1 || qty > MAX_ITEM_QTY) {
          fail(422, 'validation_error', `You can order 1–${MAX_ITEM_QTY} of each item.`, 'items');
        }
        return {
          productId,
          name: product.name,
          pack: product.pack,
          image: product.image,
          qty,
          price: product.price,
          mrp: product.mrp,
          requiresRx: product.requiresRx
        };
      });
      const address = requireString(body?.address, 'address', 'Delivery address', { min: 5 });
      const member = findMember(user, body?.memberId);

      const order = {
        id: newOrderNumber(),
        placedAt: new Date().toISOString(),
        status: ORDER_STATUS.PLACED,
        eta: null,
        items,
        total: items.reduce((sum, i) => sum + i.price * i.qty, 0),
        savings: items.reduce((sum, i) => sum + (i.mrp - i.price) * i.qty, 0),
        address,
        memberId: member.id,
        patient: patientSnapshot(member),
        paymentStatus: null
      };
      const table = userTable(user.id);
      table.set('orders', [order, ...table.get('orders', [])]);
      return order;
    });
  }
};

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
  ['GET', '/appointments', appointments.list],
  ['POST', '/appointments', appointments.create],
  ['GET', '/labs/catalogue', labs.catalogue, PUBLIC],
  ['GET', '/lab-bookings', labs.listBookings],
  ['POST', '/lab-bookings', labs.createBooking],
  ['GET', '/pharmacy/products', pharmacy.products, PUBLIC],
  ['GET', '/orders', orders.list],
  ['GET', '/orders/:id', orders.get],
  ['POST', '/orders', orders.create]
];

const matchRoute = (method, path) => {
  const parts = path.split('?')[0].split('/').filter(Boolean);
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
    if (ok) return { handler, params, needsAuth: options.auth !== false };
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
  if (user) ensureUserData(user);

  const result = await route.handler({ body: clone(body), params: route.params, user, token });
  return clone(result);
};
