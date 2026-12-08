import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router';
import { HealthProvider } from './modules/user/context/HealthContext';
import { UserRoutes } from './modules/user/routes';
import { USER_BASE } from './modules/user/paths';
import { DoctorRoutes } from './modules/Doctor/routes';
import { DOCTOR_BASE } from './modules/Doctor/paths';

/**
 * App root. Each module owns a URL prefix:
 *   /user/*  → patient-facing app (src/modules/user)
 * Add future modules (e.g. /admin/*, /doctor/*) as sibling routes here.
 */
export default function App() {
  return (
    <BrowserRouter>
      <HealthProvider>
        <Routes>
          <Route path="/" element={<Navigate to={USER_BASE} replace />} />
          <Route path={`${USER_BASE}/*`} element={<UserRoutes />} />
          <Route path={`${DOCTOR_BASE}/*`} element={<DoctorRoutes />} />
          <Route path="*" element={<Navigate to={USER_BASE} replace />} />
        </Routes>
      </HealthProvider>
    </BrowserRouter>
  );
}
