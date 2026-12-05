/**
 * Storage for the in-browser mock server.
 *
 * Shared tables (users, sessions, slot locks) live under `curahealth:v1:<table>`.
 * Everything that belongs to a user lives under `curahealth:v1:u:<userId>:<table>`,
 * so one account can never read another account's data.
 */
const PREFIX = 'curahealth:v1';

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(`${PREFIX}:${key}`);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const write = (key, value) => localStorage.setItem(`${PREFIX}:${key}`, JSON.stringify(value));

export const sharedTable = {
  get: (name, fallback) => read(name, fallback),
  set: (name, value) => write(name, value)
};

export const userTable = (userId) => ({
  get: (name, fallback) => read(`u:${userId}:${name}`, fallback),
  set: (name, value) => write(`u:${userId}:${name}`, value)
});

/** Random hex string. Works on plain-http pages too (unlike crypto.randomUUID). */
export const randomHex = (bytes = 16) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');

export const newId = (prefix) => `${prefix}_${randomHex(12)}`;

/** Short, readable order number such as ORD-7F3A9C21E4. */
export const newOrderNumber = () => `ORD-${randomHex(5).toUpperCase()}`;
