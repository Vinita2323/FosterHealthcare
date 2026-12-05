import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router';
import { useAuth, usePatient } from './context/contexts';
import { FullPageError, FullPageLoader } from './components/feedback/StatusViews';
import { USER_PATHS, fromPath } from './paths';
import { UserLayout } from './layouts/UserLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { HomePage } from './pages/HomePage';
import { DoctorsPage } from './pages/DoctorsPage';
import { PharmacyPage } from './pages/PharmacyPage';
import { LabTestsPage } from './pages/LabTestsPage';
import { BookingsPage } from './pages/BookingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { VerifyOtpPage } from './pages/auth/VerifyOtpPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

const ProfileEditPage = lazy(() => import('./pages/profile/ProfileEditPage').then((m) => ({ default: m.ProfileEditPage })));
const EmergencyContactsPage = lazy(() => import('./pages/profile/EmergencyContactsPage').then((m) => ({ default: m.EmergencyContactsPage })));
const FamilyPage = lazy(() => import('./pages/family/FamilyPage').then((m) => ({ default: m.FamilyPage })));
const FamilyMemberPage = lazy(() => import('./pages/family/FamilyMemberPage').then((m) => ({ default: m.FamilyMemberPage })));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const NotificationSettingsPage = lazy(() => import('./pages/settings/NotificationSettingsPage').then((m) => ({ default: m.NotificationSettingsPage })));
const PrivacyPage = lazy(() => import('./pages/settings/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));

/**
 * Pages that need a logged-in user. Remembers where the user was going, and
 * waits until that user's own profile and family have loaded.
 */
const RequireAuth = () => {
  const { status, logout } = useAuth();
  const { profile, selectedPatient, isLoading, error, reload } = usePatient();
  const location = useLocation();

  if (status === 'checking') return <FullPageLoader />;
  if (status !== 'authenticated') {
    return <Navigate to={USER_PATHS.login} replace state={{ from: location }} />;
  }
  if (error && !profile) return <FullPageError error={error} onRetry={reload} onLogout={logout} />;
  if (isLoading || !profile || !selectedPatient) return <FullPageLoader />;
  return <Outlet />;
};

/**
 * Login / register are only for logged-out users. Once logged in, send the
 * user to the page they originally asked for (or Home).
 */
const GuestOnly = () => {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'checking') return <FullPageLoader />;
  if (status === 'authenticated') {
    return <Navigate to={fromPath(location)} replace />;
  }
  return <Outlet />;
};

/** Routes mounted under /user/* */
export const UserRoutes = () => (
  <Suspense fallback={<FullPageLoader />}>
  <Routes>
    <Route element={<GuestOnly />}>
      <Route element={<AuthLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-otp" element={<VerifyOtpPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
      </Route>
    </Route>

    <Route element={<RequireAuth />}>
      <Route element={<UserLayout />}>
        <Route index element={<HomePage />} />
        <Route path="doctors" element={<DoctorsPage />} />
        <Route path="pharmacy" element={<PharmacyPage />} />
        <Route path="lab-tests" element={<LabTestsPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="profile/edit" element={<ProfileEditPage />} />
        <Route path="profile/emergency-contacts" element={<EmergencyContactsPage />} />
        <Route path="family" element={<FamilyPage />} />
        <Route path="family/:memberId" element={<FamilyMemberPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="settings/notifications" element={<NotificationSettingsPage />} />
        <Route path="settings/privacy" element={<PrivacyPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:orderId" element={<OrderDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  </Routes>
  </Suspense>
);
