import React from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { DoctorProvider, useDoctor } from './context/DoctorContext';
import { DOCTOR_PATHS } from './paths';
import { DoctorLayout } from './layouts/DoctorLayout';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { StatusPage } from './pages/StatusPage';
import { HomePage } from './pages/HomePage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { AppointmentDetailPage } from './pages/AppointmentDetailPage';
import { ConsultationPage } from './pages/ConsultationPage';
import { PrescriptionsPage, RxDetailPage, WriteRxPage } from './pages/PrescriptionPages';
import { AvailabilityPage } from './pages/AvailabilityPage';
import { ProfilePage } from './pages/ProfilePage';
import { EarningsPage } from './pages/EarningsPage';
import { PatientsPage } from './pages/PatientsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SupportPage } from './pages/SupportPage';

/** Signed-out visitors go to login. A doctor who has not filled the profile yet is sent to onboarding. */
const Guard = () => {
  const { doctor } = useDoctor();
  const { pathname } = useLocation();
  if (!doctor) return <Navigate to={DOCTOR_PATHS.login} replace />;
  const free = [DOCTOR_PATHS.onboarding, DOCTOR_PATHS.status, DOCTOR_PATHS.profile];
  if (doctor.status === 'draft' && !doctor.name && !free.includes(pathname)) return <Navigate to={DOCTOR_PATHS.onboarding} replace />;
  return <DoctorLayout />;
};

const LoginGate = () => {
  const { doctor } = useDoctor();
  return doctor ? <Navigate to={DOCTOR_PATHS.home} replace /> : <LoginPage />;
};

export const DoctorRoutes = () => (
  <DoctorProvider>
    <Routes>
      <Route path="login" element={<LoginGate />} />
      <Route element={<Guard />}>
        <Route index element={<HomePage />} />
        <Route path="onboarding" element={<OnboardingPage />} />
        <Route path="status" element={<StatusPage />} />
        <Route path="appointments" element={<AppointmentsPage />} />
        <Route path="appointments/:id" element={<AppointmentDetailPage />} />
        <Route path="consult/:id" element={<ConsultationPage />} />
        <Route path="patients" element={<PatientsPage />} />
        <Route path="prescriptions" element={<PrescriptionsPage />} />
        <Route path="prescriptions/new/:apptId" element={<WriteRxPage />} />
        <Route path="prescriptions/:id" element={<RxDetailPage />} />
        <Route path="availability" element={<AvailabilityPage />} />
        <Route path="earnings" element={<EarningsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="support" element={<SupportPage />} />
        <Route path="*" element={<Navigate to={DOCTOR_PATHS.home} replace />} />
      </Route>
    </Routes>
  </DoctorProvider>
);
