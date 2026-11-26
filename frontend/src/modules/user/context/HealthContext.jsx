import React, { createContext, useContext, useState } from 'react';
import { useNavigate } from 'react-router';
import { USER_PATHS } from '../paths';
import {
  initialUser,
  familyMembers as initialFamily,
  doctorsData,
  initialAppointments,
  pharmacyProducts,
  initialLabBookings,
  labFeaturedPackage,
  initialOrders
} from '../data/mockData';
import { authService } from '../services/authService';
import { getInitials } from '../../../utils/initials';

const HealthContext = createContext(null);

/** Merge the logged-in account into the app's (mock) health profile. */
const buildProfile = (session) => {
  if (!session) return { user: initialUser, family: initialFamily };
  if (session.isDemo) {
    return { user: { ...initialUser, ...session }, family: initialFamily };
  }
  const user = { ...initialUser, ...session, avatar: null };
  const self = {
    ...initialFamily[0],
    name: `Myself (${user.name})`,
    initials: getInitials(user.name),
    avatar: null
  };
  return { user, family: [self] };
};

export const HealthProvider = ({ children }) => {
  // Session (restored from storage on reload)
  const [session, setSession] = useState(() => authService.getSession());
  const isLoggedIn = !!session;
  const [initialProfile] = useState(() => buildProfile(session));

  // Navigation
  const navigate = useNavigate();
  /** Navigate to a user page by key (see USER_PATHS), e.g. goTo('pharmacy'). */
  const goTo = (page) => navigate(USER_PATHS[page] ?? page);
  const [activeLocation, setActiveLocation] = useState('Indiranagar, Bengaluru');

  // User & Patients
  const [user, setUser] = useState(initialProfile.user);
  const [family, setFamily] = useState(initialProfile.family);
  const [selectedPatient, setSelectedPatient] = useState(initialProfile.family[0]);

  // Cart State (pre-populated with 2x Shelcal 500mg as in design)
  const [cart, setCart] = useState({
    med_02: 2
  });

  // Appointments
  const [appointments, setAppointments] = useState(initialAppointments);
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState(doctorsData[0]);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  // Lab Bookings
  const [labBookings, setLabBookings] = useState(initialLabBookings);

  // Pharmacy orders (newest first)
  const [orders, setOrders] = useState(initialOrders);

  // Global Modals
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [activeVideoAppointment, setActiveVideoAppointment] = useState(null);
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  // Toast Notification
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, 2400);
  };

  // Cart operations
  const updateCartQuantity = (productId, delta) => {
    setCart(prev => {
      const currentQty = prev[productId] || 0;
      const newQty = currentQty + delta;
      const product = pharmacyProducts.find(p => p.id === productId);
      const name = product ? product.name : 'Item';

      if (newQty <= 0) {
        const next = { ...prev };
        delete next[productId];
        showToast(`Removed ${name} from cart`);
        return next;
      }
      showToast(delta > 0 ? `Added ${name} to cart` : `Updated ${name} quantity`);
      return { ...prev, [productId]: newQty };
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const clearCart = () => setCart({});

  // Compute Cart totals
  let cartCount = 0;
  let cartTotal = 0;
  let cartOriginalTotal = 0;

  Object.entries(cart).forEach(([id, qty]) => {
    const product = pharmacyProducts.find(p => p.id === id);
    if (product) {
      cartCount += qty;
      cartTotal += product.price * qty;
      cartOriginalTotal += product.mrp * qty;
    }
  });

  const cartSavings = Math.max(0, cartOriginalTotal - cartTotal);

  // Doctor booking
  const openDoctorBooking = (doctor) => {
    setSelectedDoctorForBooking(doctor || doctorsData[0]);
    setIsBookingModalOpen(true);
  };

  const confirmAppointment = ({ doctor, patient, slotDate, mode, fee }) => {
    const newApt = {
      id: `apt_${Date.now()}`,
      doctor,
      patient: patient || selectedPatient,
      scheduledTime: slotDate || 'Today, 05:00 PM',
      timeRemaining: 'Starts in 45 Mins',
      isUrgent: true,
      status: 'Confirmed',
      type: mode === 'clinic' ? 'Clinic Visit' : 'Video Consultation',
      roomUrl: `https://curahealth.video/room/tele-${Math.floor(100000 + Math.random() * 900000)}`,
      fee: fee || doctor.fee
    };

    setAppointments(prev => [newApt, ...prev]);
    setIsBookingModalOpen(false);
    showToast(`Appointment confirmed with ${doctor.name}!`);
  };

  // Lab package booking
  /** Turn the current cart into an order, save it, and empty the cart. Returns the order. */
  const placeOrder = () => {
    const items = Object.entries(cart)
      .map(([productId, qty]) => {
        const p = pharmacyProducts.find((prod) => prod.id === productId);
        return p ? { productId, name: p.name, pack: p.pack, image: p.image, qty, price: p.price, mrp: p.mrp } : null;
      })
      .filter(Boolean);
    if (items.length === 0) return null;

    const order = {
      id: `ORD-${String(Date.now()).slice(-6)}`,
      placedAt: new Date().toISOString(),
      status: 'Confirmed',
      eta: 'Arriving in 45–60 mins',
      items,
      total: items.reduce((sum, i) => sum + i.price * i.qty, 0),
      savings: items.reduce((sum, i) => sum + (i.mrp - i.price) * i.qty, 0),
      address: user.address
    };
    setOrders((prev) => [order, ...prev]);
    setCart({});
    return order;
  };

  /** Add every item from a past order back into the cart (on top of what's already there). */
  const reorder = (order) => {
    setCart((prev) => {
      const next = { ...prev };
      order.items.forEach((item) => {
        if (pharmacyProducts.some((p) => p.id === item.productId)) {
          next[item.productId] = (next[item.productId] || 0) + item.qty;
        }
      });
      return next;
    });
    showToast(`Added ${order.items.length} ${order.items.length === 1 ? 'item' : 'items'} from ${order.id} to your cart`);
  };

  const confirmLabBooking = ({ testTitle, patient, dateSlot, mode, address, price }) => {
    const newBooking = {
      id: `lab_book_${Date.now()}`,
      testTitle: testTitle || labFeaturedPackage.title,
      patient: patient || selectedPatient,
      dateSlot: dateSlot || 'Tomorrow, 07:00 AM - 08:00 AM',
      mode: mode || 'Home Sample (Free)',
      address: address || user.address,
      status: 'Sample Collection Scheduled',
      price: price || labFeaturedPackage.price,
      reportReady: false
    };

    setLabBookings(prev => [newBooking, ...prev]);
    showToast(`Sample pickup scheduled for ${newBooking.patient.name}`);
  };

  const addFamilyMember = (newMember) => {
    setFamily(prev => [...prev, newMember]);
    showToast(`Added ${newMember.name} to family profiles`);
  };

  const joinVideoRoom = (apt) => {
    setActiveVideoAppointment(apt || appointments[0]);
    setIsVideoModalOpen(true);
  };

  /** Called by the login/register screens with the session the auth service returned. */
  const startSession = (newSession, { isNewAccount = false } = {}) => {
    const profile = buildProfile(newSession);
    setUser(profile.user);
    setFamily(profile.family);
    setSelectedPatient(profile.family[0]);
    setSession(newSession);
    const firstName = profile.user.name.split(' ')[0];
    showToast(isNewAccount ? `Welcome to CuraHealth, ${firstName}!` : `Welcome back, ${firstName}!`);
  };

  const logout = async () => {
    await authService.logout();
    setIsBookingModalOpen(false);
    setIsVideoModalOpen(false);
    setIsSosModalOpen(false);
    setIsPrescriptionModalOpen(false);
    setIsCartDrawerOpen(false);
    setSession(null);
    navigate(USER_PATHS.login, { replace: true });
  };

  return (
    <HealthContext.Provider
      value={{
        isLoggedIn,
        startSession,
        logout,
        goTo,
        activeLocation,
        setActiveLocation,
        user,
        setUser,
        family,
        addFamilyMember,
        selectedPatient,
        setSelectedPatient,
        cart,
        cartCount,
        cartTotal,
        cartOriginalTotal,
        cartSavings,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        orders,
        placeOrder,
        reorder,
        appointments,
        doctorsData,
        selectedDoctorForBooking,
        isBookingModalOpen,
        setIsBookingModalOpen,
        openDoctorBooking,
        confirmAppointment,
        labBookings,
        confirmLabBooking,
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
        toast,
        showToast
      }}
    >
      {children}
    </HealthContext.Provider>
  );
};

export const useHealth = () => {
  const context = useContext(HealthContext);
  if (!context) {
    throw new Error('useHealth must be used within a HealthProvider');
  }
  return context;
};
