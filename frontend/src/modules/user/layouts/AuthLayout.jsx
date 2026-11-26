import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { BrandLogo } from '../../../components/common/BrandLogo';
import { USER_PAGE_META } from '../paths';

const CURRENT_YEAR = new Date().getFullYear();

const HIGHLIGHTS = [
  { icon: 'stethoscope', title: '3,500+ verified doctors', text: 'Video or in-clinic consults in 15 minutes' },
  { icon: 'local_pharmacy', title: 'Medicines in 60 minutes', text: 'Genuine medicines with up to 20% off' },
  { icon: 'biotech', title: 'NABL-certified lab tests', text: 'Free sample collection from your home' },
  { icon: 'verified_user', title: 'ABHA integrated & secure', text: 'Your records stay private and encrypted' }
];

/**
 * Login / Register page.
 * Desktop: brand panel (left) + form (right). Mobile: form only.
 */
export const AuthLayout = () => {
  const { pathname } = useLocation();
  const title = USER_PAGE_META[pathname.replace(/\/+$/, '')]?.title ?? 'Account';

  useEffect(() => {
    document.title = `${title} | CuraHealth`;
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2 bg-white">
      {/* Brand panel — desktop only */}
      <aside className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-[#004e49] via-primary to-[#003834] text-white">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-white/5 pointer-events-none" />
        <div className="absolute -left-16 -bottom-32 w-[28rem] h-[28rem] rounded-full bg-primary-fixed/10 pointer-events-none" />

        <div className="relative">
          <BrandLogo dark />
        </div>

        <div className="relative flex flex-col gap-8 max-w-md">
          <div>
            <h2 className="text-[40px] leading-[1.15] font-bold tracking-tight">
              Healthcare for your whole family, in one place.
            </h2>
            <p className="text-white/75 mt-3 text-[17px]">
              Consult doctors, order medicines and book lab tests — anytime, from anywhere.
            </p>
          </div>
          <ul className="flex flex-col gap-4">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title} className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px] text-primary-fixed">{h.icon}</span>
                </span>
                <div>
                  <p className="font-semibold">{h.title}</p>
                  <p className="text-sm text-white/65">{h.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">© {CURRENT_YEAR} CuraHealth · 24×7 Helpline 1800-123-4567</p>
      </aside>

      {/* Form panel */}
      <main className="min-h-screen lg:min-h-0 flex flex-col bg-gradient-to-b from-[#e8f3f2] via-[#f2f7f9] to-[#f5f8fa]">
        <div className="flex-1 flex items-start sm:items-center justify-center px-4 pt-8 pb-8 sm:px-8 lg:py-12">
          <div className="w-full max-w-[440px]">
            <div className="lg:hidden flex justify-center mb-6">
              <BrandLogo />
            </div>

            {/* Form card */}
            <div className="bg-white rounded-2xl border border-[#e2e9ec] shadow-[0_10px_40px_-12px_rgba(8,29,44,0.15)] px-5 py-7 sm:px-8 sm:py-9">
              <Outlet />
            </div>

            <p className="mt-6 text-xs text-center text-[#8a979c] flex items-center justify-center gap-1.5">
              <span className="material-symbols-outlined text-[14px]">lock</span>
              Your health data is encrypted and private
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
