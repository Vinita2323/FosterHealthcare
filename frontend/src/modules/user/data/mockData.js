export const initialUser = {
  id: 'usr_001',
  name: 'Priya Sharma',
  email: 'priya.sharma@curahealth.in',
  phone: '+91 98765 43210',
  abhaId: '91-8274-1239',
  abhaLinked: true,
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDlASou4tqegKsxoihE_CAj1EP3hVs3eh0h4xnBq0QR2pImVkIpeq-p39lVJb6XXYYmbvPH8Cvdd-WGA6H9gI5IQlJdmdpWf_fshz6owzHeJ2hKzJb_l5RyPdPNw73wy8eTJ6ew2PNfZrQVxWKb5fo1aAycsfALFZVA9ef5Ih85jfUlSH3oUZnAd7lGQ-gt5fGgrr6JRC6_TTNAjZl-SC9wB60KiCWKxMyZAsl_hqk',
  address: 'Flat 402, Green Glen Layout, Bellandur, Bengaluru • 560103',
  location: 'Indiranagar, Bengaluru',
  vitals: {
    restingBpm: 72,
    sleep: '7h 40m',
    bp: '118/76 mmHg',
    spo2: '99%',
    steps: 8420,
    syncedAt: '12 mins ago',
    source: 'Apple Health'
  },
  insurance: {
    provider: 'Star Health Optima',
    policyNumber: 'SH-84920491-BLR',
    coverAmount: '₹10,00,000',
    validTill: 'Nov 2027'
  }
};

export const familyMembers = [
  {
    id: 'pat_01',
    name: 'Myself (Priya Sharma)',
    relation: 'Self',
    age: 32,
    gender: 'Female',
    abha: '91-8274-1239',
    initials: 'PS',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDlASou4tqegKsxoihE_CAj1EP3hVs3eh0h4xnBq0QR2pImVkIpeq-p39lVJb6XXYYmbvPH8Cvdd-WGA6H9gI5IQlJdmdpWf_fshz6owzHeJ2hKzJb_l5RyPdPNw73wy8eTJ6ew2PNfZrQVxWKb5fo1aAycsfALFZVA9ef5Ih85jfUlSH3oUZnAd7lGQ-gt5fGgrr6JRC6_TTNAjZl-SC9wB60KiCWKxMyZAsl_hqk'
  },
  {
    id: 'pat_02',
    name: 'Rahul Kapoor',
    relation: 'Spouse',
    age: 32,
    gender: 'Male',
    abha: '91-4821-9921',
    initials: 'RK',
    avatar: null
  },
  {
    id: 'pat_03',
    name: 'Aarav Sharma',
    relation: 'Child',
    age: 6,
    gender: 'Male',
    abha: '91-1120-4389',
    initials: 'AS',
    avatar: null
  }
];

export const doctorSpecialties = [
  { id: 'all', label: 'All', icon: 'medical_services' },
  { id: 'physician', label: 'General Physician', icon: 'stethoscope' },
  { id: 'cardio', label: 'Cardiologist', icon: 'monitor_heart' },
  { id: 'derma', label: 'Dermatologist', icon: 'face' },
  { id: 'pedia', label: 'Pediatrician', icon: 'child_care' },
  { id: 'gynec', label: 'Gynecologist', icon: 'female' },
  { id: 'ortho', label: 'Orthopedic', icon: 'orthopedics' },
  { id: 'pulmo', label: 'Pulmonologist', icon: 'pulmonology' }
];

export const doctorsData = [
  {
    id: 'doc_rajesh',
    name: 'Dr. Rajesh Kumar',
    qualifications: 'MD, DM (Cardiology), AIIMS New Delhi',
    specialty: 'Cardiologist',
    specialtyId: 'cardio',
    hospital: 'Manipal Hospital, Bengaluru',
    experienceYears: 16,
    rating: 4.9,
    reviewsCount: 1240,
    verified: true,
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAdkFnStIJQ1vvb552LkcKpFd64BGSUARbKL-nbVoTLoTbeKoqAe5LmAkXFMwhBUh6vEuCzsFKDugu6Wf9SRrXaeqEcN8qnqVnfw_8c_Yki6T6E834NpnqpGil6irQuSJ3rc44xAMhW1O3j2rA_lXp6ih_jmzexhRIqO-8kjqE3KgO4Yt69LIzJYF1afBSVWAXallpDLNUtHIwOFA1LP7BKRKE8TaMoKflVM1pUqo8',
    alt: 'Portrait of Dr. Rajesh Kumar, experienced Indian cardiologist in clinic coat',
    nextSlot: 'Today at 5:00 PM (Video Consultation)',
    slotDate: 'Today, 24 Oct • 05:00 PM',
    fee: 800,
    originalFee: 1000,
    languages: ['Hindi', 'English', 'Kannada'],
    modes: ['video', 'clinic'],
    availableToday: true
  },
  {
    id: 'doc_meenakshi',
    name: 'Dr. Meenakshi Sundaram',
    qualifications: 'MBBS, DGO, MD (Gynecology & Obstetrics)',
    specialty: 'Gynecologist',
    specialtyId: 'gynec',
    hospital: 'Apollo Cradle • Koramangala',
    experienceYears: 12,
    rating: 4.8,
    reviewsCount: 890,
    verified: true,
    instantConnect: true,
    instantMinutes: 10,
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC6OjJuDwrwDp0Nwgd7-Oq5G29qzt7Fsmk9HBY6lQm2rYk_W6jb_y2OCHMFczVWYk7zydgZsDw7lyZGSxCyXpz5kimVe-8Sqn7-o0cH7Ryu4Qf_5K4UbrP9GgHL-aXGH8nU_uCvXApQIeDFG57ITyD14IvfSx2yeqUMTW-G2YNMy8q6nVK5kocVoDFhpDyNAVB_AnWpL9msT3q4sZEVn4BiD4gaGe4TJAWaEPOOmYE',
    alt: 'Portrait photograph of Dr. Meenakshi Sundaram, senior gynecologist and obstetrician',
    nextSlot: 'Tomorrow, 10:30 AM (In-Clinic & Video)',
    slotDate: 'Tomorrow, 25 Oct • 10:30 AM',
    fee: 650,
    originalFee: 800,
    languages: ['English', 'Tamil', 'Kannada'],
    modes: ['video', 'clinic'],
    availableToday: false
  },
  {
    id: 'doc_vikram',
    name: 'Dr. Vikram Malhotra',
    qualifications: 'MBBS, MD (General Medicine)',
    specialty: 'General Physician',
    specialtyId: 'physician',
    hospital: 'Fortis Hospital • Cunningham Rd',
    experienceYears: 9,
    rating: 4.9,
    reviewsCount: 2100,
    verified: true,
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC6GHzTZRgEaHI_hu_tuTsS1lMfUGXqM7w5VcGFpeKJEA1bTQtaFgPtqUG34Q3XC4Tlb9ig4-uv96ZJl5ktjlLJ42tFw0AKahwKqrJQ_wvpPiJysMncDOaUUycZBDBkvLg3RQ3dWzir5BuEMgkOLbmMbZOANuqI7wQoKKbVBgPq-BsNYWiQUDpj0XM8OpKiep65LPA9uCknRBdYeYSG6oeTt9V3yeNI8F7-6EqCcBM',
    alt: 'Clean headshot of Dr. Vikram Malhotra, general physician',
    nextSlot: 'Today at 6:15 PM (Video Call)',
    slotDate: 'Today, 24 Oct • 06:15 PM',
    fee: 499,
    originalFee: 650,
    languages: ['Hindi', 'English', 'Kannada'],
    modes: ['video', 'clinic'],
    availableToday: true
  },
  {
    id: 'doc_ananya',
    name: 'Dr. Ananya Sharma',
    qualifications: 'Senior Cardiologist, MD DM FACC',
    specialty: 'Cardiologist',
    specialtyId: 'cardio',
    hospital: 'Max Super Specialty Hospital',
    experienceYears: 14,
    rating: 4.95,
    reviewsCount: 3120,
    verified: true,
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBa6i-Rhy5o_xfBU6gFlidGNV58OVKe0A3eB228024l6qZlugdjn6aYW13IMKRtBFh3nQQUrJNoujUD1Zcf1gDkokLIJmHvqSB94NJtj8A9Y0ho4wzqzdnDF6EpxRPs2jN6CTQ8E-cvi7TRWgemoXt-V0XDNjSSDFVEgJb7cXJy5SgY9r9j-2cVSCaqTwajqV-2_brcjjI4i7XZY55zPNN3MpNGT3tifrB3Ow-2MZk',
    alt: 'Portrait of Dr. Ananya Sharma',
    nextSlot: 'Today at 4:30 PM (Teleconsult in 45 Mins)',
    slotDate: 'Today, 04:30 PM',
    fee: 900,
    originalFee: 1200,
    languages: ['English', 'Hindi'],
    modes: ['video'],
    availableToday: true
  }
];

export const initialAppointments = [
  {
    id: 'apt_1001',
    doctor: doctorsData[3],
    patient: familyMembers[0],
    scheduledTime: 'Today, 04:30 PM',
    timeRemaining: 'Teleconsult in 45 Mins',
    isUrgent: true,
    status: 'Confirmed',
    type: 'Video Call',
    roomUrl: 'https://curahealth.video/room/tele-918274',
    fee: 900
  }
];

export const pharmacyProducts = [
  {
    id: 'med_01',
    name: 'Augmentin 625 Duo Tablet',
    composition: 'Amoxycillin and Potassium Clavulanate',
    pack: 'Strip of 10 Tablets',
    price: 182.50,
    mrp: 204.00,
    discountPercent: 11,
    manufacturer: 'GSK',
    requiresRx: true,
    category: 'Prescription Rx',
    deliveryTime: 'Delivery in 45 mins',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBy3ISsS7KsEqYkPxd7ZRwAFR8UwOK19YzDMT_GjU0b8uF5lq1Dz2EQo495nEbI1-jU-AklZ83i_1bF6RuC_hddB1DNxTnov537rkuPze_DeTzp64ESscuUD1qHS4xynjw8VkVwm-R5nQxP_9Ad4ZBU3yph-L8xBVpSr_Uz9eA7RxATsC4Z9swteRcbbbE3_Z01dGG9aZSBkBSIqPY2rrfdO_gzwsOh_7J-GAI74SU'
  },
  {
    id: 'med_02',
    name: 'Shelcal 500mg Tablet',
    composition: 'Calcium 500mg + Vitamin D3 250IU',
    pack: 'Bottle of 15 Tablets',
    price: 118.00,
    mrp: 138.80,
    discountPercent: 15,
    manufacturer: 'Torrent',
    requiresRx: false,
    batchExp: '11/2026',
    category: 'Vitamins',
    deliveryTime: 'Delivery in 60 mins',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCg-vsq68VFCIegU8akOEQz_-d7utmIuUMwEwdoiVCqt-Qf1bAogV0q4WxRrjsD_Ku8PlvnfHj3RKTECtQOvldJvl6MwSiQQrUrFwUAgHel5i8AKhIz0aY_yOtPMlKgB476X0zVstT_L4mdzm5Y6FL-J58hy0q7HBNbG_V7mOitXsk7bvFFjetkTN9CK2CT7bbfxSI19obin7l2lCVrq4AFvSaKLH_-LQbtrf1rTMw'
  },
  {
    id: 'med_03',
    name: 'Accu-Chek Active Strips',
    composition: 'Blood Glucose Monitoring Test Strips',
    pack: 'Box of 50 Test Strips',
    price: 899.00,
    mrp: 1050.00,
    discountPercent: 14,
    manufacturer: 'Roche',
    requiresRx: false,
    category: 'Diabetes Care',
    deliveryTime: 'Delivery in 60 mins',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB2oWsu21jfJ2Hpv5r7XN7NGiZ0A4pn-G51rLKIzSahDF7xqQj4xLTToPJo1ZBBlHgo9HrEbrW6slg1GpSxMADtdtD0VCGVTNec8jaf80Ycgb96rPAWrunNzqIotE5pKYzKEynWTgNgtVtskek-qt7Qk5Lw2hQWl1WMF6rsTLsOSFRM5QX5F6MNUpUIaBDwBL4NP2Pw9od870ySM3WRFBIwINp9AjTypMaoBOZovf0'
  },
  {
    id: 'med_04',
    name: 'Dolo 650mg Paracetamol',
    composition: 'Paracetamol IP 650mg',
    pack: '15 Tablets',
    price: 30.00,
    mrp: 34.00,
    discountPercent: 12,
    manufacturer: 'Micro Labs',
    requiresRx: false,
    category: 'Prescription Rx',
    deliveryTime: 'Delivery in 30 mins',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuChHL0EDnAlFXCOd-YZ-Q4De2Ebn_5ckMkXV_OhAXbYg1lfMGRHfSoi6VfawoTLRruoNOBWtqf5L5L1Y4m4L1Dlog26O7kCbFHeiJAgBKkiWdhNVvbhMaUUkANcZZrLlfWjs7Ie1E81WJxP5MMtGewi4GC1E2hkU3lgQi8MazDhZQ_oGtDT1hOH1pM8YB0sBEwSxiqywbkFrCNub_aaFD_MZ-wxVHTIFKpAOv2cnmY'
  },
  {
    id: 'med_05',
    name: 'Evion 400 Softgels',
    composition: 'Vitamin E 400mg',
    pack: '10 Capsules',
    price: 38.00,
    mrp: 44.00,
    discountPercent: 14,
    manufacturer: 'Merck',
    requiresRx: false,
    category: 'Vitamins',
    deliveryTime: 'Delivery in 45 mins',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCEI6inHtD7m18-DOQU8eJkd06vAJGRWlQiBl1qk1fGeV_UAsQs9pYQIT1Ikvj9M3UwOwgvigZlRXOdcoivMxdZ34ysv1uab07W5Bnfdi1QtvyuZQiq1O0SnYbZN1bp0Y_LUacVhhMwPTaSDEPPxjchFvGSmrCilZiZYAMezw0qTpV0q0sSqHg7Qe6BFLANYT6rWQ-j3vDtPt9wLbWvaHnJv9BT3zSJj0t_BzHQFqs'
  }
];

export const labFeaturedPackage = {
  id: 'pkg_full_body_84',
  title: 'Foster Comprehensive Full Body Health Package',
  parametersCount: 84,
  badge: 'Best Seller • Recommended',
  discount: '62% OFF',
  price: 1499,
  originalPrice: 3999,
  fasting: '10-12 hrs overnight',
  turnaround: 'Reports in 12 hours',
  homeSample: 'Complimentary home sample pickup',
  doctorConsult: 'Free MD doctor tele-consultation on report',
  testsIncluded: [
    'CBC (24)',
    'Lipid Profile (8)',
    'LFT (12)',
    'KFT (10)',
    'HbA1c',
    'Thyroid (T3/T4/TSH)',
    'Vit D3 & B12',
    'Urine Routine (18)'
  ]
};

export const individualLabTests = [
  {
    id: 'lab_01',
    name: 'HbA1c (Glycosylated Hemoglobin)',
    description: '3-month average blood glucose monitoring',
    tag: 'Home Collection',
    requirement: '8 hrs fasting',
    price: 350,
    turnaround: 'Same day',
    icon: 'bloodtype'
  },
  {
    id: 'lab_02',
    name: 'Complete Blood Count (CBC) with ESR',
    description: '24 essential blood parameters & infection index',
    tag: '⚡ Reports in 6h',
    requirement: 'No fasting',
    price: 299,
    turnaround: '6 hours',
    icon: 'science'
  },
  {
    id: 'lab_03',
    name: 'Lipid Profile Screen',
    description: 'Total Cholesterol, HDL, LDL, VLDL, Triglycerides',
    tag: 'Home Collection',
    requirement: '10 hrs fasting',
    price: 450,
    turnaround: '12 hours',
    icon: 'cardiology'
  },
  {
    id: 'lab_04',
    name: 'Thyroid Total (T3, T4, TSH)',
    description: 'Comprehensive hormonal endocrine balance screening',
    tag: 'Home Collection',
    requirement: 'Morning draw',
    price: 399,
    turnaround: '12 hours',
    icon: 'vital_signs'
  }
];

export const labCategories = [
  { id: 'full_body', label: 'Full Body', icon: 'medical_services' },
  { id: 'diabetes', label: 'Diabetes', icon: 'bloodtype' },
  { id: 'thyroid', label: 'Thyroid Profile', icon: 'metabolism' },
  { id: 'heart', label: 'Heart Health', icon: 'cardiology' },
  { id: 'liver_kidney', label: 'Liver & Kidney', icon: 'vital_signs' },
  { id: 'vitamins', label: 'Vitamin Deficiency', icon: 'pill' }
];

export const initialLabBookings = [
  {
    id: 'lab_book_01',
    testTitle: 'Foster Comprehensive Full Body Health Package',
    patient: familyMembers[1],
    dateSlot: 'Tomorrow, 07:00 AM - 08:00 AM',
    mode: 'Home Sample (Free)',
    address: 'Flat 402, Green Glen Layout, Bellandur, Bengaluru',
    status: 'Sample Collection Scheduled',
    price: 1499,
    reportReady: false
  }
];

// ---------------------------------------------------------------------------
// Pharmacy orders (sample history). Dates are relative to today so the demo
// always shows recent orders.
// ---------------------------------------------------------------------------
const daysAgo = (days, hours = 10, minutes = 15) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
};

const orderItem = (productId, qty) => {
  const p = pharmacyProducts.find((prod) => prod.id === productId);
  return { productId, name: p.name, pack: p.pack, image: p.image, qty, price: p.price, mrp: p.mrp };
};

const buildOrder = (id, placedAt, status, items, address) => ({
  id,
  placedAt,
  status,
  items,
  total: items.reduce((sum, i) => sum + i.price * i.qty, 0),
  savings: items.reduce((sum, i) => sum + (i.mrp - i.price) * i.qty, 0),
  address
});

export const initialOrders = [
  buildOrder('ORD-482913', daysAgo(3, 18, 40), 'Delivered', [orderItem('med_04', 2), orderItem('med_05', 1)],
    'Flat 402, Green Glen Layout, Bellandur, Bengaluru • 560103'),
  buildOrder('ORD-471058', daysAgo(14, 9, 5), 'Delivered', [orderItem('med_03', 1)],
    'Flat 402, Green Glen Layout, Bellandur, Bengaluru • 560103')
];
