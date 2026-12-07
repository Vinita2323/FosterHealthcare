/**
 * Emergency numbers, partners, government scheme information and first-aid guidance.
 *
 * Bundled in the app on purpose: the emergency screen must work with no network and no API.
 *
 * TODO before release: the official links below are the commonly published addresses but have NOT
 * been confirmed by the product owner. Confirm each one (see `linksConfirmed`) before launch.
 */

export const EMERGENCY_NUMBERS = [
  { number: '112', label: 'National emergency', detail: 'Police, fire, ambulance', primary: true },
  { number: '108', label: 'Ambulance', detail: 'Emergency ambulance (most states)' },
  { number: '102', label: 'Ambulance (where available)', detail: 'Patient transport, mainly for mothers and children in some states' }
];

/**
 * Ambulance partners. Only a partner with `liveDispatch: true` can be sent a request, and a request
 * is only ever "assigned" / "en route" / "arrived" when that partner's system says so.
 * `mockConfirms` makes the demo partner answer so the flow can be tried; a real partner would call back.
 */
export const EMERGENCY_PARTNERS = [
  { id: 'partner_demo_live', name: 'Demo Ambulance Network (sample)', liveDispatch: true, mockConfirms: true, phone: null, note: 'Sample partner for the demo. It is not a real ambulance service.' },
  { id: 'partner_demo_dir', name: 'City Care Ambulance (sample, directory only)', liveDispatch: false, mockConfirms: false, phone: null, note: 'Listed for information only. Call the partner directly.' }
];

/** Volunteer / NGO referral options for Zero Money Healthcare Mode. Empty until real partners are configured. */
export const VOLUNTEER_REFERRALS = [];

/** A general health helpline that exists in many states. Availability varies by state. */
export const HEALTH_HELPLINE = { number: '104', label: 'Health helpline', detail: 'Medical advice line run by many state governments' };

export const FIRST_AID = [
  { title: 'Chest pain or trouble breathing', steps: ['Call 112 or 108 straight away.', 'Help the person sit upright and loosen tight clothing.', 'Do not let them walk or climb stairs.', 'If they are not allergic and were advised aspirin before, follow that advice only.'] },
  { title: 'Heavy bleeding', steps: ['Press firmly on the wound with a clean cloth.', 'Keep pressing. Do not lift the cloth to check.', 'Raise the injured limb if you can.', 'Call 112 or 108 if it does not slow in a few minutes.'] },
  { title: 'Burns', steps: ['Cool the burn under running tap water for 20 minutes.', 'Remove rings or tight items near the burn before it swells.', 'Do not apply ice, butter or toothpaste.', 'Cover loosely with a clean non-fluffy cloth.'] },
  { title: 'Fainting or unconscious', steps: ['Check if they respond and are breathing.', 'If breathing, lay them on their side. If not, call 112 and start chest compressions if you know how.', 'Do not give food or water.'] },
  { title: 'Choking', steps: ['If they can cough, let them cough.', 'If they cannot breathe, give 5 firm back blows between the shoulder blades, then 5 abdominal thrusts.', 'Call 112 if it does not clear.'] },
  { title: 'Poisoning or overdose', steps: ['Call 112 or 108 and say what was taken, how much and when.', 'Keep the packet or container.', 'Do not make the person vomit unless a doctor tells you to.'] }
];

export const SCHEME_DISCLAIMER = 'Final eligibility and benefits are decided by the official scheme authority.';

export const SCHEMES = [
  {
    id: 'pmjay',
    name: 'Ayushman Bharat PM-JAY',
    short: 'Health cover for eligible families for hospital treatment',
    summary: 'A government health assurance scheme that covers hospital treatment for eligible families at empanelled hospitals.',
    eligibility: ['Eligibility is based on official deprivation and occupational criteria and on state lists.', 'Check your name on the official portal or at an empanelled hospital help desk.'],
    documents: ['Aadhaar or another government ID', 'Ration card or other proof used for your state list', 'Mobile number'],
    steps: ['Check eligibility on the official site or by calling the official helpline.', 'Visit an empanelled hospital and ask for the Ayushman Mitra help desk.', 'Complete e-KYC and get your Ayushman card.'],
    links: [{ label: 'Official PM-JAY site', url: 'https://pmjay.gov.in/' }],
    linksConfirmed: false,
    empanelmentKey: 'pmjay'
  },
  {
    id: 'abha',
    name: 'ABHA / Ayushman Bharat Digital Mission',
    short: 'A national digital health ID',
    summary: 'ABDM gives people an ABHA number and address so health records can be linked with consent. This app does not link ABHA yet.',
    eligibility: ['Any Indian resident can create an ABHA number.'],
    documents: ['Aadhaar or a driving licence, as the official site allows', 'Mobile number'],
    steps: ['Create your ABHA on the official site or in an ABDM-approved app.', 'Come back and note it in your profile (it will be shown as entered by you, not verified).'],
    links: [{ label: 'Create or manage ABHA', url: 'https://abha.abdm.gov.in/' }, { label: 'About ABDM', url: 'https://abdm.gov.in/' }],
    linksConfirmed: false
  },
  {
    id: 'esanjeevani',
    name: 'eSanjeevani',
    short: 'Free government telemedicine',
    summary: 'A government telemedicine service for consultations with doctors, run by the Ministry of Health.',
    eligibility: ['Open to patients. Services and hours depend on the state.'],
    documents: ['Mobile number for registration'],
    steps: ['Open the official site or app.', 'Register with your mobile number and request a consultation.'],
    links: [{ label: 'eSanjeevani', url: 'https://esanjeevani.mohfw.gov.in/' }],
    linksConfirmed: false
  },
  {
    id: 'janaushadhi',
    name: 'Jan Aushadhi',
    short: 'Low-cost generic medicines',
    summary: 'A government programme with stores selling quality generic medicines at lower prices.',
    eligibility: ['Open to everyone. Ask your doctor whether a generic is suitable.'],
    documents: ['A prescription for prescription-only medicines'],
    steps: ['Find a Jan Aushadhi Kendra on the official site.', 'Show your prescription and ask for the generic equivalent.'],
    links: [{ label: 'Jan Aushadhi', url: 'https://janaushadhi.gov.in/' }],
    linksConfirmed: false
  },
  {
    id: 'aam',
    name: 'Ayushman Arogya Mandir',
    short: 'Primary care centres near you',
    summary: 'Government primary health centres offering check-ups, screening for common conditions and basic medicines.',
    eligibility: ['Open to everyone in the catchment area.'],
    documents: ['Bring any previous health records you have'],
    steps: ['Find the centre nearest you through your local health department.', 'Visit during working hours.'],
    links: [{ label: 'National Health Authority', url: 'https://nha.gov.in/' }],
    linksConfirmed: false
  }
];
