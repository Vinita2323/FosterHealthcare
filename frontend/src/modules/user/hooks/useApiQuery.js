import { useEffect, useReducer } from 'react';

/**
 * Minimal data-fetching hook with a shared cache.
 * Components asking for the same key share one request and one result.
 * Keys for a user's own data must start with `user:<userId>:` so they can be
 * cleared on logout and can never be served to another account.
 */
const entries = new Map();

const getEntry = (key) => {
  if (!entries.has(key)) {
    entries.set(key, { status: 'idle', data: undefined, error: null, fetcher: null, generation: 0, listeners: new Set() });
  }
  return entries.get(key);
};

const notify = (entry) => entry.listeners.forEach((listener) => listener());

const load = (key) => {
  const entry = getEntry(key);
  if (!entry.fetcher) return;
  const generation = ++entry.generation;
  entry.status = 'loading';
  entry.error = null;
  notify(entry);
  entry.fetcher().then(
    (data) => {
      if (generation !== entry.generation) return;
      entry.status = 'success';
      entry.data = data;
      notify(entry);
    },
    (error) => {
      if (generation !== entry.generation) return;
      entry.status = 'error';
      entry.error = error;
      notify(entry);
    }
  );
};

/**
 * const { data, error, isLoading, reload } = useApiQuery('doctors', doctorsApi.list);
 * Pass `null` as the key to skip loading (e.g. while logged out).
 */
export const useApiQuery = (key, fetcher) => {
  const [, rerender] = useReducer((n) => n + 1, 0);
  const entry = key ? getEntry(key) : null;
  if (entry) entry.fetcher = fetcher;

  useEffect(() => {
    if (!key) return undefined;
    const current = getEntry(key);
    current.listeners.add(rerender);
    if (current.status === 'idle') load(key);
    return () => current.listeners.delete(rerender);
  }, [key]);

  return {
    data: entry?.data,
    error: entry?.status === 'error' ? entry.error : null,
    isLoading: !!entry && entry.data === undefined && entry.status !== 'error',
    isRefreshing: entry?.status === 'loading' && entry.data !== undefined,
    reload: () => key && load(key)
  };
};

/** Reload every cached query whose key starts with `prefix`. */
export const invalidateQueries = (prefix) => {
  entries.forEach((entry, key) => {
    if (!key.startsWith(prefix)) return;
    if (entry.listeners.size > 0) load(key);
    else entries.delete(key);
  });
};

/** Drop all cached data belonging to any user (call on logout). */
export const clearUserQueries = () => {
  entries.forEach((entry, key) => {
    if (!key.startsWith('user:')) return;
    entry.generation++;
    entry.status = 'idle';
    entry.data = undefined;
    entry.error = null;
    if (entry.listeners.size === 0) entries.delete(key);
  });
};
