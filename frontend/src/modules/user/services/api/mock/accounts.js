/**
 * Accounts, per-user starting data, sessions and one-time codes for the mock server.
 */
import { sharedTable, userTable, newId, randomHex } from './db';
import { DEMO_USER, demoAccountData, newAccountData } from './seed';
import { DEMO_ACCOUNT, DEMO_OTP } from './demoAccount';
import { fail, hashPassword, normalizePhone, readUsers, writeUsers } from './helpers';
import { CONSENT_VERSION, CONSENT_TYPES, OTP, SESSION, defaultNotificationPrefs } from '../../../constants/config';

// ---------------------------------------------------------------------------
// Demo account and per-user data
// ---------------------------------------------------------------------------

/** Make sure the demo account exists (its edits are kept; only the sign-in details are reset). */
export const ensureDemoAccount = async () => {
  const users = readUsers();
  const passwordHash = await hashPassword(DEMO_ACCOUNT.password);
  const index = users.findIndex((u) => u.isDemo || u.email === DEMO_USER.email);
  if (index === -1) users.push({ ...DEMO_USER, createdAt: new Date().toISOString(), passwordHash });
  else {
    const { dob, gender, bloodGroup, language } = DEMO_USER;
    users[index] = { dob, gender, bloodGroup, language, ...users[index], isDemo: true, passwordHash };
  }
  writeUsers(users);
};

export const nowIso = () => new Date().toISOString();

/** A consent entry. History is append-only; the latest entry per type is current. */
export const consentEntry = (type, granted, version = CONSENT_VERSION, at = nowIso()) => ({ type, granted, version, at });

/**
 * Give an account its starting data the first time it is used, and add anything newer
 * versions of the app expect to accounts created by older versions.
 */
export const ensureUserData = (user) => {
  const table = userTable(user.id);
  if (!table.get('initialized', false)) {
    const data = user.isDemo ? demoAccountData() : newAccountData(user, newId('mem'));
    Object.entries(data).forEach(([name, value]) => table.set(name, value));
    table.set('initialized', true);
  }

  const profile = table.get('profile', {});
  if (table.get('addresses', null) === null) {
    const text = typeof profile.address === 'string' ? profile.address : '';
    const pin = text.match(/\b\d{6}\b/)?.[0];
    const addresses = text && pin
      ? [{ id: newId('adr'), label: 'Home', line: text.replace(pin, '').replace(/[\s,•-]+$/, '').trim(), pincode: pin, isDefault: true }]
      : [];
    table.set('addresses', addresses);
  }
  if (table.get('consents', null) === null) {
    const at = user.createdAt || nowIso();
    table.set('consents', [
      consentEntry(CONSENT_TYPES.TERMS, true, user.isDemo ? CONSENT_VERSION : 'accepted-at-signup', at),
      consentEntry(CONSENT_TYPES.HEALTH_DATA, true, user.isDemo ? CONSENT_VERSION : 'accepted-at-signup', at),
      consentEntry(CONSENT_TYPES.NOTIFICATIONS, false, CONSENT_VERSION, at)
    ]);
  }
  if (table.get('notificationPrefs', null) === null) table.set('notificationPrefs', defaultNotificationPrefs());
  if (table.get('profileActivity', null) === null) table.set('profileActivity', []);
  if (!Array.isArray(profile.emergencyContacts)) table.set('profile', { ...profile, emergencyContacts: [] });
};

// ---------------------------------------------------------------------------
// Sessions: idle timeout and absolute expiry
// ---------------------------------------------------------------------------

const idleMs = () => Number(sharedTable.get('mock:idleMinutes', SESSION.IDLE_MINUTES)) * 60 * 1000;
const absoluteMs = () => SESSION.ABSOLUTE_DAYS * 24 * 60 * 60 * 1000;

export const createSession = (userId) => {
  const token = randomHex(32);
  const sessions = sharedTable.get('sessions', {});
  const now = Date.now();
  sessions[token] = { userId, createdAt: now, lastActiveAt: now, expiresAt: now + absoluteMs() };
  sharedTable.set('sessions', sessions);
  return token;
};

export const endSession = (token) => {
  const sessions = sharedTable.get('sessions', {});
  if (token && sessions[token]) {
    delete sessions[token];
    sharedTable.set('sessions', sessions);
  }
};

/** End every session of one account (e.g. after a password reset). */
export const endAllSessions = (userId) => {
  const sessions = sharedTable.get('sessions', {});
  Object.keys(sessions).forEach((t) => {
    if (sessions[t].userId === userId) delete sessions[t];
  });
  sharedTable.set('sessions', sessions);
};

/**
 * Looks up the session for a token.
 * Returns { user } when valid (and records the activity), { expired: true } when it
 * ran out, or {} when the token is unknown.
 */
export const resolveSession = (token) => {
  if (!token) return {};
  const sessions = sharedTable.get('sessions', {});
  const session = sessions[token];
  if (!session) return {};
  const now = Date.now();
  if (session.expiresAt < now || now - (session.lastActiveAt ?? session.createdAt ?? now) > idleMs()) {
    delete sessions[token];
    sharedTable.set('sessions', sessions);
    return { expired: true };
  }
  const user = readUsers().find((u) => u.id === session.userId);
  if (!user) return {};
  session.lastActiveAt = now;
  sharedTable.set('sessions', sessions);
  return { user };
};

// ---------------------------------------------------------------------------
// One-time codes (OTP)
// ---------------------------------------------------------------------------

const otpKey = (purpose, phone) => `${purpose}:${phone}`;

/**
 * "Sends" a code. No SMS is sent: the code is returned to the app as `testCode` so a
 * tester can read it. The demo account always gets the fixed demo code.
 */
export const issueOtp = (purpose, phone) => {
  const otps = sharedTable.get('otps', {});
  const key = otpKey(purpose, phone);
  const existing = otps[key];
  const now = Date.now();
  if (existing && now - existing.sentAt < OTP.RESEND_SECONDS * 1000) {
    const wait = Math.ceil((OTP.RESEND_SECONDS * 1000 - (now - existing.sentAt)) / 1000);
    fail(429, 'otp_too_soon', `Please wait ${wait} seconds before asking for another code.`, null, { retryAfter: wait });
  }
  const isDemo = phone === DEMO_ACCOUNT.phone;
  const code = isDemo ? DEMO_OTP : String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  otps[key] = { code, sentAt: now, expiresAt: now + OTP.EXPIRY_MINUTES * 60 * 1000, attempts: 0 };
  sharedTable.set('otps', otps);
  return {
    resendInSec: OTP.RESEND_SECONDS,
    expiresInSec: OTP.EXPIRY_MINUTES * 60,
    testCode: code,
    testCodeLabel: isDemo ? 'Demo OTP' : 'Test code (no SMS is sent)'
  };
};

/** Checks a code and uses it up. Throws a clear error when it is wrong, expired or locked. */
export const consumeOtp = (purpose, phone, code) => {
  const otps = sharedTable.get('otps', {});
  const key = otpKey(purpose, phone);
  const entry = otps[key];
  if (!entry) fail(422, 'otp_invalid', 'Request a new code first.', 'otp');
  if (entry.expiresAt < Date.now()) {
    delete otps[key];
    sharedTable.set('otps', otps);
    fail(422, 'otp_expired', 'This code has expired. Request a new one.', 'otp');
  }
  if (entry.attempts >= OTP.MAX_ATTEMPTS) {
    fail(429, 'otp_locked', 'Too many wrong attempts. Request a new code.', 'otp');
  }
  if (String(code || '').trim() !== entry.code) {
    entry.attempts += 1;
    sharedTable.set('otps', otps);
    const left = OTP.MAX_ATTEMPTS - entry.attempts;
    fail(
      422,
      left > 0 ? 'otp_invalid' : 'otp_locked',
      left > 0 ? `Incorrect code. ${left} ${left === 1 ? 'attempt' : 'attempts'} left.` : 'Too many wrong attempts. Request a new code.',
      'otp'
    );
  }
  delete otps[key];
  sharedTable.set('otps', otps);
};

export const findUserByPhone = (phone) => readUsers().find((u) => normalizePhone(u.phone) === phone) || null;
