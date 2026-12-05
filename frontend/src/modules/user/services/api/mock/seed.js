/**
 * Data the mock server starts with.
 *
 * - The catalogue (doctors, medicines, lab tests) is SAMPLE data, marked
 *   `isSampleData: true` so the UI can say so. None of it is a real provider.
 * - Only the demo account gets a pre-filled history. New accounts start empty.
 */
import {
  initialUser,
  familyMembers,
  doctorSpecialties,
  doctorsData,
  initialAppointments,
  pharmacyProducts,
  labFeaturedPackage,
  individualLabTests,
  labCategories,
  initialLabBookings,
  initialOrders
} from '../../../data/mockData';
import {
  APPOINTMENT_STATUS,
  LAB_BOOKING_STATUS,
  ORDER_STATUS
} from '../../../constants/statuses';

const sample = (item) => ({ ...item, isSampleData: true });

export const catalogue = {
  specialties: doctorSpecialties,
  doctors: doctorsData.map(sample),
  products: pharmacyProducts.map(sample),
  labPackage: sample(labFeaturedPackage),
  labTests: individualLabTests.map(sample),
  labCategories
};

export const DEMO_USER = {
  id: initialUser.id,
  name: initialUser.name,
  email: initialUser.email,
  phone: initialUser.phone,
  dob: '1993-04-12',
  gender: 'Female',
  bloodGroup: null,
  language: 'English',
  isDemo: true
};

/** Patient snapshot kept on a booking so history stays correct if the member is edited later. */
export const patientSnapshot = (member) => ({
  id: member.id,
  name: member.name,
  relation: member.relation,
  age: member.age ?? null,
  gender: member.gender ?? null
});

export const doctorSnapshot = (doctor) => ({
  id: doctor.id,
  name: doctor.name,
  specialty: doctor.specialty,
  hospital: doctor.hospital,
  avatar: doctor.avatar
});

/** Starting data for a brand-new account: just the account holder, nothing else. */
export const newAccountData = (user, memberId) => ({
  profile: {
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: null,
    address: null,
    abhaNumber: null,
    vitals: null,
    insurance: null,
    emergencyContacts: [],
    isSampleData: false
  },
  family: [
    {
      id: memberId,
      name: user.name,
      relation: 'Self',
      age: null,
      dob: null,
      gender: null,
      manageMode: 'self'
    }
  ],
  appointments: [],
  labBookings: [],
  orders: []
});

/** The demo account's sample history. */
export const demoAccountData = () => {
  const family = familyMembers.map(({ id, name, relation, age, gender, avatar }) => ({
    id,
    name,
    relation,
    age,
    gender,
    avatar,
    manageMode: relation === 'Self' ? 'self' : 'managed'
  }));
  const memberById = Object.fromEntries(family.map((m) => [m.id, m]));

  return {
    profile: {
      name: initialUser.name,
      email: initialUser.email,
      phone: initialUser.phone,
      avatar: initialUser.avatar,
      address: initialUser.address,
      abhaNumber: initialUser.abhaId,
      vitals: initialUser.vitals,
      insurance: initialUser.insurance,
      emergencyContacts: [{ id: 'ec_demo_1', name: 'Rahul Kapoor', relation: 'Spouse', phone: null }],
      isSampleData: true
    },
    family,
    appointments: initialAppointments.map((apt) => ({
      id: apt.id,
      doctorId: apt.doctor.id,
      doctor: doctorSnapshot(apt.doctor),
      memberId: apt.patient.id,
      patient: patientSnapshot(memberById[apt.patient.id]),
      mode: 'video',
      type: 'Video Consultation',
      scheduledTime: apt.scheduledTime,
      status: APPOINTMENT_STATUS.CONFIRMED,
      fee: apt.fee,
      paymentStatus: null,
      createdAt: new Date().toISOString()
    })),
    labBookings: initialLabBookings.map((b) => ({
      id: b.id,
      packageId: labFeaturedPackage.id,
      testTitle: b.testTitle,
      memberId: b.patient.id,
      patient: patientSnapshot(memberById[b.patient.id]),
      dateSlot: b.dateSlot,
      mode: b.mode,
      address: b.address,
      status: LAB_BOOKING_STATUS.BOOKED,
      price: b.price,
      paymentStatus: null,
      createdAt: new Date().toISOString()
    })),
    orders: initialOrders.map((o) => ({
      ...o,
      memberId: family[0].id,
      status: o.status === 'Delivered' ? ORDER_STATUS.DELIVERED : ORDER_STATUS.PLACED,
      paymentStatus: null
    }))
  };
};
