import { createContext, useContext } from 'react';

/**
 * The patient app's shared state, split by concern:
 *   useUi      – navigation helper, toasts, which modal is open, chosen area
 *   useAuth    – the signed-in account, login/register/logout
 *   usePatient – the user's profile, family members and the member being booked for
 *   useCart    – the medicine cart
 * Providers live in the *Provider.jsx files next to this one.
 */
const createStore = (hookName) => {
  const Context = createContext(null);
  const useStore = () => {
    const value = useContext(Context);
    if (!value) throw new Error(`${hookName} must be used inside HealthProvider`);
    return value;
  };
  return [Context, useStore];
};

export const [UiContext, useUi] = createStore('useUi');
export const [AuthContext, useAuth] = createStore('useAuth');
export const [PatientContext, usePatient] = createStore('usePatient');
export const [CartContext, useCart] = createStore('useCart');
