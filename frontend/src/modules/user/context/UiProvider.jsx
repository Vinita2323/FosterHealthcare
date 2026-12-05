import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { USER_PATHS } from '../paths';
import { UiContext } from './contexts';

const DEFAULT_LOCATION = 'Indiranagar, Bengaluru';

/** Navigation helper, toasts, open modals and the chosen area. Holds no patient data. */
export const UiProvider = ({ children }) => {
  const navigate = useNavigate();
  const [activeLocation, setActiveLocation] = useState(DEFAULT_LOCATION);

  // Modals
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [activeVideoAppointment, setActiveVideoAppointment] = useState(null);
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);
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

  const openDoctorBooking = useCallback((doctor) => {
    if (!doctor) return;
    setSelectedDoctorForBooking(doctor);
    setIsBookingModalOpen(true);
  }, []);

  const joinVideoRoom = useCallback((appointment) => {
    if (!appointment) return;
    setActiveVideoAppointment(appointment);
    setIsVideoModalOpen(true);
  }, []);

  /** Close everything and forget per-user UI state (used on logout). */
  const resetUi = useCallback(() => {
    setIsBookingModalOpen(false);
    setSelectedDoctorForBooking(null);
    setIsVideoModalOpen(false);
    setActiveVideoAppointment(null);
    setIsSosModalOpen(false);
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
      selectedDoctorForBooking,
      isBookingModalOpen,
      setIsBookingModalOpen,
      openDoctorBooking,
      isVideoModalOpen,
      setIsVideoModalOpen,
      activeVideoAppointment,
      joinVideoRoom,
      isSosModalOpen,
      setIsSosModalOpen,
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
      selectedDoctorForBooking,
      isBookingModalOpen,
      openDoctorBooking,
      isVideoModalOpen,
      activeVideoAppointment,
      joinVideoRoom,
      isSosModalOpen,
      isPrescriptionModalOpen,
      isCartDrawerOpen,
      resetUi
    ]
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
};
