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
  familyApi,
  labsApi,
  ordersApi,
  pharmacyApi,
  privacyApi,
  profileApi
} from '../services/api';

// --- Catalogue (sample data, same for everyone) ---
export const useSpecialties = () => useApiQuery('catalogue:specialties', doctorsApi.specialties);
export const useDoctors = () => useApiQuery('catalogue:doctors', doctorsApi.list);
export const useProducts = () => useApiQuery('catalogue:products', pharmacyApi.products);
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
export const useFamily = () => useApiQuery(useUserKey('family'), familyApi.list);
export const useAppointments = () => useApiQuery(useUserKey('appointments'), appointmentsApi.list);
export const useLabBookings = () => useApiQuery(useUserKey('labBookings'), labsApi.listBookings);
export const useOrders = () => useApiQuery(useUserKey('orders'), ordersApi.list);

export const useOrder = (orderId) => {
  const key = useUserKey(`order:${orderId}`);
  return useApiQuery(key, () => ordersApi.get(orderId));
};

/** After creating or changing something, refresh the lists that show it. */
export const refreshUserData = (userId, name) => invalidateQueries(`user:${userId}:${name}`);
