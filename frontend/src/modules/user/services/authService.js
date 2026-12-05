/**
 * Kept for compatibility with older imports. Authentication now goes through the
 * API layer (services/api) and the AuthProvider; use `useAuth()` in components.
 */
import { authApi, ApiError } from './api';

export { DEMO_ACCOUNT } from './api/mock/demoAccount';

/** Keep only the last 10 digits so "+91 98765 43210" and "9876543210" match. */
export const normalizePhone = (value) => value.replace(/\D/g, '').slice(-10);

/** Older name for ApiError (has `.field` for form errors). */
export const AuthError = ApiError;

export const authService = {
  login: authApi.login,
  register: authApi.register,
  logout: authApi.logout
};
