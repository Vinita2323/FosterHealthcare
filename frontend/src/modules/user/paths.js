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
  register: `${USER_BASE}/register`,
  verifyOtp: `${USER_BASE}/verify-otp`,
  forgotPassword: `${USER_BASE}/forgot-password`,
  profileEdit: `${USER_BASE}/profile/edit`,
  emergencyContacts: `${USER_BASE}/profile/emergency-contacts`,
  family: `${USER_BASE}/family`,
  settings: `${USER_BASE}/settings`,
  settingsNotifications: `${USER_BASE}/settings/notifications`,
  settingsPrivacy: `${USER_BASE}/settings/privacy`
};

/** URL of one family member's page, e.g. /user/family/mem_ab12 */
export const familyMemberPath = (memberId) => `${USER_PATHS.family}/${encodeURIComponent(memberId)}`;

/** Where to go after logging in: the page the user was sent away from, or Home. */
export const fromPath = (location) => {
  const from = location?.state?.from;
  return from?.pathname ? `${from.pathname}${from.search || ''}${from.hash || ''}` : USER_PATHS.home;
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
  [USER_PATHS.register]: { title: 'Create Account' },
  [USER_PATHS.verifyOtp]: { title: 'Verify Mobile Number' },
  [USER_PATHS.forgotPassword]: { title: 'Reset Password' },
  [USER_PATHS.profileEdit]: { title: 'Edit Profile', mobileTitle: true, showBack: true },
  [USER_PATHS.emergencyContacts]: { title: 'Emergency Contacts', mobileTitle: true, showBack: true },
  [USER_PATHS.family]: { title: 'Family Members', mobileTitle: true, showBack: true },
  [USER_PATHS.settings]: { title: 'Settings', mobileTitle: true, showBack: true },
  [USER_PATHS.settingsNotifications]: { title: 'Notification Settings', mobileTitle: true, showBack: true },
  [USER_PATHS.settingsPrivacy]: { title: 'Privacy & Consents', mobileTitle: true, showBack: true }
};

/** Page settings for a URL, including dynamic pages such as /user/orders/:orderId. */
export const getPageMeta = (pathname) => {
  const path = pathname.replace(/\/+$/, '') || USER_PATHS.home;
  if (USER_PAGE_META[path]) return USER_PAGE_META[path];
  if (path.startsWith(`${USER_PATHS.orders}/`)) return { title: 'Order Details', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.family}/`)) return { title: 'Family Member', mobileTitle: true, showBack: true };
  return null;
};
