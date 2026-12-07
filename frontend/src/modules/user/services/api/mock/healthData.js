/**
 * Sample lab and pharmacy data for the mock server. Nothing here is a real lab, pharmacy or product listing:
 * every provider is marked unverified and every record is flagged as sample data.
 */
import { individualLabTests, labCategories, labFeaturedPackage, pharmacyProducts } from '../../../data/mockData';

const sample = (item) => ({ ...item, isSampleData: true });

export const LAB_CATEGORIES = labCategories;

export const LAB_PROVIDER = {
  id: 'lab_cura',
  name: 'Foster Lab Diagnostics (sample)',
  verificationStatus: 'unverified',
  accreditation: null,
  branches: [
    { id: 'br_indira', name: 'Indiranagar branch', address: '12, 100 Feet Road, Indiranagar, Bengaluru', pincode: '560038' },
    { id: 'br_kora', name: 'Koramangala branch', address: '5th Block, Koramangala, Bengaluru', pincode: '560095' }
  ],
  homeServicePincodes: ['560038', '560095', '560034', '560103', '560037', '560066', '560008', '560102'],
  slotWindows: ['06:00 AM - 07:00 AM', '07:00 AM - 08:00 AM', '08:00 AM - 09:00 AM', '09:00 AM - 10:00 AM', '04:00 PM - 05:00 PM', '05:00 PM - 06:00 PM'],
  slotCapacity: 2
};

const T = (t) => ({ type: 'test', specimen: 'Blood', requiresRx: false, ...t });

export const LAB_ITEMS = [
  {
    id: labFeaturedPackage.id,
    type: 'package',
    name: labFeaturedPackage.title,
    description: `${labFeaturedPackage.parametersCount} health parameters in one booking`,
    category: 'full_body',
    specimen: 'Blood and urine',
    preparation: 'Fast for 10–12 hours overnight. Water is fine. Carry your current medicines list.',
    turnaround: labFeaturedPackage.turnaround,
    price: labFeaturedPackage.price,
    originalPrice: labFeaturedPackage.originalPrice,
    requiresRx: false,
    includes: labFeaturedPackage.testsIncluded
  },
  {
    id: 'pkg_diabetes',
    type: 'package',
    name: 'Diabetes Check Package',
    description: 'Blood sugar control checks in one booking',
    category: 'diabetes',
    specimen: 'Blood',
    preparation: 'Fast for 8 hours before the sample. Do not skip your usual medicines unless your doctor says so.',
    turnaround: 'Same day',
    price: 599,
    originalPrice: 899,
    requiresRx: false,
    includes: ['HbA1c', 'Fasting blood glucose', 'Urine glucose']
  },
  T({ id: 'lab_01', name: individualLabTests[0].name, description: individualLabTests[0].description, category: 'diabetes', preparation: 'Fast for 8 hours before the sample.', turnaround: 'Same day', price: 350 }),
  T({ id: 'lab_02', name: individualLabTests[1].name, description: individualLabTests[1].description, category: 'full_body', preparation: 'No fasting needed.', turnaround: '6 hours', price: 299 }),
  T({ id: 'lab_03', name: individualLabTests[2].name, description: individualLabTests[2].description, category: 'heart', preparation: 'Fast for 10 hours. Avoid fatty food the night before.', turnaround: '12 hours', price: 450 }),
  T({ id: 'lab_04', name: individualLabTests[3].name, description: individualLabTests[3].description, category: 'thyroid', preparation: 'Morning sample is best. Tell the collector if you take thyroid medicine.', turnaround: '12 hours', price: 399 }),
  T({ id: 'lab_05', name: 'Vitamin D (25-OH)', description: 'Checks for vitamin D deficiency', category: 'vitamins', preparation: 'No fasting needed.', turnaround: '24 hours', price: 599 }),
  T({ id: 'lab_06', name: 'Serum Cortisol (morning)', description: 'Hormone test usually ordered by a doctor', category: 'thyroid', preparation: 'Sample between 8 and 9 AM. Avoid heavy exercise before.', turnaround: '24 hours', price: 700, requiresRx: true })
].map(sample);

// --- Pharmacy -------------------------------------------------------------

const EXTRAS = {
  med_01: { strength: '625 mg', dosageForm: 'Tablet', substitutes: ['gen_01'] },
  med_02: { strength: '500 mg', dosageForm: 'Tablet', substitutes: ['gen_02'] },
  med_03: { strength: '—', dosageForm: 'Test strips', substitutes: [] },
  med_04: { strength: '650 mg', dosageForm: 'Tablet', substitutes: ['gen_03'] },
  med_05: { strength: '400 mg', dosageForm: 'Softgel capsule', substitutes: [] }
};

const GENERICS = [
  { id: 'gen_01', name: 'Amoxyclav 625 Tablet (generic)', composition: 'Amoxycillin and Potassium Clavulanate', pack: 'Strip of 10 Tablets', price: 120, mrp: 150, manufacturer: 'Generic Pharma Ltd (sample)', requiresRx: true, category: 'Prescription Rx', strength: '625 mg', dosageForm: 'Tablet', substitutes: [] },
  { id: 'gen_02', name: 'Calcium + D3 500 mg (generic)', composition: 'Calcium 500mg + Vitamin D3 250IU', pack: 'Bottle of 15 Tablets', price: 80, mrp: 100, manufacturer: 'Generic Pharma Ltd (sample)', requiresRx: false, category: 'Vitamins', strength: '500 mg', dosageForm: 'Tablet', substitutes: [] },
  { id: 'gen_03', name: 'Paracetamol 650 mg (generic)', composition: 'Paracetamol IP 650mg', pack: '15 Tablets', price: 22, mrp: 28, manufacturer: 'Generic Pharma Ltd (sample)', requiresRx: false, category: 'Prescription Rx', strength: '650 mg', dosageForm: 'Tablet', substitutes: [] }
];

export const PRODUCTS = [
  ...pharmacyProducts.map((p) => ({ ...p, deliveryTime: undefined, ...EXTRAS[p.id] })),
  ...GENERICS.map((g) => ({ ...g, image: null, discountPercent: Math.round(((g.mrp - g.price) / g.mrp) * 100) }))
].map(sample);

/** Stock and price differ by pharmacy. `priceFactor` scales the catalogue price; `stock` lists exceptions (0 = out of stock). */
export const PHARMACIES = [
  { id: 'ph_cura', name: 'CuraMeds Koramangala (sample)', verificationStatus: 'unverified', distanceKm: 2.1, delivery: true, pickup: true, deliveryEta: 'Usually same day', priceFactor: 1, stock: {} },
  { id: 'ph_city', name: 'City Chemist (sample)', verificationStatus: 'unverified', distanceKm: 4.5, delivery: false, pickup: true, deliveryEta: null, priceFactor: 0.98, stock: { med_01: 0 } },
  { id: 'ph_health', name: 'HealthPlus Pharmacy (sample)', verificationStatus: 'unverified', distanceKm: 6.2, delivery: true, pickup: true, deliveryEta: 'Usually next day', priceFactor: 1.04, stock: { med_03: 0 } }
].map(sample);

export const priceAt = (pharmacy, product) => Math.round(product.price * pharmacy.priceFactor * 100) / 100;
export const stockAt = (pharmacy, product) => (pharmacy.stock[product.id] ?? 50);
