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
import { addDays, toISODate } from '../../../utils/slots';

const sample = (item) => ({ ...item, isSampleData: true });

const WEEKDAYS = [1, 2, 3, 4, 5, 6];
const standardSchedule = (extra = {}) => ({
  days: WEEKDAYS,
  start: '09:00',
  end: '17:00',
  slotMinutes: 30,
  breaks: [['13:00', '14:00']],
  ...extra
});

/**
 * Extra details for the sample doctors. None of them is a real practitioner, so none is
 * verified and none has a registration number. Distances use sample coordinates in Bengaluru.
 */
const DOCTOR_EXTRAS = {
  doc_rajesh: {
    gender: 'Male', city: 'Bengaluru', area: 'Old Airport Road', lat: 12.9585, lng: 77.649,
    modes: ['video', 'audio', 'clinic'], schedule: standardSchedule(),
    about: 'Sample profile. Interested in heart health, blood pressure and lifestyle-related heart conditions.'
  },
  doc_meenakshi: {
    gender: 'Female', city: 'Bengaluru', area: 'Koramangala', lat: 12.9352, lng: 77.6245,
    modes: ['video', 'clinic'], schedule: standardSchedule({ start: '10:00', end: '18:00' }), promoted: true,
    about: 'Sample profile. Care for women during pregnancy, and for common gynaecological concerns.'
  },
  doc_vikram: {
    gender: 'Male', city: 'Bengaluru', area: 'Cunningham Road', lat: 12.9876, lng: 77.5918,
    modes: ['video', 'audio', 'clinic'], schedule: standardSchedule({ start: '09:00', end: '20:00', breaks: [['13:00', '14:30']] }),
    about: 'Sample profile. First point of contact for fever, infections, diabetes and everyday health problems.'
  },
  doc_ananya: {
    gender: 'Female', city: 'Bengaluru', area: 'Whitefield', lat: 12.9698, lng: 77.75,
    modes: ['video', 'audio'], schedule: standardSchedule({ days: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '19:00' }),
    about: 'Sample profile. Heart rhythm, cholesterol and follow-up care after heart procedures.'
  }
};

/** A sample doctor whose consultations are paid for by a sample programme. */
const SPONSORED_DOCTOR = {
  id: 'doc_asha',
  name: 'Dr. Asha Patil',
  qualifications: 'MBBS (sample profile)',
  specialty: 'General Physician',
  specialtyId: 'physician',
  hospital: 'Sample Community Clinic',
  experienceYears: 6,
  rating: null,
  reviewsCount: 0,
  avatar: null,
  fee: 0,
  originalFee: null,
  languages: ['English', 'Hindi', 'Kannada'],
  modes: ['video', 'audio'],
  gender: 'Female',
  city: 'Bengaluru',
  area: 'Sample area',
  lat: 12.9716,
  lng: 77.5946,
  schedule: standardSchedule({ days: [1, 3, 5], start: '10:00', end: '14:00', breaks: [] }),
  sponsored: {
    programme: 'Sample Community Health Programme',
    conditions: 'Sample only. Up to 2 free consultations per person each month. No real programme is behind this.',
    maxPerMonth: 2
  },
  about: 'Sample profile showing how a sponsored (free) consultation appears.'
};

const buildDoctor = (doctor) => ({
  verificationStatus: 'unverified',
  registrationNumber: null,
  registrationCouncil: null,
  ...doctor,
  ...(DOCTOR_EXTRAS[doctor.id] ?? {}),
  verified: false
});

export const catalogue = {
  specialties: doctorSpecialties,
  doctors: [...doctorsData.map(buildDoctor), buildDoctor(SPONSORED_DOCTOR)].map(sample),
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
    // The sample appointment is always for tomorrow morning, so it is never in the past.
    appointments: initialAppointments.map((apt) => {
      const createdAt = new Date().toISOString();
      return {
        id: apt.id,
        bookingId: 'APT-SAMPLE1',
        doctorId: apt.doctor.id,
        doctor: doctorSnapshot(apt.doctor),
        memberId: apt.patient.id,
        patient: patientSnapshot(memberById[apt.patient.id]),
        mode: 'video',
        type: 'Video Consultation',
        date: toISODate(addDays(new Date(), 1)),
        time: '10:00 AM',
        durationMinutes: 30,
        reason: 'Follow-up on blood pressure (sample appointment)',
        symptoms: [],
        status: APPOINTMENT_STATUS.CONFIRMED,
        fee: apt.fee,
        paymentId: null,
        paymentStatus: null,
        isSampleData: true,
        timeline: [{ status: APPOINTMENT_STATUS.CONFIRMED, at: createdAt, note: 'Sample appointment created for the demo account' }],
        createdAt
      };
    }),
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
