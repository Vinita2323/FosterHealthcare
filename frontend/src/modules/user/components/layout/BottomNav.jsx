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
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-white border-t border-surface-container"
    >
      <div className="flex items-center justify-around h-14 px-1.5 w-full">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 h-full py-1 gap-0.5 transition-all group min-w-[52px] active:scale-95 outline-none rounded-none ${
                isActive ? 'text-[#0a5fc0]' : 'text-on-surface-variant hover:text-on-surface'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`w-10 h-6 rounded-full flex items-center justify-center transition-colors relative ${
                    isActive ? 'bg-[#eaf2fd]' : 'group-hover:bg-surface-container'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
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
                <span className={`text-[11px] leading-none pb-0.5 border-b-2 ${isActive ? 'font-bold border-[#0a5fc0]' : 'font-medium border-transparent'}`}>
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
