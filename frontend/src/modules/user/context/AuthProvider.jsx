import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { USER_PATHS } from '../paths';
import { authApi, onSessionEnded } from '../services/api';
import { clearUserQueries } from '../hooks/useApiQuery';
import { SESSION } from '../constants/config';
import { AuthContext, useUi } from './contexts';

const firstName = (name) => (name || '').split(' ')[0];

const IDLE_MS = SESSION.IDLE_MINUTES * 60 * 1000;
const KEEPALIVE_MS = 5 * 60 * 1000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'];

/**
 * The signed-in account.
 * status: 'checking' (validating a saved token) | 'authenticated' | 'anonymous'
 * sessionExpired: true after the session ended on its own (idle timeout or expiry), so
 * the login page can say so. The page the user was on is restored after logging in again.
 */
export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  const { showToast, resetUi } = useUi();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (authApi.hasToken() ? 'checking' : 'anonymous'));
  const [sessionExpired, setSessionExpired] = useState(false);
  const lastActivity = useRef(0);
  const lastKeepalive = useRef(0);

  /** Sign out locally and show the "Session expired" message. */
  const endSession = useCallback(() => {
    authApi.forgetSession();
    resetUi();
    clearUserQueries();
    setUser(null);
    setSessionExpired(true);
    setStatus('anonymous');
  }, [resetUi]);

  // The server rejecting the token on any call means the session is over.
  useEffect(() => onSessionEnded(() => endSession()), [endSession]);

  // Restore the session from a saved token.
  useEffect(() => {
    if (status !== 'checking') return undefined;
    let cancelled = false;
    authApi.me().then(
      (me) => {
        if (cancelled) return;
        setUser(me);
        setStatus('authenticated');
      },
      (err) => {
        if (cancelled) return;
        // A rejected or expired token means logged out. Other errors (e.g. offline) also
        // fall back to the login screen so the app never shows stale data.
        if (err?.status === 401) {
          authApi.forgetSession();
          if (err.code === 'session_expired') setSessionExpired(true);
        }
        setStatus('anonymous');
      }
    );
    return () => {
      cancelled = true;
    };
  }, [status]);

  // Sign out an idle user, and tell the server the user is still around while active.
  useEffect(() => {
    if (status !== 'authenticated') return undefined;
    lastActivity.current = Date.now();
    const onActivity = () => {
      lastActivity.current = Date.now();
    };
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, onActivity, { passive: true }));

    const tick = () => {
      const now = Date.now();
      if (now - lastActivity.current > IDLE_MS) {
        endSession();
        return;
      }
      if (now - lastKeepalive.current > KEEPALIVE_MS && now - lastActivity.current < KEEPALIVE_MS) {
        lastKeepalive.current = now;
        authApi.keepalive().catch(() => {});
      }
    };
    const timer = setInterval(tick, 30 * 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, onActivity));
      document.removeEventListener('visibilitychange', tick);
      clearInterval(timer);
    };
  }, [status, endSession]);

  const startSession = useCallback((me, message) => {
    clearUserQueries();
    setUser(me);
    setSessionExpired(false);
    setStatus('authenticated');
    showToast(message(firstName(me.name)));
    return me;
  }, [showToast]);

  const login = useCallback(
    async (credentials) => startSession(await authApi.login(credentials), (n) => `Welcome back, ${n}!`),
    [startSession]
  );

  const loginWithOtp = useCallback(
    async (details) => startSession(await authApi.loginWithOtp(details), (n) => `Welcome back, ${n}!`),
    [startSession]
  );

  const register = useCallback(
    async (details) => startSession(await authApi.register(details), (n) => `Welcome to Foster Healthcare, ${n}!`),
    [startSession]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Logging out locally is enough if the server can't be reached.
    }
    resetUi();
    clearUserQueries();
    setUser(null);
    setSessionExpired(false);
    setStatus('anonymous');
    navigate(USER_PATHS.login, { replace: true });
  }, [navigate, resetUi]);

  const value = useMemo(
    () => ({
      user,
      status,
      isLoggedIn: status === 'authenticated',
      sessionExpired,
      login,
      loginWithOtp,
      register,
      logout,
      /** Use after the server returns the updated account (profile edit, phone change). */
      updateUser: setUser
    }),
    [user, status, sessionExpired, login, loginWithOtp, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
