/**
 * Mock authentication service (browser-only, no backend).
 *
 * Accounts and the session are stored in localStorage so the demo works
 * across reloads. Every function is async and returns/throws exactly like
 * an HTTP API would, so swapping in real `fetch` calls later only means
 * changing the bodies of these functions.
 *
 * NOTE: This is NOT secure authentication — anything in localStorage can be
 * read and edited by the user. Use a real backend before going live.
 */

const USERS_KEY = 'curahealth.users';
const SESSION_KEY = 'curahealth.session';

export const DEMO_ACCOUNT = {
  email: 'priya.sharma@curahealth.in',
  phone: '9876543210',
  password: '123456'
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const hashPassword = async (password) => {
  const bytes = new TextEncoder().encode(`curahealth:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

const readUsers = () => {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
  } catch {
    return [];
  }
};

const writeUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

/** Keep only the last 10 digits so "+91 98765 43210" and "9876543210" match. */
export const normalizePhone = (value) => value.replace(/\D/g, '').slice(-10);

const formatPhone = (digits) => `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;

const toPublicUser = ({ passwordHash: _passwordHash, ...user }) => user;

/** Create the demo account, or refresh its details if they changed. */
const ensureDemoAccount = async () => {
  const users = readUsers();
  const demo = {
    id: 'usr_001',
    name: 'Priya Sharma',
    email: DEMO_ACCOUNT.email,
    phone: formatPhone(DEMO_ACCOUNT.phone),
    isDemo: true,
    passwordHash: await hashPassword(DEMO_ACCOUNT.password)
  };
  const index = users.findIndex((u) => u.isDemo || u.email === DEMO_ACCOUNT.email);
  if (index === -1) {
    users.push({ ...demo, createdAt: new Date().toISOString() });
  } else {
    users[index] = { ...users[index], ...demo };
  }
  writeUsers(users);
};

export class AuthError extends Error {
  constructor(message, field = null) {
    super(message);
    this.field = field;
  }
}

export const authService = {
  /** Returns the logged-in user, or null. */
  getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  },

  async login({ identifier, password }) {
    await ensureDemoAccount();
    await delay(700);

    const id = identifier.trim().toLowerCase();
    const phone = normalizePhone(id);
    const user = readUsers().find(
      (u) => u.email === id || (phone.length === 10 && normalizePhone(u.phone) === phone)
    );

    if (!user || user.passwordHash !== (await hashPassword(password))) {
      throw new AuthError('Incorrect email/mobile number or password.');
    }

    const session = toPublicUser(user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },

  async register({ name, email, phone, password }) {
    await ensureDemoAccount();
    await delay(900);

    const users = readUsers();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normalizePhone(phone);

    if (users.some((u) => u.email === cleanEmail)) {
      throw new AuthError('An account with this email already exists.', 'email');
    }
    if (users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
      throw new AuthError('An account with this mobile number already exists.', 'phone');
    }

    const user = {
      id: `usr_${Date.now()}`,
      name: name.trim().replace(/\s+/g, ' '),
      email: cleanEmail,
      phone: formatPhone(cleanPhone),
      isDemo: false,
      createdAt: new Date().toISOString(),
      passwordHash: await hashPassword(password)
    };
    writeUsers([...users, user]);

    const session = toPublicUser(user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  },

  async logout() {
    localStorage.removeItem(SESSION_KEY);
  }
};
