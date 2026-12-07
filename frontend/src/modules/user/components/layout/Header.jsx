import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useNotifications } from '../../hooks/queries';
import { useCart, usePatient, useUi } from '../../context/contexts';
import { USER_PATHS } from '../../paths';
import { BrandLogo } from '../../../../components/common/BrandLogo';
import { UserAvatar } from '../../../../components/common/UserAvatar';
import { MemberSwitcher } from '../common/MemberSwitcher';

const LOCATIONS = [
  'Indiranagar, Bengaluru',
  'Koramangala, Bengaluru',
  'HSR Layout, Bengaluru',
  'Whitefield, Bengaluru',
  'Jayanagar, Bengaluru'
];

const NAV_LINKS = [
  { to: USER_PATHS.home, label: 'Home', end: true },
  { to: USER_PATHS.doctors, label: 'Doctors' },
  { to: USER_PATHS.pharmacy, label: 'Pharmacy' },
  { to: USER_PATHS.labs, label: 'Lab Tests' },
  { to: USER_PATHS.bookings, label: 'My Bookings' }
];

/** Location picker shared by the mobile and desktop headers. */
const LocationPicker = ({ variant = 'mobile' }) => {
  const { activeLocation, setActiveLocation, showToast } = useUi();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={
          variant === 'desktop'
            ? 'flex items-center gap-1.5 h-10 px-3 rounded-full bg-surface-container-low hover:bg-surface-container text-left transition-colors max-w-[150px] xl:max-w-[220px] shrink-0'
            : 'flex items-center gap-0.5 text-left group min-h-[16px] max-w-full'
        }
      >
        <span className="material-symbols-outlined text-[16px] text-primary shrink-0">location_on</span>
        <span
          className={
            variant === 'desktop'
              ? 'text-sm font-medium text-on-surface truncate'
              : 'font-label-sm text-label-sm text-on-surface-variant group-hover:text-on-surface truncate max-w-[170px]'
          }
        >
          {activeLocation}
        </span>
        <span className="material-symbols-outlined text-[16px] text-on-surface-variant shrink-0">expand_more</span>
      </button>

      {open && (
        <div className="absolute top-full mt-2 left-0 w-60 bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container py-1 z-50">
          <div className="px-3 py-1.5 text-[11px] uppercase tracking-wider text-secondary font-bold border-b border-surface-container">
            Deliver to & Consult Near
          </div>
          {LOCATIONS.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => {
                setActiveLocation(loc);
                setOpen(false);
                showToast(`Location set to ${loc}`);
              }}
              className={`w-full text-left px-3 py-2 text-sm font-medium flex items-center justify-between transition-colors ${
                activeLocation === loc
                  ? 'bg-primary/10 text-primary font-bold'
                  : 'text-on-surface hover:bg-surface-container'
              }`}
            >
              <span className="truncate">{loc}</span>
              {activeLocation === loc && <span className="material-symbols-outlined text-[16px]">check</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const IconButton = ({ label, icon, onClick, children }) => (
  <button
    aria-label={label}
    title={label}
    type="button"
    onClick={onClick}
    className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container active:scale-95 transition-all relative"
  >
    <span className="material-symbols-outlined text-[24px]">{icon}</span>
    {children}
  </button>
);

export const Header = ({ showBack = false, title = null, soft = false }) => {
  const { setIsCartDrawerOpen, openEmergency } = useUi();
  const { profile: user, family } = usePatient();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  // Go back if the user navigated here inside the app, otherwise go Home.
  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate(USER_PATHS.home);
  };

  const avatarButton = (
    <NavLink
      to={USER_PATHS.profile}
      aria-label="My profile"
      className={({ isActive }) =>
        `w-10 h-10 rounded-full flex items-center justify-center p-0.5 transition-all active:scale-95 ring-2 ring-white shadow-sm ${
          isActive ? 'ring-primary' : 'hover:ring-primary/30'
        }`
      }
    >
      <UserAvatar user={user} />
    </NavLink>
  );

  const { data: notifications = [], reload: reloadNotifications } = useNotifications();
  // New reminders and confirmations can arrive at any time, so check again whenever the user moves to another page.
  useEffect(() => { reloadNotifications(); }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const unread = notifications.filter((n) => !n.read).length;
  const notificationButton = (
    <Link
      to={USER_PATHS.notifications}
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition-all relative ${title ? 'max-lg:text-white max-lg:hover:bg-white/15 lg:text-on-surface-variant lg:hover:bg-surface-container' : 'text-on-surface-variant hover:bg-surface-container'}`}
    >
      <span className="material-symbols-outlined text-[24px]">notifications</span>
      {unread > 0 && (
        <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-error text-white text-[10px] leading-[18px] text-center font-bold ring-2 ring-white">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  );

  return (
    <header className={`sticky top-0 inset-x-0 z-40 pt-safe lg:pt-0 lg:bg-white lg:backdrop-blur-xl lg:shadow-[0_1px_8px_rgba(8,29,44,0.06)] ${title ? 'max-lg:bg-[#0a5fc0] bg-white' : soft ? 'bg-white border-b border-surface-container' : 'bg-white shadow-[0_1px_8px_rgba(8,29,44,0.06)]'}`}>
      {/* ---------- Mobile / tablet header ---------- */}
      <div className="lg:hidden h-12 px-4 md:px-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {showBack && (
            <button
              aria-label="Go back"
              type="button"
              onClick={goBack}
              className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-white hover:bg-white/15 active:scale-90 transition-all shrink-0"
            >
              <span className="material-symbols-outlined text-[24px]">arrow_back</span>
            </button>
          )}

          {title ? (
            <h1 className="font-headline-sm text-headline-sm text-white font-semibold tracking-tight truncate">
              {title}
            </h1>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <BrandLogo compact to={USER_PATHS.home} />
              <div className="flex flex-col min-w-0">
                <NavLink
                  to={USER_PATHS.home}
                  className="text-[15px] leading-tight font-extrabold tracking-tight text-[#2f8f2a]"
                >
                  Foster <span className="text-on-surface">Healthcare</span>
                </NavLink>
                <LocationPicker />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!title && (
            <Link
              to={USER_PATHS.search}
              aria-label="Search"
              className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[22px]">search</span>
            </Link>
          )}
          {notificationButton}
        </div>
      </div>

      {/* ---------- Desktop website navbar ---------- */}
      <div className="hidden lg:flex max-w-7xl mx-auto h-[72px] px-10 items-center gap-6">
        <BrandLogo to={USER_PATHS.home} />
        <LocationPicker variant="desktop" />

        <nav aria-label="Main" className="flex items-center gap-0.5 xl:gap-1 mx-auto min-w-0">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `relative h-10 px-2.5 xl:px-4 rounded-full text-[14px] xl:text-[15px] whitespace-nowrap flex items-center transition-colors ${
                  isActive
                    ? 'text-primary font-bold bg-primary/10'
                    : 'text-on-surface-variant font-medium hover:text-on-surface hover:bg-surface-container-low'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1 xl:gap-1.5 shrink-0">
          {family.length > 1 && (
            <div className="hidden 2xl:block">
              <MemberSwitcher />
            </div>
          )}
          <button
            type="button"
            onClick={() => openEmergency()}
            aria-label="Emergency SOS"
            className="h-10 px-3 xl:px-4 mr-1 rounded-full bg-error-container text-error font-bold text-sm flex items-center gap-1.5 hover:opacity-90 transition-opacity"
          >
            <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              e911_emergency
            </span>
            <span className="hidden xl:inline">SOS</span>
          </button>

          <IconButton label="Cart" icon="shopping_cart" onClick={() => setIsCartDrawerOpen(true)}>
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] leading-[18px] text-center font-bold ring-2 ring-surface">
                {cartCount}
              </span>
            )}
          </IconButton>
          {notificationButton}
          {avatarButton}
        </div>
      </div>
    </header>
  );
};
