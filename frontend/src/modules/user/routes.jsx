import React from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router';
import { useHealth } from './context/HealthContext';
import { USER_PATHS } from './paths';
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

/** Pages that need a logged-in user. Remembers where the user was going. */
const RequireAuth = () => {
  const { isLoggedIn } = useHealth();
  const location = useLocation();
  if (!isLoggedIn) {
    return <Navigate to={USER_PATHS.login} replace state={{ from: location }} />;
  }
  return <Outlet />;
};

/**
 * Login / register are only for logged-out users. Once logged in, send the
 * user to the page they originally asked for (or Home).
 */
const GuestOnly = () => {
  const { isLoggedIn } = useHealth();
  const location = useLocation();
  if (isLoggedIn) {
    return <Navigate to={location.state?.from?.pathname || USER_PATHS.home} replace />;
  }
  return <Outlet />;
};

/** Routes mounted under /user/* */
export const UserRoutes = () => (
  <Routes>
    <Route element={<GuestOnly />}>
      <Route element={<AuthLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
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
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:orderId" element={<OrderDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  </Routes>
);
