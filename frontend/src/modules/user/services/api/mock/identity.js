/**
 * Mock server handlers for sign-up, sign-in, profile, addresses, emergency contacts,
 * family, consents, notification preferences and account privacy.
 * Each handler receives { body, params, user, token } (see server.js).
 */
import { userTable, newId } from './db';
import {
  fail, formatPhone, normalizePhone, isValidMobile, hashPassword, publicUser, requireString,
  checkName, checkPassword, readUsers, writeUsers, saveUser, EMAIL_RE
} from './helpers';
import {
  ensureDemoAccount, ensureUserData, createSession, endSession, endAllSessions, issueOtp,
  consumeOtp, findUserByPhone, consentEntry, nowIso
} from './accounts';
import {
  ADDRESS_LABELS, BLOOD_GROUPS, CONSENT_TYPES, CONSENT_VERSION, FAMILY_RELATIONS, GENDERS, LANGUAGES,
  MAX_EMERGENCY_CONTACTS, NOTIFICATION_CATEGORIES, NOTIFICATION_CHANNELS
} from '../../../constants/config';
import { ageFromDob, isValidDob } from '../../../utils/age';

const MAX_ADDRESSES = 10;
const MAX_FAMILY = 10;

const REQUIRED_CONSENTS = [CONSENT_TYPES.TERMS, CONSENT_TYPES.HEALTH_DATA];
const OPTIONAL_CONSENTS = [CONSENT_TYPES.NOTIFICATIONS];

const optionalChoice = (value, list, field, label) => {
  if (value === undefined || value === null || value === '') return null;
  if (!list.includes(value)) fail(422, 'validation_error', `Choose a valid ${label}.`, field);
  return value;
};

const optionalEmail = (value) => {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!email) return null;
  if (email.length > 120 || !EMAIL_RE.test(email)) fail(422, 'validation_error', 'Enter a valid email address.', 'email');
  return email;
};

const checkDob = (value) => {
  if (!isValidDob(value)) fail(422, 'validation_error', 'Enter a valid date of birth.', 'dob');
  return value;
};

const familyWithAge = (list) => list.map((m) => ({ ...m, age: m.dob ? ageFromDob(m.dob) : m.age ?? null, manageMode: m.manageMode || 'managed' }));

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

const PURPOSES = ['login', 'register', 'reset'];

export const auth = {
  async requestOtp({ body }) {
    await ensureDemoAccount();
    const purpose = body?.purpose;
    if (!PURPOSES.includes(purpose)) fail(422, 'validation_error', 'Unknown request.', 'purpose');
    const phone = normalizePhone(body?.phone);
    if (!isValidMobile(phone)) fail(422, 'validation_error', 'Enter a valid 10-digit Indian mobile number.', 'phone');
    const account = findUserByPhone(phone);
    if (purpose === 'register' && account) fail(409, 'phone_taken', 'An account with this mobile number already exists. Try logging in.', 'phone');
    // A real server answers the same way whether or not the number exists; the mock is explicit to help testing.
    if (purpose !== 'register' && !account) fail(404, 'no_account', 'No account found with this mobile number.', 'phone');
    return issueOtp(purpose, phone);
  },

  async register({ body }) {
    await ensureDemoAccount();
    const name = checkName(body?.name);
    const phone = normalizePhone(body?.phone);
    if (!isValidMobile(phone)) fail(422, 'validation_error', 'Enter a valid 10-digit Indian mobile number.', 'phone');
    const dob = checkDob(body?.dob);
    const gender = optionalChoice(body?.gender, GENDERS, 'gender', 'gender');
    const email = optionalEmail(body?.email);
    const language = optionalChoice(body?.language, LANGUAGES, 'language', 'language') || 'English';
    const password = body?.password ? checkPassword(body.password) : null;

    const consents = body?.consents || {};
    if (consents.terms !== true || consents.healthData !== true) {
      fail(422, 'validation_error', 'Please accept the Terms and agree to store your health information to continue.', 'consents');
    }

    const users = readUsers();
    if (email && users.some((u) => u.email === email)) fail(409, 'email_taken', 'An account with this email already exists.', 'email');
    if (users.some((u) => normalizePhone(u.phone) === phone)) fail(409, 'phone_taken', 'An account with this mobile number already exists.', 'phone');

    consumeOtp('register', phone, body?.otp);

    const user = {
      id: newId('usr'),
      name,
      email,
      phone: formatPhone(phone),
      dob,
      gender,
      bloodGroup: null,
      language,
      isDemo: false,
      createdAt: nowIso(),
      passwordHash: password ? await hashPassword(password) : null
    };
    writeUsers([...users, user]);
    ensureUserData(user);

    const table = userTable(user.id);
    table.set('family', table.get('family', []).map((m) => (m.relation === 'Self' ? { ...m, dob, gender, manageMode: 'self' } : m)));
    table.set('consents', [
      consentEntry(CONSENT_TYPES.TERMS, true),
      consentEntry(CONSENT_TYPES.HEALTH_DATA, true),
      consentEntry(CONSENT_TYPES.NOTIFICATIONS, consents.notifications === true)
    ]);
    return { token: createSession(user.id), user: publicUser(user) };
  },

  async login({ body }) {
    await ensureDemoAccount();
    const id = String(body?.identifier || '').trim().toLowerCase();
    const phone = normalizePhone(id);
    const user = readUsers().find(
      (u) => (u.email && u.email === id) || (phone.length === 10 && !id.includes('@') && normalizePhone(u.phone) === phone)
    );
    if (user && !user.passwordHash) {
      fail(401, 'no_password', 'This account has no password yet. Log in with a code sent to your mobile number.');
    }
    if (!user || user.passwordHash !== (await hashPassword(String(body?.password || '')))) {
      fail(401, 'invalid_credentials', 'Incorrect email/mobile number or password.');
    }
    ensureUserData(user);
    return { token: createSession(user.id), user: publicUser(user) };
  },

  async loginWithOtp({ body }) {
    await ensureDemoAccount();
    const phone = normalizePhone(body?.phone);
    const user = findUserByPhone(phone);
    if (!user) fail(404, 'no_account', 'No account found with this mobile number.', 'phone');
    consumeOtp('login', phone, body?.otp);
    ensureUserData(user);
    return { token: createSession(user.id), user: publicUser(user) };
  },

  async resetPassword({ body }) {
    await ensureDemoAccount();
    const phone = normalizePhone(body?.phone);
    const user = findUserByPhone(phone);
    if (!user) fail(404, 'no_account', 'No account found with this mobile number.', 'phone');
    const password = checkPassword(body?.newPassword);
    consumeOtp('reset', phone, body?.otp);
    saveUser({ ...user, passwordHash: await hashPassword(password) });
    endAllSessions(user.id);
    return null;
  },

  logout({ token }) {
    endSession(token);
    return null;
  },

  me({ user }) {
    return { user: publicUser(user) };
  },

  /** The app calls this now and then while the user is active, so the idle timer restarts. */
  keepalive() {
    return { ok: true };
  }
};

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

const maskEmail = (v) => (v ? v.replace(/^(.).*(@.*)$/, '$1•••$2') : '—');
const maskPhone = (v) => (v ? `${String(v).replace(/\D/g, '').slice(0, 2)}••••••${String(v).replace(/\D/g, '').slice(-2)}` : '—');
const maskDob = (v) => (v ? `••/••/${v.slice(0, 4)}` : '—');
const maskPolicy = (v) => (v ? `••••${String(v).slice(-4)}` : '—');
/** A 14-digit ABHA number (dashes optional) or an ABHA address such as name@abdm. Entered by the user; never verified here. */
const checkAbha = (value) => {
  const text = String(value ?? '').trim();
  if (!text) return null;
  const digits = text.replace(/[\s-]/g, '');
  if (/^\d{14}$/.test(digits)) return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6, 10)}-${digits.slice(10)}`;
  if (/^[a-z0-9._]{4,32}@(abdm|sbx)$/i.test(text)) return text.toLowerCase();
  fail(422, 'validation_error', 'Enter a 14-digit ABHA number or an address like name@abdm.', 'abhaNumber');
};
const plain = (v) => (v ? String(v) : '—');

const logChange = (userId, field, label, from, to, mask = plain) => {
  const table = userTable(userId);
  table.set('profileActivity', [
    { id: newId('act'), field, label, from: mask(from), to: mask(to), at: nowIso() },
    ...table.get('profileActivity', [])
  ].slice(0, 100));
};

const defaultAddress = (table) => table.get('addresses', []).find((a) => a.isDefault) || null;
const addressText = (a) => `${a.line}, ${a.pincode}`;

export const me = {
  profile({ user }) {
    const table = userTable(user.id);
    const stored = table.get('profile', {});
    const def = defaultAddress(table);
    return { id: user.id, ...stored, address: def ? addressText(def) : null };
  },

  updateProfile({ user, body }) {
    const table = userTable(user.id);
    const next = { ...user };
    const changes = [];
    const set = (field, label, value, mask) => {
      if ((next[field] ?? null) !== value) {
        changes.push([field, label, next[field] ?? null, value, mask]);
        next[field] = value;
      }
    };

    if (body && 'name' in body) set('name', 'Name', checkName(body.name));
    if (body && 'email' in body) {
      const email = optionalEmail(body.email);
      if (email && readUsers().some((u) => u.id !== user.id && u.email === email)) {
        fail(409, 'email_taken', 'An account with this email already exists.', 'email');
      }
      set('email', 'Email', email, maskEmail);
    }
    if (body && 'dob' in body) set('dob', 'Date of birth', checkDob(body.dob), maskDob);
    if (body && 'gender' in body) set('gender', 'Gender', optionalChoice(body.gender, GENDERS, 'gender', 'gender'));
    if (body && 'bloodGroup' in body) set('bloodGroup', 'Blood group', optionalChoice(body.bloodGroup, BLOOD_GROUPS, 'bloodGroup', 'blood group'));
    if (body && 'language' in body) set('language', 'Preferred language', optionalChoice(body.language, LANGUAGES, 'language', 'language') || 'English');

    if (body && 'abhaNumber' in body) set('abhaNumber', 'ABHA number or address', checkAbha(body.abhaNumber), maskPolicy);

    const stored = table.get('profile', {});
    let profile = stored;
    if (body && 'insurance' in body) {
      let insurance = null;
      if (body.insurance) {
        const provider = requireString(body.insurance.provider, 'insuranceProvider', 'Insurance provider', { max: 80 });
        const policyNumber = requireString(body.insurance.policyNumber, 'insurancePolicy', 'Policy number', { min: 4, max: 40 });
        insurance = { provider, policyNumber, coverAmount: null, enteredByUser: true };
      }
      if (JSON.stringify(stored.insurance ?? null) !== JSON.stringify(insurance)) {
        changes.push(['insurance', 'Insurance', stored.insurance?.policyNumber ?? null, insurance?.policyNumber ?? null, maskPolicy]);
        profile = { ...stored, insurance };
      }
    }

    if (changes.length === 0) return { user: publicUser(user) };

    saveUser(next);
    if (profile !== stored) table.set('profile', profile);
    // Keep the account holder's family entry in step with their profile.
    table.set('family', table.get('family', []).map((m) => (
      m.relation === 'Self' ? { ...m, name: next.name, dob: next.dob ?? m.dob, gender: next.gender ?? m.gender } : m
    )));
    changes.forEach(([field, label, from, to, mask]) => logChange(user.id, field, label, from, to, mask));
    return { user: publicUser(next) };
  },

  phoneOtp({ user, body }) {
    const phone = normalizePhone(body?.phone);
    if (!isValidMobile(phone)) fail(422, 'validation_error', 'Enter a valid 10-digit Indian mobile number.', 'phone');
    if (normalizePhone(user.phone) === phone) fail(422, 'validation_error', 'This is already your number.', 'phone');
    if (findUserByPhone(phone)) fail(409, 'phone_taken', 'This number is used by another account.', 'phone');
    return issueOtp('phone_change', phone);
  },

  phoneVerify({ user, body }) {
    const phone = normalizePhone(body?.phone);
    if (!isValidMobile(phone)) fail(422, 'validation_error', 'Enter a valid 10-digit Indian mobile number.', 'phone');
    if (findUserByPhone(phone)) fail(409, 'phone_taken', 'This number is used by another account.', 'phone');
    consumeOtp('phone_change', phone, body?.otp);
    const next = { ...user, phone: formatPhone(phone) };
    saveUser(next);
    logChange(user.id, 'phone', 'Mobile number', user.phone, next.phone, maskPhone);
    return { user: publicUser(next) };
  },

  activity({ user }) {
    return userTable(user.id).get('profileActivity', []);
  },

  // --- Saved addresses ---
  addresses({ user }) {
    return userTable(user.id).get('addresses', []).map((a) => ({ ...a, text: addressText(a) }));
  },

  addAddress({ user, body }) {
    const table = userTable(user.id);
    const list = table.get('addresses', []);
    if (list.length >= MAX_ADDRESSES) fail(422, 'validation_error', `You can save up to ${MAX_ADDRESSES} addresses.`);
    const address = { id: newId('adr'), ...checkAddress(body), isDefault: list.length === 0 || body?.isDefault === true };
    const next = address.isDefault ? list.map((a) => ({ ...a, isDefault: false })) : list;
    table.set('addresses', [...next, address]);
    return address;
  },

  updateAddress({ user, body, params }) {
    const table = userTable(user.id);
    const list = table.get('addresses', []);
    const current = list.find((a) => a.id === params.id);
    if (!current) fail(404, 'not_found', 'Address not found.');
    const updated = { ...current, ...checkAddress({ ...current, ...body }) };
    if (body?.isDefault === true) updated.isDefault = true;
    table.set('addresses', list.map((a) => (a.id === updated.id ? updated : updated.isDefault ? { ...a, isDefault: false } : a)));
    return updated;
  },

  deleteAddress({ user, params }) {
    const table = userTable(user.id);
    const list = table.get('addresses', []);
    if (!list.some((a) => a.id === params.id)) fail(404, 'not_found', 'Address not found.');
    const rest = list.filter((a) => a.id !== params.id);
    if (rest.length && !rest.some((a) => a.isDefault)) rest[0] = { ...rest[0], isDefault: true };
    table.set('addresses', rest);
    return null;
  },

  // --- Emergency contacts (kept apart from the general profile card) ---
  emergencyContacts({ user }) {
    return userTable(user.id).get('profile', {}).emergencyContacts || [];
  },

  addEmergencyContact({ user, body }) {
    const table = userTable(user.id);
    const profile = table.get('profile', {});
    const list = profile.emergencyContacts || [];
    if (list.length >= MAX_EMERGENCY_CONTACTS) fail(422, 'validation_error', `You can add up to ${MAX_EMERGENCY_CONTACTS} emergency contacts.`);
    const contact = { id: newId('ec'), ...checkContact(body, list) };
    table.set('profile', { ...profile, emergencyContacts: [...list, contact] });
    return contact;
  },

  updateEmergencyContact({ user, body, params }) {
    const table = userTable(user.id);
    const profile = table.get('profile', {});
    const list = profile.emergencyContacts || [];
    const index = list.findIndex((c) => c.id === params.id);
    if (index === -1) fail(404, 'not_found', 'Contact not found.');
    const updated = { ...list[index], ...checkContact({ ...list[index], ...body }, list.filter((c) => c.id !== params.id)) };
    const next = list.map((c) => (c.id === updated.id ? updated : c));
    if (Number.isInteger(body?.priority)) {
      const [moved] = next.splice(index, 1);
      next.splice(Math.min(Math.max(body.priority - 1, 0), next.length), 0, moved);
    }
    table.set('profile', { ...profile, emergencyContacts: next });
    return updated;
  },

  deleteEmergencyContact({ user, params }) {
    const table = userTable(user.id);
    const profile = table.get('profile', {});
    const list = profile.emergencyContacts || [];
    if (!list.some((c) => c.id === params.id)) fail(404, 'not_found', 'Contact not found.');
    table.set('profile', { ...profile, emergencyContacts: list.filter((c) => c.id !== params.id) });
    return null;
  }
};

const checkAddress = (body) => {
  const label = ADDRESS_LABELS.includes(body?.label) ? body.label : 'Home';
  const line = requireString(body?.line, 'line', 'Address', { min: 8, max: 200 }).replace(/\s+/g, ' ');
  const pincode = String(body?.pincode || '').trim();
  if (!/^\d{6}$/.test(pincode)) fail(422, 'validation_error', 'Enter a 6-digit pincode.', 'pincode');
  return { label, line, pincode };
};

const checkContact = (body, others) => {
  const name = checkName(body?.name, 'name', 'Name');
  const relation = requireString(body?.relation, 'relation', 'Relation', { max: 30 });
  const phone = normalizePhone(body?.phone);
  if (!isValidMobile(phone)) fail(422, 'validation_error', 'Enter a valid 10-digit mobile number.', 'phone');
  if (others.some((c) => c.phone && normalizePhone(c.phone) === phone)) {
    fail(409, 'duplicate', 'This number is already in your emergency contacts.', 'phone');
  }
  return { name, relation, phone };
};

// ---------------------------------------------------------------------------
// Family
// ---------------------------------------------------------------------------

const memberOrFail = (list, id) => {
  const member = list.find((m) => m.id === id);
  if (!member) fail(404, 'not_found', 'Family member not found.');
  return member;
};

export const family = {
  list({ user }) {
    return familyWithAge(userTable(user.id).get('family', []));
  },

  get({ user, params }) {
    return familyWithAge([memberOrFail(userTable(user.id).get('family', []), params.id)])[0];
  },

  add({ user, body }) {
    const table = userTable(user.id);
    const list = table.get('family', []);
    if (list.length >= MAX_FAMILY) fail(422, 'validation_error', `You can add up to ${MAX_FAMILY} people.`);
    if (body?.declaration !== true) {
      fail(422, 'declaration_required', 'Please confirm you are allowed to manage this person’s health information.', 'declaration');
    }
    const name = checkName(body?.name);
    const relation = optionalChoice(body?.relation, FAMILY_RELATIONS, 'relation', 'relation');
    if (!relation) fail(422, 'validation_error', 'Choose the relation.', 'relation');
    const dob = checkDob(body?.dob);
    const gender = optionalChoice(body?.gender, GENDERS, 'gender', 'gender');
    const adult = ageFromDob(dob) >= 18;
    const member = {
      id: newId('mem'),
      name,
      relation,
      dob,
      gender,
      manageMode: adult && body?.manageMode === 'self' ? 'self' : 'managed',
      declarationAt: nowIso(),
      declarationText: 'I am the parent or legal guardian, or I have this person’s permission, to manage their health information.',
      createdAt: nowIso()
    };
    table.set('family', [...list, member]);
    return familyWithAge([member])[0];
  },

  update({ user, body, params }) {
    const table = userTable(user.id);
    const list = table.get('family', []);
    const current = memberOrFail(list, params.id);
    if (current.relation === 'Self') fail(422, 'validation_error', 'Edit your own details in My profile.');
    const updated = { ...current };
    if (body && 'name' in body) updated.name = checkName(body.name);
    if (body && 'dob' in body) updated.dob = checkDob(body.dob);
    if (body && 'gender' in body) updated.gender = optionalChoice(body.gender, GENDERS, 'gender', 'gender');
    if (body && 'relation' in body) {
      updated.relation = optionalChoice(body.relation, FAMILY_RELATIONS, 'relation', 'relation') || current.relation;
    }
    if (body && 'manageMode' in body) {
      if (!['self', 'managed'].includes(body.manageMode)) fail(422, 'validation_error', 'Choose who manages this profile.', 'manageMode');
      const adult = (updated.dob ? ageFromDob(updated.dob) : updated.age) >= 18;
      if (body.manageMode === 'self' && !adult) {
        fail(422, 'validation_error', 'Only adults (18+) can manage their own account.', 'manageMode');
      }
      updated.manageMode = body.manageMode;
    }
    table.set('family', list.map((m) => (m.id === updated.id ? updated : m)));
    return familyWithAge([updated])[0];
  },

  remove({ user, params }) {
    const table = userTable(user.id);
    const list = table.get('family', []);
    const current = memberOrFail(list, params.id);
    if (current.relation === 'Self') fail(422, 'validation_error', 'You cannot remove yourself.');
    table.set('family', list.filter((m) => m.id !== params.id));
    return null;
  }
};

// ---------------------------------------------------------------------------
// Consents, notification preferences, account privacy
// ---------------------------------------------------------------------------

const currentConsents = (table) => {
  const latest = {};
  table.get('consents', []).forEach((c) => {
    latest[c.type] = c;
  });
  return [...REQUIRED_CONSENTS, ...OPTIONAL_CONSENTS].map((type) => latest[type] || consentEntry(type, false, CONSENT_VERSION, null));
};

export const privacy = {
  consents({ user }) {
    return currentConsents(userTable(user.id));
  },

  setConsent({ user, body, params }) {
    const type = params.type;
    if (REQUIRED_CONSENTS.includes(type)) {
      fail(422, 'consent_required', 'This consent is needed to use health features. To remove it, request account deletion.');
    }
    if (!OPTIONAL_CONSENTS.includes(type)) fail(404, 'not_found', 'Unknown consent.');
    if (typeof body?.granted !== 'boolean') fail(422, 'validation_error', 'Choose whether you agree.', 'granted');
    const table = userTable(user.id);
    table.set('consents', [...table.get('consents', []), consentEntry(type, body.granted)]);
    return currentConsents(table);
  },

  notificationPrefs({ user }) {
    return userTable(user.id).get('notificationPrefs', {});
  },

  setNotificationPrefs({ user, body }) {
    const prefs = {};
    NOTIFICATION_CATEGORIES.forEach((c) => {
      prefs[c.id] = {};
      NOTIFICATION_CHANNELS.forEach((ch) => {
        const value = body?.prefs?.[c.id]?.[ch.id];
        if (typeof value !== 'boolean') fail(422, 'validation_error', 'Notification preferences are incomplete.', 'prefs');
        prefs[c.id][ch.id] = value;
      });
    });
    userTable(user.id).set('notificationPrefs', prefs);
    return prefs;
  },

  account({ user }) {
    return { deletionRequestedAt: userTable(user.id).get('deletionRequestedAt', null) };
  },

  requestDeletion({ user }) {
    const table = userTable(user.id);
    if (!table.get('deletionRequestedAt', null)) table.set('deletionRequestedAt', nowIso());
    return { deletionRequestedAt: table.get('deletionRequestedAt', null) };
  },

  cancelDeletion({ user }) {
    userTable(user.id).set('deletionRequestedAt', null);
    return { deletionRequestedAt: null };
  },

  /** Everything the mock holds about the signed-in user. */
  exportData({ user }) {
    const table = userTable(user.id);
    const names = ['profile', 'family', 'addresses', 'appointments', 'labBookings', 'orders', 'consents', 'notificationPrefs', 'profileActivity'];
    return {
      exportedAt: nowIso(),
      account: publicUser(user),
      ...Object.fromEntries(names.map((n) => [n, table.get(n, null)]))
    };
  }
};

