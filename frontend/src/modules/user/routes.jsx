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
const DoctorProfilePage = lazy(() => import('./pages/doctors/DoctorProfilePage').then((m) => ({ default: m.DoctorProfilePage })));
const BookAppointmentPage = lazy(() => import('./pages/doctors/BookAppointmentPage').then((m) => ({ default: m.BookAppointmentPage })));
const BookingDetailPage = lazy(() => import('./pages/bookings/BookingDetailPage').then((m) => ({ default: m.BookingDetailPage })));
const CheckoutPage = lazy(() => import('./pages/payments/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const PaymentsPage = lazy(() => import('./pages/payments/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const ReceiptPage = lazy(() => import('./pages/payments/ReceiptPage').then((m) => ({ default: m.ReceiptPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const ConsultationPage = lazy(() => import('./pages/consultation/ConsultationPage').then((m) => ({ default: m.ConsultationPage })));
const RecordsPage = lazy(() => import('./pages/records/RecordsPage').then((m) => ({ default: m.RecordsPage })));
const RecordUploadPage = lazy(() => import('./pages/records/RecordUploadPage').then((m) => ({ default: m.RecordUploadPage })));
const RecordDetailPage = lazy(() => import('./pages/records/RecordDetailPage').then((m) => ({ default: m.RecordDetailPage })));
const ShareRecordsPage = lazy(() => import('./pages/records/ShareRecordsPage').then((m) => ({ default: m.ShareRecordsPage })));
const SharesPage = lazy(() => import('./pages/records/SharesPage').then((m) => ({ default: m.SharesPage })));
const SharePreviewPage = lazy(() => import('./pages/records/SharePreviewPage').then((m) => ({ default: m.SharePreviewPage })));
const LabTestDetailPage = lazy(() => import('./pages/labs/LabTestDetailPage').then((m) => ({ default: m.LabTestDetailPage })));
const LabBookPage = lazy(() => import('./pages/labs/LabBookPage').then((m) => ({ default: m.LabBookPage })));
const LabBookingDetailPage = lazy(() => import('./pages/labs/LabBookingDetailPage').then((m) => ({ default: m.LabBookingDetailPage })));
const ProductPage = lazy(() => import('./pages/pharmacy/ProductPage').then((m) => ({ default: m.ProductPage })));
const PharmacyCheckoutPage = lazy(() => import('./pages/pharmacy/PharmacyCheckoutPage').then((m) => ({ default: m.PharmacyCheckoutPage })));
const InvoicePage = lazy(() => import('./pages/pharmacy/InvoicePage').then((m) => ({ default: m.InvoicePage })));
const HospitalsPage = lazy(() => import('./pages/hospitals/HospitalsPage').then((m) => ({ default: m["HospitalsPage"] })));
const HospitalDetailPage = lazy(() => import('./pages/hospitals/HospitalDetailPage').then((m) => ({ default: m["HospitalDetailPage"] })));
const EmergencyPage = lazy(() => import('./pages/emergency/EmergencyPage').then((m) => ({ default: m["EmergencyPage"] })));
const SevaHomePage = lazy(() => import('./pages/seva/SevaHomePage').then((m) => ({ default: m["SevaHomePage"] })));
const ZeroMoneyPage = lazy(() => import('./pages/seva/ZeroMoneyPage').then((m) => ({ default: m["ZeroMoneyPage"] })));
const SevaApplyPage = lazy(() => import('./pages/seva/SevaApplyPage').then((m) => ({ default: m["SevaApplyPage"] })));
const SevaCasesPage = lazy(() => import('./pages/seva/SevaCasesPage').then((m) => ({ default: m["SevaCasesPage"] })));
const SevaCaseDetailPage = lazy(() => import('./pages/seva/SevaCaseDetailPage').then((m) => ({ default: m["SevaCaseDetailPage"] })));
const SchemesPage = lazy(() => import('./pages/schemes/SchemesPage').then((m) => ({ default: m["SchemesPage"] })));
const SchemeDetailPage = lazy(() => import('./pages/schemes/SchemeDetailPage').then((m) => ({ default: m["SchemeDetailPage"] })));
const SearchPage = lazy(() => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage })));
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
        <Route path="doctors/:doctorId" element={<DoctorProfilePage />} />
        <Route path="doctors/:doctorId/book" element={<BookAppointmentPage />} />
        <Route path="pharmacy" element={<PharmacyPage />} />
        <Route path="pharmacy/checkout" element={<PharmacyCheckoutPage />} />
        <Route path="pharmacy/:productId" element={<ProductPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="hospitals" element={<HospitalsPage />} />
        <Route path="hospitals/:hospitalId" element={<HospitalDetailPage />} />
        <Route path="emergency" element={<EmergencyPage />} />
        <Route path="seva" element={<SevaHomePage />} />
        <Route path="seva/zero-money" element={<ZeroMoneyPage />} />
        <Route path="seva/apply/:programId" element={<SevaApplyPage />} />
        <Route path="seva/cases" element={<SevaCasesPage />} />
        <Route path="seva/cases/:caseId" element={<SevaCaseDetailPage />} />
        <Route path="schemes" element={<SchemesPage />} />
        <Route path="schemes/:schemeId" element={<SchemeDetailPage />} />
        <Route path="records" element={<RecordsPage />} />
        <Route path="records/upload" element={<RecordUploadPage />} />
        <Route path="records/share" element={<ShareRecordsPage />} />
        <Route path="records/shares" element={<SharesPage />} />
        <Route path="records/shares/:shareId/preview" element={<SharePreviewPage />} />
        <Route path="records/:recordId" element={<RecordDetailPage />} />
        <Route path="lab-tests" element={<LabTestsPage />} />
        <Route path="lab-tests/book" element={<LabBookPage />} />
        <Route path="lab-tests/:testId" element={<LabTestDetailPage />} />
        <Route path="lab-bookings/:bookingId" element={<LabBookingDetailPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="bookings/:appointmentId" element={<BookingDetailPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="payments/checkout/:paymentId" element={<CheckoutPage />} />
        <Route path="payments/:paymentId/receipt" element={<ReceiptPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="consultations/:appointmentId" element={<ConsultationPage />} />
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
        <Route path="orders/:orderId/invoice" element={<InvoicePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  </Routes>
  </Suspense>
);
