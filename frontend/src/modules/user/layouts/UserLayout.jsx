import React, { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useHealth } from '../context/HealthContext';
import { USER_PATHS, getPageMeta } from '../paths';
import { BrandLogo } from '../../../components/common/BrandLogo';
import { Header } from '../components/layout/Header';
import { BottomNav } from '../components/layout/BottomNav';
import { DoctorBookingSheet } from '../components/modals/DoctorBookingSheet';
import { CartDrawer } from '../components/modals/CartDrawer';
import { VideoRoomModal } from '../components/modals/VideoRoomModal';
import { EmergencySosModal } from '../components/modals/EmergencySosModal';
import { PrescriptionModal } from '../components/modals/PrescriptionModal';

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Shell for every logged-in user page.
 * - Mobile / tablet (< lg): app-style header + bottom tab bar.
 * - Desktop (>= lg): website navbar + footer.
 * The current page renders in <Outlet />.
 */
export const UserLayout = () => {
  const { pathname } = useLocation();
  const meta = getPageMeta(pathname) ?? { title: 'Page not found' };

  // New page: start at the top and update the browser tab title.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    document.title = `${meta.title} | CuraHealth`;
  }, [meta.title]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface antialiased">
      <Header showBack={!!meta.showBack} title={meta.mobileTitle ? meta.title : null} />

      <main className="flex-1 w-full max-w-7xl mx-auto lg:px-6 flex flex-col relative">
        <Outlet />
      </main>

      <SiteFooter />
      <BottomNav />
      <Toast />

      {/* Global modals */}
      <DoctorBookingSheet />
      <CartDrawer />
      <VideoRoomModal />
      <EmergencySosModal />
      <PrescriptionModal />
    </div>
  );
};

const Toast = () => {
  const { toast } = useHealth();
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-20 lg:top-24 inset-x-4 z-[60] pointer-events-none transition-all duration-300 flex justify-center ${
        toast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
      }`}
    >
      <div className="bg-on-surface text-surface text-xs sm:text-sm px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 border border-surface-container">
        <span className="material-symbols-outlined text-primary-fixed text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
          check_circle
        </span>
        <span className="font-medium text-white">{toast.message}</span>
      </div>
    </div>
  );
};

const FOOTER_COLUMNS = [
  {
    title: 'Services',
    links: [
      { label: 'Consult a Doctor', to: USER_PATHS.doctors },
      { label: 'Order Medicines', to: USER_PATHS.pharmacy },
      { label: 'Book Lab Tests', to: USER_PATHS.labs }
    ]
  },
  {
    title: 'My Account',
    links: [
      { label: 'My Bookings', to: USER_PATHS.bookings },
      { label: 'Health Profile', to: USER_PATHS.profile },
      { label: 'ABHA Health ID', to: USER_PATHS.profile }
    ]
  }
];

const SiteFooter = () => {
  const { setIsSosModalOpen } = useHealth();

  return (
    <footer className="hidden lg:block mt-16 bg-inverse-surface text-inverse-on-surface">
      <div className="max-w-7xl mx-auto px-10 py-12 grid grid-cols-4 gap-10">
        <div className="col-span-2 flex flex-col gap-4 max-w-sm">
          <BrandLogo dark to={USER_PATHS.home} />
          <p className="text-sm text-white/70 leading-relaxed">
            Consult verified doctors, order genuine medicines and book NABL-certified lab tests —
            all from one place.
          </p>
          <div className="flex items-center gap-4 text-xs text-white/60">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-primary-fixed-dim">verified_user</span>
              ABHA Integrated
            </span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-primary-fixed-dim">lock</span>
              256-bit Encrypted
            </span>
          </div>
        </div>

        {FOOTER_COLUMNS.map((col) => (
          <div key={col.title} className="flex flex-col gap-3">
            <h4 className="text-sm font-bold text-white">{col.title}</h4>
            {col.links.map((link) => (
              <Link key={link.label} to={link.to} className="text-sm text-white/70 hover:text-white transition-colors">
                {link.label}
              </Link>
            ))}
            {col.title === 'Services' && (
              <button
                type="button"
                onClick={() => setIsSosModalOpen(true)}
                className="text-left text-sm text-white/70 hover:text-white transition-colors"
              >
                Emergency SOS
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-10 py-5 flex items-center justify-between text-xs text-white/50">
          <span>© {CURRENT_YEAR} CuraHealth. All rights reserved.</span>
          <span>24×7 Helpline: 1800-123-4567</span>
        </div>
      </div>
    </footer>
  );
};
