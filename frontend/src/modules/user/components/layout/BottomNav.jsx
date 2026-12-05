import React from 'react';
import { NavLink } from 'react-router';
import { useCart } from '../../context/contexts';
import { useAppointments } from '../../hooks/queries';
import { USER_PATHS } from '../../paths';

/** Mobile / tablet bottom tab bar. Each tab is a real link to its page. */
export const BottomNav = () => {
  const { cartCount } = useCart();
  const { data: appointments = [] } = useAppointments();

  const navItems = [
    { to: USER_PATHS.home, label: 'Home', icon: 'home', end: true },
    {
      to: USER_PATHS.bookings,
      label: 'Bookings',
      icon: 'calendar_month',
      badge: appointments.length > 0 ? 'dot' : null
    },
    {
      to: USER_PATHS.pharmacy,
      label: 'Pharmacy',
      icon: 'local_pharmacy',
      badge: cartCount > 0 ? cartCount : null
    },
    { to: USER_PATHS.labs, label: 'Lab Tests', icon: 'biotech' },
    { to: USER_PATHS.profile, label: 'Profile', icon: 'person' }
  ];

  return (
    <nav
      aria-label="Main"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-surface/90 backdrop-blur-xl shadow-[0_-2px_12px_rgba(8,29,44,0.06)] border-t border-surface-container/60"
    >
      <div className="flex items-center justify-around h-16 px-space-xs max-w-xl mx-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 h-full py-space-xs gap-0.5 transition-all group min-w-[56px] active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-xl ${
                isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors relative ${
                    isActive ? 'bg-primary/10' : 'group-hover:bg-surface-container'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[22px]"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  >
                    {item.icon}
                  </span>

                  {item.badge === 'dot' && (
                    <span className="absolute top-0.5 right-1 w-2 h-2 rounded-full bg-primary ring-2 ring-surface animate-pulse"></span>
                  )}

                  {typeof item.badge === 'number' && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-on-primary text-[10px] leading-4 text-center ring-2 ring-surface font-bold">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] leading-none ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
