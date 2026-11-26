/** Every URL in the user module. Use these instead of hard-coding paths. */
export const USER_BASE = '/user';

export const USER_PATHS = {
  home: USER_BASE,
  doctors: `${USER_BASE}/doctors`,
  pharmacy: `${USER_BASE}/pharmacy`,
  labs: `${USER_BASE}/lab-tests`,
  bookings: `${USER_BASE}/bookings`,
  profile: `${USER_BASE}/profile`,
  orders: `${USER_BASE}/orders`,
  login: `${USER_BASE}/login`,
  register: `${USER_BASE}/register`
};

/** URL of a single order's page, e.g. /user/orders/ORD-482913 */
export const orderPath = (orderId) => `${USER_PATHS.orders}/${encodeURIComponent(orderId)}`;

/**
 * Per-page settings for the layout.
 * title     – browser tab title, and the mobile header title when `mobileTitle` is true
 * showBack  – show a back arrow in the mobile header
 */
export const USER_PAGE_META = {
  [USER_PATHS.home]: { title: 'Home' },
  [USER_PATHS.doctors]: { title: 'Find Doctors', mobileTitle: true, showBack: true },
  [USER_PATHS.pharmacy]: { title: 'Pharmacy' },
  [USER_PATHS.labs]: { title: 'Lab Tests' },
  [USER_PATHS.bookings]: { title: 'My Bookings', mobileTitle: true },
  [USER_PATHS.profile]: { title: 'My Profile', mobileTitle: true },
  [USER_PATHS.orders]: { title: 'My Orders', mobileTitle: true, showBack: true },
  [USER_PATHS.login]: { title: 'Log In' },
  [USER_PATHS.register]: { title: 'Create Account' }
};

/** Page settings for a URL, including dynamic pages such as /user/orders/:orderId. */
export const getPageMeta = (pathname) => {
  const path = pathname.replace(/\/+$/, '') || USER_PATHS.home;
  if (USER_PAGE_META[path]) return USER_PAGE_META[path];
  if (path.startsWith(`${USER_PATHS.orders}/`)) return { title: 'Order Details', mobileTitle: true, showBack: true };
  return null;
};
