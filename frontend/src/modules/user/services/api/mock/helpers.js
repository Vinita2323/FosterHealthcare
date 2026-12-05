/** Small helpers shared by the mock server's modules. */
import { ApiError } from '../errors';
import { sharedTable } from './db';

export const fail = (status, code, message, field = null, extra = {}) => {
  throw new ApiError(message, { status, code, field, ...extra });
};

export const clone = (value) => (value === undefined ? null : JSON.parse(JSON.stringify(value)));

export const normalizePhone = (value) => String(value || '').replace(/\D/g, '').slice(-10);
export const formatPhone = (digits) => `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
export const isValidMobile = (digits) => /^[6-9]\d{9}$/.test(digits);

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const NAME_RE = /^[\p{L} .'-]+$/u;

export const hashPassword = async (password) => {
  const bytes = new TextEncoder().encode(`curahealth:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
};

/** The account as the app may see it: never the password hash. */
export const publicUser = ({ passwordHash, ...user }) => ({ ...user, hasPassword: !!passwordHash });

export const requireString = (value, field, label, { min = 1, max = 300 } = {}) => {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length < min) fail(422, 'validation_error', `${label} is required.`, field);
  if (text.length > max) fail(422, 'validation_error', `${label} is too long.`, field);
  return text;
};

export const checkPassword = (password) => {
  if (typeof password !== 'string' || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    fail(422, 'validation_error', 'Password needs 8+ characters with a letter and a number.', 'password');
  }
  return password;
};

export const checkName = (value, field = 'name', label = 'Full name') => {
  const name = requireString(value, field, label, { max: 80 }).replace(/\s+/g, ' ');
  if (name.length < 2 || !NAME_RE.test(name)) {
    fail(422, 'validation_error', "Name can only contain letters, spaces, . ' and -", field);
  }
  return name;
};

/** One-time copy of accounts created by the very first version of the app. */
const migrateLegacyUsers = () => {
  if (sharedTable.get('users', null) !== null) return;
  let legacy = [];
  try {
    legacy = JSON.parse(localStorage.getItem('curahealth.users')) || [];
  } catch {
    legacy = [];
  }
  sharedTable.set(
    'users',
    legacy
      .filter((u) => u && u.id && u.passwordHash)
      .map(({ id, name, email, phone, isDemo, createdAt, passwordHash }) => ({
        id,
        name,
        email,
        phone,
        isDemo: !!isDemo,
        createdAt: createdAt || new Date().toISOString(),
        passwordHash
      }))
  );
};

export const readUsers = () => {
  migrateLegacyUsers();
  return sharedTable.get('users', []);
};

export const writeUsers = (users) => sharedTable.set('users', users);

/** Replace one stored account with an updated copy. */
export const saveUser = (updated) => writeUsers(readUsers().map((u) => (u.id === updated.id ? updated : u)));
