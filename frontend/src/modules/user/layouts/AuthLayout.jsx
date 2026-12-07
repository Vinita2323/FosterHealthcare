import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { BrandLogo } from '../../../components/common/BrandLogo';
import fosterLogo from '/foster-logo.png';
import { USER_PAGE_META } from '../paths';

const CURRENT_YEAR = new Date().getFullYear();

const HIGHLIGHTS = [
  { icon: 'stethoscope', title: 'Find a doctor', text: 'Search by specialty and book video or clinic visits' },
  { icon: 'local_pharmacy', title: 'Order medicines', text: 'Browse medicines and track your orders' },
  { icon: 'biotech', title: 'Book lab tests', text: 'Choose home collection or a lab visit' },
  { icon: 'family_restroom', title: 'For your whole family', text: 'Book for yourself or a family member' }
];

/**
 * Login / Register page.
 * Desktop: brand panel (left) + form (right). Mobile: form only.
 */
export const AuthLayout = () => {
  const { pathname } = useLocation();
  const title = USER_PAGE_META[pathname.replace(/\/+$/, '')]?.title ?? 'Account';

  useEffect(() => {
    document.title = `${title} | Foster Healthcare`;
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2 bg-white">
      {/* Brand panel — desktop only */}
      <aside className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 xl:p-16 bg-gradient-to-br from-[#0a3d7a] via-[#0a5fc0] to-[#0a3d7a] text-white">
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

        <p className="relative text-xs text-white/50">© {CURRENT_YEAR} Foster Healthcare · 24×7 Helpline 1800-123-4567</p>
      </aside>

      {/* Form panel */}
      <main style={{ "--color-primary": "#0a5fc0", "--color-primary-container": "#084f9f", "--color-primary-fixed": "#eaf2fd" }} className="min-h-screen lg:min-h-0 flex flex-col bg-[#f3f7fc]">
        <div className="flex-1 flex items-center justify-center px-margin py-6 sm:px-8 lg:py-12">
          <div className="w-full max-w-[440px]">
            {/* Form card */}
            <div className="bg-white rounded-xl border border-[#dbe3ec] shadow-[0_2px_10px_rgba(10,61,122,0.06)] px-4 pb-5 pt-3 lg:px-8 lg:pb-8">
              <div className="flex justify-center mb-3">
                <img src={fosterLogo} alt="Foster Healthcare" width="96" height="96" className="w-24 h-24 object-contain" />
              </div>
              <Outlet />
            </div>

            <p className="mt-2 text-[11px] text-center text-[#a0acb5] flex items-center justify-center gap-1.5">
              <span className="material-symbols-outlined text-[14px]">info</span>
              Prototype: accounts are stored only in this browser
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
