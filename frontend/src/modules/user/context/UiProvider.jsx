import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { USER_PATHS, doctorPath, consultationPath } from '../paths';
import { UiContext } from './contexts';

const DEFAULT_LOCATION = 'Indiranagar, Bengaluru';

/** Navigation helper, toasts, open modals and the chosen area. Holds no patient data. */
export const UiProvider = ({ children }) => {
  const navigate = useNavigate();
  const [activeLocation, setActiveLocation] = useState(DEFAULT_LOCATION);

  // Modals
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });
  const toastTimer = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ visible: true, message, type });
    toastTimer.current = setTimeout(() => setToast((prev) => ({ ...prev, visible: false })), type === 'error' ? 4000 : 2400);
  }, []);

  /** Navigate to a user page by key (see USER_PATHS), e.g. goTo('pharmacy'). */
  const goTo = useCallback((page) => navigate(USER_PATHS[page] ?? page), [navigate]);

  /** Booking now happens on full pages, not a pop-up. */
  const openDoctorBooking = useCallback((doctor) => {
    if (doctor?.id) navigate(doctorPath(doctor.id));
  }, [navigate]);

  /** The emergency screen is a page, so it can be bookmarked and works the same everywhere. */
  const openEmergency = useCallback(() => navigate(USER_PATHS.emergency), [navigate]);

  const joinVideoRoom = useCallback((appointment) => {
    if (appointment?.id) navigate(consultationPath(appointment.id));
  }, [navigate]);

  /** Close everything and forget per-user UI state (used on logout). */
  const resetUi = useCallback(() => {
    setIsPrescriptionModalOpen(false);
    setIsCartDrawerOpen(false);
    setActiveLocation(DEFAULT_LOCATION);
  }, []);

  const value = useMemo(
    () => ({
      goTo,
      activeLocation,
      setActiveLocation,
      toast,
      showToast,
      openDoctorBooking,
      joinVideoRoom,
      openEmergency,
      isPrescriptionModalOpen,
      setIsPrescriptionModalOpen,
      isCartDrawerOpen,
      setIsCartDrawerOpen,
      resetUi
    }),
    [
      goTo,
      activeLocation,
      toast,
      showToast,
      openDoctorBooking,
      joinVideoRoom,
      openEmergency,
      isPrescriptionModalOpen,
      isCartDrawerOpen,
      resetUi
    ]
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
};
