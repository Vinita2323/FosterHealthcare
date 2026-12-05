import { getToken } from './tokenStore';
import { httpTransport } from './httpTransport';
import { mockTransport } from './mock/server';

/**
 * Picks where API requests go:
 *   VITE_API_ADAPTER=http  -> real backend at VITE_API_BASE_URL
 *   anything else          -> in-browser mock server (default until the backend exists)
 * Screens never call this directly; they use the domain modules in this folder.
 */
export const API_ADAPTER = import.meta.env.VITE_API_ADAPTER === 'http' ? 'http' : 'mock';

const transport = API_ADAPTER === 'http' ? httpTransport : mockTransport;

let sessionEndedHandler = null;

/** The app registers one function here, called when the server says the signed-in session has ended. */
export const onSessionEnded = (handler) => {
  sessionEndedHandler = handler;
  return () => {
    if (sessionEndedHandler === handler) sessionEndedHandler = null;
  };
};

export const request = async (method, path, body) => {
  const token = getToken();
  try {
    return await transport({ method, path, body, token });
  } catch (err) {
    // A rejected token means the user must sign in again — whichever screen made the call.
    if (token && err?.status === 401 && (err.code === 'session_expired' || err.code === 'unauthorized')) {
      sessionEndedHandler?.(err);
    }
    throw err;
  }
};
