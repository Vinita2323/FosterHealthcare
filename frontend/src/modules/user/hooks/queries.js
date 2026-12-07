/**
 * Data hooks used by screens. Catalogue data is shared; everything else is
 * cached per signed-in user (keys start with `user:<id>:`).
 */
import { useApiQuery, invalidateQueries } from './useApiQuery';
import { useAuth } from '../context/contexts';
import {
  addressesApi,
  appointmentsApi,
  emergencyContactsApi,
  doctorsApi,
  notificationsApi,
  paymentsApi,
  prescriptionsApi,
  recordsApi,
  sharesApi,
  familyApi,
  labsApi,
  ordersApi,
  pharmacyApi,
  privacyApi,
  profileApi,
  hospitalsApi,
  sevaApi,
  emergencyApi,
  contentApi
} from '../services/api';

// --- Catalogue (sample data, same for everyone) ---
export const useSpecialties = () => useApiQuery('catalogue:specialties', doctorsApi.specialties);
export const useDoctors = () => useApiQuery('catalogue:doctors', doctorsApi.list);
export const useDoctor = (id) => useApiQuery(`catalogue:doctor:${id}`, () => doctorsApi.get(id));
export const useAvailability = (id, from, days) => useApiQuery(`catalogue:availability:${id}:${from}:${days}`, () => doctorsApi.getAvailability(id, { from, days }));
export const useProducts = () => useApiQuery('catalogue:products', pharmacyApi.products);
export const useHospitals = (filters = {}) => useApiQuery(`catalogue:hospitals:${JSON.stringify(filters)}`, () => hospitalsApi.list(filters));
export const useHospital = (id) => useApiQuery(`catalogue:hospital:${id}`, () => hospitalsApi.get(id));
export const useSevaProgrammes = () => useApiQuery('catalogue:seva', sevaApi.programmes);
export const useContent = () => useApiQuery('catalogue:content', contentApi.list);
export const useLabCatalogue = () => useApiQuery('catalogue:labs', labsApi.catalogue);

// --- The signed-in user's own data ---
const useUserKey = (name) => {
  const { user } = useAuth();
  return user ? `user:${user.id}:${name}` : null;
};

export const useProfile = () => useApiQuery(useUserKey('profile'), profileApi.get);
export const useAddresses = () => useApiQuery(useUserKey('addresses'), addressesApi.list);
export const useEmergencyContacts = () => useApiQuery(useUserKey('emergencyContacts'), emergencyContactsApi.list);
export const useProfileActivity = () => useApiQuery(useUserKey('profileActivity'), profileApi.activity);
export const useConsents = () => useApiQuery(useUserKey('consents'), privacyApi.consents);
export const useNotificationPrefs = () => useApiQuery(useUserKey('notificationPrefs'), privacyApi.notificationPrefs);
export const useAccountStatus = () => useApiQuery(useUserKey('account'), privacyApi.account);
export const useAppointment = (id) => useApiQuery(useUserKey(`appointment:${id}`), () => appointmentsApi.get(id));
export const usePayments = () => useApiQuery(useUserKey('payments'), paymentsApi.list);
export const usePayment = (id) => useApiQuery(useUserKey(`payment:${id}`), () => paymentsApi.getStatus(id));
export const useNotifications = () => useApiQuery(useUserKey('notifications'), notificationsApi.list);
export const usePrescriptions = (appointmentId) => useApiQuery(useUserKey(`prescriptions:${appointmentId ?? 'all'}`), () => prescriptionsApi.list(appointmentId));
export const useFamily = () => useApiQuery(useUserKey('family'), familyApi.list);
export const useAppointments = () => useApiQuery(useUserKey('appointments'), appointmentsApi.list);
export const useLabBookings = () => useApiQuery(useUserKey('labBookings'), labsApi.listBookings);
export const useSevaCases = () => useApiQuery(useUserKey('sevaCases'), sevaApi.listCases);
export const useSevaCase = (id) => useApiQuery(useUserKey(`sevaCase:${id}`), () => sevaApi.getCase(id));
export const useEmergencyRequests = () => useApiQuery(useUserKey('emergencyRequests'), emergencyApi.listRequests);
export const useOrders = () => useApiQuery(useUserKey('orders'), ordersApi.list);

export const useRecords = (filters = {}) => {
  const suffix = JSON.stringify(filters);
  return useApiQuery(useUserKey(`records:${suffix}`), () => recordsApi.list(filters));
};
export const useRecord = (id) => useApiQuery(useUserKey(`record:${id}`), () => recordsApi.get(id));
export const useRecordAccess = (id) => useApiQuery(useUserKey(`recordAccess:${id}`), () => recordsApi.access(id));
export const useShares = () => useApiQuery(useUserKey('shares'), sharesApi.list);
export const useLabBooking = (id) => useApiQuery(useUserKey(`labBooking:${id}`), () => labsApi.getBooking(id));
export const usePharmacies = (productIds) => useApiQuery(`catalogue:pharmacies:${productIds.join(',')}`, () => pharmacyApi.pharmacies(productIds));

export const useOrder = (orderId) => {
  const key = useUserKey(`order:${orderId}`);
  return useApiQuery(key, () => ordersApi.get(orderId));
};

/** Refresh everything about appointments, payments and notifications after a booking changes. */
export const refreshBookingData = (userId) => {
  ['appointment', 'payment', 'notifications', 'prescriptions', 'record', 'share', 'labBooking', 'labBookings', 'order', 'orders', 'sevaCase', 'sevaCases'].forEach((n) => invalidateQueries(`user:${userId}:${n}`));
  invalidateQueries('catalogue:doctor');
  invalidateQueries('catalogue:availability');
};

/** After creating or changing something, refresh the lists that show it. */
export const refreshUserData = (userId, name) => invalidateQueries(`user:${userId}:${name}`);
