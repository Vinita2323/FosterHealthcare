import React from 'react';
import { UiProvider } from './UiProvider';
import { AuthProvider } from './AuthProvider';
import { PatientProvider } from './PatientProvider';
import { CartProvider } from './CartProvider';

/**
 * Root provider for the patient app. State is split by concern; read it with the
 * hooks in ./contexts.js (useUi, useAuth, usePatient, useCart) and the data hooks
 * in ../hooks/queries.js.
 */
export const HealthProvider = ({ children }) => (
  <UiProvider>
    <AuthProvider>
      <PatientProvider>
        <CartProvider>{children}</CartProvider>
      </PatientProvider>
    </AuthProvider>
  </UiProvider>
);
