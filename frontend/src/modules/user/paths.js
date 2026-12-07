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
  settingsPrivacy: `${USER_BASE}/settings/privacy`,
  payments: `${USER_BASE}/payments`,
  notifications: `${USER_BASE}/notifications`,
  records: `${USER_BASE}/records`,
  recordUpload: `${USER_BASE}/records/upload`,
  recordShare: `${USER_BASE}/records/share`,
  recordShares: `${USER_BASE}/records/shares`,
  labBook: `${USER_BASE}/lab-tests/book`,
  pharmacyCheckout: `${USER_BASE}/pharmacy/checkout`,
  search: `${USER_BASE}/search`,
  hospitals: `${USER_BASE}/hospitals`,
  emergency: `${USER_BASE}/emergency`,
  seva: `${USER_BASE}/seva`,
  sevaZeroMoney: `${USER_BASE}/seva/zero-money`,
  sevaCases: `${USER_BASE}/seva/cases`,
  schemes: `${USER_BASE}/schemes`
};

export const hospitalPath = (id) => `${USER_PATHS.hospitals}/${encodeURIComponent(id)}`;
export const sevaApplyPath = (id) => `${USER_PATHS.seva}/apply/${encodeURIComponent(id)}`;
export const sevaCasePath = (id) => `${USER_PATHS.sevaCases}/${encodeURIComponent(id)}`;
export const schemePath = (id) => `${USER_PATHS.schemes}/${encodeURIComponent(id)}`;

export const recordPath = (id) => `${USER_PATHS.records}/${encodeURIComponent(id)}`;
export const sharePreviewPath = (id) => `${USER_PATHS.recordShares}/${encodeURIComponent(id)}/preview`;
export const labTestPath = (id) => `${USER_PATHS.labs}/${encodeURIComponent(id)}`;
export const labBookingPath = (id) => `${USER_BASE}/lab-bookings/${encodeURIComponent(id)}`;
export const productPath = (id) => `${USER_PATHS.pharmacy}/${encodeURIComponent(id)}`;
export const invoicePath = (orderId) => `${USER_PATHS.orders}/${encodeURIComponent(orderId)}/invoice`;

export const doctorPath = (id) => `${USER_PATHS.doctors}/${encodeURIComponent(id)}`;
export const bookDoctorPath = (id, search = '') => `${doctorPath(id)}/book${search}`;
export const bookingPath = (id) => `${USER_PATHS.bookings}/${encodeURIComponent(id)}`;
export const consultationPath = (id) => `${USER_BASE}/consultations/${encodeURIComponent(id)}`;
export const checkoutPath = (paymentId) => `${USER_PATHS.payments}/checkout/${encodeURIComponent(paymentId)}`;
/** Where a payment's item lives, by what it paid for. */
export const refPath = (purpose, refId) =>
  purpose === 'lab' ? labBookingPath(refId) : purpose === 'order' ? orderPath(refId) : bookingPath(refId);

export const receiptPath = (paymentId) => `${USER_PATHS.payments}/${encodeURIComponent(paymentId)}/receipt`;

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
  [USER_PATHS.pharmacy]: { title: 'Pharmacy', mobileTitle: true, showBack: true },
  [USER_PATHS.labs]: { title: 'Lab Tests', mobileTitle: true, showBack: true },
  [USER_PATHS.bookings]: { title: 'My Bookings', mobileTitle: true },
  [USER_PATHS.profile]: { title: 'My Profile', mobileTitle: true, showBack: true },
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
  [USER_PATHS.settingsPrivacy]: { title: 'Privacy & Consents', mobileTitle: true, showBack: true },
  [USER_PATHS.payments]: { title: 'Payments', mobileTitle: true, showBack: true },
  [USER_PATHS.notifications]: { title: 'Notifications', mobileTitle: true, showBack: true },
  [USER_PATHS.records]: { title: 'Health Records', mobileTitle: true, showBack: true },
  [USER_PATHS.recordUpload]: { title: 'Upload Record', mobileTitle: true, showBack: true },
  [USER_PATHS.recordShare]: { title: 'Share Records', mobileTitle: true, showBack: true },
  [USER_PATHS.recordShares]: { title: 'Shared With', mobileTitle: true, showBack: true },
  [USER_PATHS.labBook]: { title: 'Book Lab Tests', mobileTitle: true, showBack: true },
  [USER_PATHS.pharmacyCheckout]: { title: 'Checkout', mobileTitle: true, showBack: true },
  [USER_PATHS.search]: { title: 'Search', mobileTitle: true, showBack: true },
  [USER_PATHS.hospitals]: { title: 'Hospitals', mobileTitle: true, showBack: true },
  [USER_PATHS.emergency]: { title: 'Emergency Help', mobileTitle: true, showBack: true },
  [USER_PATHS.seva]: { title: 'Seva Healthcare', mobileTitle: true, showBack: true },
  [USER_PATHS.sevaZeroMoney]: { title: 'Zero Money Healthcare', mobileTitle: true, showBack: true },
  [USER_PATHS.sevaCases]: { title: 'My Seva Cases', mobileTitle: true, showBack: true },
  [USER_PATHS.schemes]: { title: 'Government Schemes', mobileTitle: true, showBack: true }
};

/** Page settings for a URL, including dynamic pages such as /user/orders/:orderId. */
export const getPageMeta = (pathname) => {
  const path = pathname.replace(/\/+$/, '') || USER_PATHS.home;
  if (USER_PAGE_META[path]) return USER_PAGE_META[path];
  if (path.startsWith(`${USER_PATHS.orders}/`)) return { title: path.endsWith('/invoice') ? 'Invoice' : 'Order Details', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.records}/`)) return { title: 'Record', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.labs}/`)) return { title: 'Lab Test', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_BASE}/lab-bookings/`)) return { title: 'Lab Booking', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.pharmacy}/`)) return { title: 'Medicine', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.doctors}/`)) return path.endsWith('/book') ? { title: 'Book Appointment', mobileTitle: true, showBack: true } : { title: 'Doctor Profile', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.bookings}/`)) return { title: 'Booking Details', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.payments}/checkout/`)) return { title: 'Payment', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.payments}/`)) return { title: 'Receipt', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_BASE}/consultations/`)) return { title: 'Consultation', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.hospitals}/`)) return { title: 'Hospital', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.seva}/apply/`)) return { title: 'Apply for Assistance', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.sevaCases}/`)) return { title: 'Seva Case', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.schemes}/`)) return { title: 'Scheme', mobileTitle: true, showBack: true };
  if (path.startsWith(`${USER_PATHS.family}/`)) return { title: 'Family Member', mobileTitle: true, showBack: true };
  return null;
};
