/**
 * Mock server: hospitals, Seva Healthcare cases, emergency alerts/requests and content (banners).
 * All hospitals, programmes and partners here are sample data and are never shown as verified.
 */
import { userTable, newId, sharedTable } from './db';
import { fail, requireString } from './helpers';
import { nowIso } from './accounts';
import { notify } from './notify';
import { DEMO_STEP_SECONDS } from '../../../constants/config';
import { EMERGENCY_PARTNERS } from '../../../constants/civic';
import { SEVA_CASE_STATUS as SS, EMERGENCY_REQUEST_STATUS as ES } from '../../../constants/statuses';
import { writableMember } from './records';

const STEP_MS = DEMO_STEP_SECONDS * 1000;
const table = (user) => userTable(user.id);
const ev = (status, note, at = nowIso()) => ({ status, at, note });

// --- Hospitals ----------------------------------------------------------------

/** Sample coordinates in Bengaluru. `verificationStatus` stays 'unverified' because nobody has checked them. */
const H = (h) => ({
  verificationStatus: 'unverified', lastVerified: null, isSampleData: true, hours: 'Hours not confirmed',
  empanelments: [], // [{ scheme, verified, source, verifiedOn }] – badges only show when verified === true
  ...h
});
const HOSPITALS = [
  H({ id: 'hos_01', name: 'Sample District Hospital', type: 'government', address: '1 Hospital Road, Sample City', pincode: '560001', phone: null, lat: 12.9716, lng: 77.5946, services: ['opd', 'emergency', 'imaging', 'inpatient'], departments: ['General Medicine', 'Paediatrics', 'Orthopaedics', 'Obstetrics'], hours: 'OPD 9 AM to 1 PM (sample). Emergency 24 hours (sample).' }),
  H({ id: 'hos_02', name: 'Sample Community Health Centre', type: 'government', address: '22 Lake View Road, Sample City', pincode: '560034', phone: null, lat: 12.935, lng: 77.6245, services: ['opd', 'emergency'], departments: ['General Medicine', 'Paediatrics'], hours: 'OPD 9 AM to 4 PM (sample).' }),
  H({ id: 'hos_03', name: 'Sample City Multispeciality Hospital', type: 'private', address: '8 Ring Road, Sample City', pincode: '560038', phone: null, lat: 12.9784, lng: 77.6408, services: ['opd', 'emergency', 'imaging', 'inpatient'], departments: ['Cardiology', 'Neurology', 'General Medicine', 'Orthopaedics', 'Gynaecology'], hours: 'Open 24 hours (sample).' }),
  H({ id: 'hos_04', name: 'Sample Women and Child Care Hospital', type: 'private', address: '14 Garden Street, Sample City', pincode: '560011', phone: null, lat: 12.9279, lng: 77.5838, services: ['opd', 'inpatient', 'imaging'], departments: ['Gynaecology', 'Paediatrics'], hours: 'OPD 10 AM to 6 PM (sample).' }),
  H({ id: 'hos_05', name: 'Sample Imaging and Diagnostics Centre', type: 'private', address: '5 Market Road, Sample City', pincode: '560045', phone: null, lat: 13.0358, lng: 77.597, services: ['opd', 'imaging'], departments: ['Radiology'], hours: '8 AM to 8 PM (sample).' }),
  H({ id: 'hos_06', name: 'Sample Trauma and Emergency Centre', type: 'private', address: '30 Highway Junction, Sample City', pincode: '560067', phone: null, lat: 12.9698, lng: 77.75, services: ['emergency', 'imaging', 'inpatient'], departments: ['Emergency Medicine', 'Orthopaedics', 'Surgery'], hours: 'Open 24 hours (sample).' })
];
const REF = { lat: 12.9716, lng: 77.5946 }; // sample "city centre" used when the user has not shared a location

const km = (a, b) => {
  const r = (d) => (d * Math.PI) / 180;
  const x = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(x)) * 10) / 10;
};

export const hospitals = {
  /** ?q, specialty, service, type, emergency=1, lat, lng — sorted by distance. */
  list({ query = {} }) {
    const q = String(query.q ?? '').trim().toLowerCase();
    const from = query.lat && query.lng ? { lat: Number(query.lat), lng: Number(query.lng) } : REF;
    return HOSPITALS
      .filter((h) => !q || [h.name, h.address, h.pincode, ...h.departments].some((f) => f.toLowerCase().includes(q)))
      .filter((h) => !query.specialty || h.departments.some((d) => d.toLowerCase().includes(String(query.specialty).toLowerCase())))
      .filter((h) => !query.service || h.services.includes(query.service))
      .filter((h) => !query.type || h.type === query.type)
      .filter((h) => !(query.emergency === '1') || h.services.includes('emergency'))
      .map((h) => ({ ...h, distanceKm: km(from, h), distanceFromYou: !!(query.lat && query.lng) }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  },
  get({ params }) {
    const h = HOSPITALS.find((x) => x.id === params.id);
    if (!h) fail(404, 'not_found', 'We could not find this hospital.');
    return { ...h, distanceKm: km(REF, h), distanceFromYou: false };
  },
  report({ user, params, body }) {
    const h = HOSPITALS.find((x) => x.id === params.id);
    if (!h) fail(404, 'not_found', 'We could not find this hospital.');
    const note = requireString(body?.note, 'note', 'What is out of date', { min: 5, max: 300 });
    const t = table(user);
    const entry = { id: newId('rpt'), hospitalId: h.id, note, at: nowIso() };
    t.set('hospitalReports', [entry, ...t.get('hospitalReports', [])]);
    return { id: entry.id, received: true };
  }
};

// --- Seva Healthcare ------------------------------------------------------------

const PROGRAMMES = [
  { id: 'prog_consult', kind: 'consultation', name: 'Free sponsored consultations', summary: 'Book a consultation with a sponsored doctor at no cost. Eligibility is checked before you confirm.', availability: 'available', link: '/user/doctors?free=1' },
  {
    id: 'prog_medicine', kind: 'medicine', name: 'Medicine assistance', summary: 'Help with the cost of prescribed medicines for people who need it.', availability: 'limited', quota: 8,
    fields: [{ id: 'medicines', label: 'Medicines you need', type: 'textarea', required: true }, { id: 'monthlyNeed', label: 'How long do you need them?', type: 'text', required: true }, { id: 'notes', label: 'Anything else we should know (optional)', type: 'textarea', required: false }],
    documents: [{ id: 'prescription', label: 'Doctor’s prescription', required: true }]
  },
  {
    id: 'prog_treatment', kind: 'treatment', name: 'Treatment support', summary: 'Support towards the cost of a planned treatment or surgery.', availability: 'limited', quota: 3,
    fields: [{ id: 'treatment', label: 'Treatment needed', type: 'text', required: true }, { id: 'provider', label: 'Hospital or provider', type: 'text', required: true }, { id: 'estimate', label: 'Estimated cost (₹)', type: 'number', required: true }, { id: 'notes', label: 'Anything else we should know (optional)', type: 'textarea', required: false }],
    documents: [{ id: 'estimate', label: 'Cost estimate from the hospital', required: true }, { id: 'doctor_letter', label: 'Doctor’s letter or diagnosis', required: true }]
  },
  { id: 'prog_camp', kind: 'camp', name: 'Health camps', summary: 'Free check-up camps in your area.', availability: 'coming_soon' },
  { id: 'prog_eye', kind: 'camp', name: 'Eye screening drive', summary: 'A past screening drive.', availability: 'closed' }
];
const QUOTA_KEY = 'sevaUsed';

const quotaLeft = (p) => (p.quota == null ? null : Math.max(0, p.quota - (sharedTable.get(QUOTA_KEY, {})[p.id] ?? 0)));
const withLive = (p) => {
  const left = quotaLeft(p);
  const availability = p.availability === 'limited' && left === 0 ? 'closed' : p.availability;
  return { ...p, availability, quotaLeft: left, isSampleData: true };
};

/** Where a case goes next, one step per DEMO_STEP_SECONDS. Hooks: "unclear" asks for a document again, "decline" declines. */
const progressCase = (user, c) => {
  if (!c.progress || c.finalised || [SS.DECLINED, SS.COMPLETED, SS.DOCUMENTS_NEEDED].includes(c.status)) return c;
  let next = c;
  const now = Date.now();
  let last = c.progress.lastAt;
  const text = JSON.stringify(c.fields ?? {}).toLowerCase();
  while (now - last >= STEP_MS) {
    last += STEP_MS;
    const at = new Date(last).toISOString();
    if (next.status === SS.RECEIVED) {
      if (text.includes('unclear') && !next.resubmitted) {
        const doc = next.documents[0]?.id ?? 'document';
        next = { ...next, status: SS.DOCUMENTS_NEEDED, documentsRequested: [{ id: doc, reason: 'The file could not be read. Please upload a clearer copy.' }], timeline: [...next.timeline, ev(SS.DOCUMENTS_NEEDED, 'A document could not be read. Please upload it again', at)] };
        notify(user.id, { category: 'seva', title: 'Documents needed', body: `${next.programName}: please upload a clearer copy`, link: `/user/seva/cases/${next.id}` });
        break;
      }
      next = { ...next, status: SS.UNDER_REVIEW, timeline: [...next.timeline, ev(SS.UNDER_REVIEW, 'A reviewer is looking at your application', at)] };
    } else if (next.status === SS.UNDER_REVIEW) {
      if (text.includes('decline') && !next.reconsiderationRequested) {
        next = { ...next, status: SS.DECLINED, decision: { outcome: 'declined', reason: 'This application did not meet the programme’s conditions. (Demo decision)', at }, timeline: [...next.timeline, ev(SS.DECLINED, 'Application declined', at)] };
        notify(user.id, { category: 'seva', title: 'Application declined', body: `${next.programName}: open it to see the reason`, link: `/user/seva/cases/${next.id}` });
        break;
      }
      next = { ...next, status: SS.APPROVED, decision: { outcome: 'approved', reason: 'Approved by the sample programme. (Demo decision)', at }, timeline: [...next.timeline, ev(SS.APPROVED, 'Application approved', at)] };
      notify(user.id, { category: 'seva', title: 'Application approved', body: next.programName, link: `/user/seva/cases/${next.id}` });
    } else if (next.status === SS.APPROVED) {
      next = { ...next, status: SS.FUNDED, timeline: [...next.timeline, ev(SS.FUNDED, 'Support has been arranged (sample)', at)] };
    } else if (next.status === SS.FUNDED) {
      next = { ...next, status: SS.COMPLETED, finalised: true, timeline: [...next.timeline, ev(SS.COMPLETED, 'Case completed', at)] };
      break;
    } else break;
  }
  if (next === c) return c;
  next = { ...next, progress: { lastAt: last } };
  table(user).set('sevaCases', table(user).get('sevaCases', []).map((x) => (x.id === next.id ? next : x)));
  return next;
};

const omit = (obj, ...keys) => Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));
const publicCase = (c) => omit(c, 'progress', 'finalised');
const findCase = (user, id) => {
  const c = table(user).get('sevaCases', []).find((x) => x.id === id);
  if (!c) fail(404, 'not_found', 'We could not find this case.');
  return c;
};

export const seva = {
  programmes: () => PROGRAMMES.map(withLive),
  listCases: ({ user }) => table(user).get('sevaCases', []).map((c) => publicCase(progressCase(user, c))),
  getCase: ({ user, params }) => publicCase(progressCase(user, findCase(user, params.id))),

  /** { programId, memberId, fields:{}, documents:[{id,name,size}] } — only the programme's own fields and documents. */
  createCase({ user, body }) {
    const p = PROGRAMMES.map(withLive).find((x) => x.id === body?.programId);
    if (!p || !p.fields) fail(404, 'not_found', 'This programme does not take applications.');
    if (p.availability !== 'available' && p.availability !== 'limited') fail(409, 'not_available', 'This programme is not open for applications right now.');
    if (p.availability === 'limited' && p.quotaLeft === 0) fail(409, 'quota_full', 'This programme has no places left.');
    const member = writableMember(user, body.memberId);
    const fields = {};
    p.fields.forEach((f) => {
      const v = String(body.fields?.[f.id] ?? '').trim();
      if (f.required && !v) fail(422, 'validation_error', `${f.label} is required.`, f.id);
      if (f.type === 'number' && v && !(Number(v) > 0)) fail(422, 'validation_error', `${f.label} must be a positive number.`, f.id);
      if (v.length > 500) fail(422, 'validation_error', `${f.label} is too long.`, f.id);
      if (v) fields[f.id] = v;
    });
    const docs = [];
    p.documents.forEach((d) => {
      const given = (body.documents ?? []).find((x) => x.id === d.id);
      if (d.required && !given?.name) fail(422, 'validation_error', `Attach: ${d.label}.`, `doc_${d.id}`);
      if (given?.name) docs.push({ id: d.id, label: d.label, name: String(given.name).slice(0, 120), size: Number(given.size) || 0, uploadedAt: nowIso() });
    });
    const used = sharedTable.get(QUOTA_KEY, {});
    if (p.quota != null) sharedTable.set(QUOTA_KEY, { ...used, [p.id]: (used[p.id] ?? 0) + 1 });
    const c = {
      id: `SEVA-${newId('c').slice(2, 8).toUpperCase()}`, programId: p.id, programName: p.name, memberId: member.id, patient: { id: member.id, name: member.name },
      status: SS.RECEIVED, fields, documents: docs, documentsRequested: [], decision: null, createdAt: nowIso(),
      progress: { lastAt: Date.now() }, timeline: [ev(SS.RECEIVED, 'We received your application. Submitting does not guarantee approval')]
    };
    table(user).set('sevaCases', [c, ...table(user).get('sevaCases', [])]);
    notify(user.id, { category: 'seva', title: 'Application received', body: `${p.name} · ${c.id}`, link: `/user/seva/cases/${c.id}` });
    return publicCase(c);
  },

  /** { documents:[{id,name,size}] } — re-upload requested documents. */
  addDocuments({ user, params, body }) {
    const c = progressCase(user, findCase(user, params.id));
    if (c.status !== SS.DOCUMENTS_NEEDED) fail(409, 'not_requested', 'No documents are needed for this case right now.');
    const docs = [...c.documents];
    c.documentsRequested.forEach((r) => {
      const given = (body?.documents ?? []).find((x) => x.id === r.id);
      if (!given?.name) fail(422, 'validation_error', 'Attach the document we asked for.', `doc_${r.id}`);
      const i = docs.findIndex((d) => d.id === r.id);
      const entry = { id: r.id, label: docs[i]?.label ?? r.id, name: String(given.name).slice(0, 120), size: Number(given.size) || 0, uploadedAt: nowIso() };
      if (i >= 0) docs[i] = entry; else docs.push(entry);
    });
    const next = { ...c, documents: docs, documentsRequested: [], resubmitted: true, status: SS.UNDER_REVIEW, progress: { lastAt: Date.now() }, timeline: [...c.timeline, ev(SS.UNDER_REVIEW, 'Documents received. Back under review')] };
    table(user).set('sevaCases', table(user).get('sevaCases', []).map((x) => (x.id === c.id ? next : x)));
    return publicCase(next);
  },

  /** { reason } — only for a declined case. */
  reconsider({ user, params, body }) {
    const c = progressCase(user, findCase(user, params.id));
    if (c.status !== SS.DECLINED) fail(409, 'not_declined', 'Only a declined case can be reconsidered.');
    if (c.reconsiderationRequested) fail(409, 'already_requested', 'You have already asked for this case to be reconsidered.');
    const reason = requireString(body?.reason, 'reason', 'Why should it be reconsidered', { min: 5, max: 400 });
    const next = {
      ...c, reconsiderationRequested: true, reconsiderationReason: reason, status: SS.UNDER_REVIEW, resubmitted: true,
      decision: null, progress: { lastAt: Date.now() }, timeline: [...c.timeline, ev(SS.UNDER_REVIEW, `You asked for reconsideration: ${reason}`)]
    };
    table(user).set('sevaCases', table(user).get('sevaCases', []).map((x) => (x.id === c.id ? next : x)));
    return publicCase(next);
  }
};

// --- Emergency -----------------------------------------------------------------

const mapsLink = (loc) => (loc.lat != null && loc.lng != null ? `https://www.google.com/maps?q=${loc.lat},${loc.lng}` : null);

const validLocation = (loc) => {
  const text = String(loc?.text ?? '').trim();
  const hasCoords = Number.isFinite(Number(loc?.lat)) && Number.isFinite(Number(loc?.lng)) && loc?.lat !== '' && loc?.lat != null;
  if (!text && !hasCoords) fail(422, 'validation_error', 'Add your location or a landmark.', 'location');
  return { text: text.slice(0, 200), lat: hasCoords ? Number(loc.lat) : null, lng: hasCoords ? Number(loc.lng) : null };
};

const REQ_STEPS = [ES.SENT, ES.ACKNOWLEDGED_BY_PROVIDER, ES.ASSIGNED, ES.EN_ROUTE, ES.ARRIVED, ES.CLOSED];
const REQ_NOTES = {
  [ES.ACKNOWLEDGED_BY_PROVIDER]: 'The provider confirmed they have your request',
  [ES.ASSIGNED]: 'The provider says an ambulance is assigned',
  [ES.EN_ROUTE]: 'The provider says the ambulance is on the way',
  [ES.ARRIVED]: 'The provider says the ambulance has arrived',
  [ES.CLOSED]: 'Request closed'
};

/** Moves a request forward ONLY when the partner (mock) confirms. A partner that never answers leaves it at `sent`. */
const progressRequest = (user, r) => {
  const partner = EMERGENCY_PARTNERS.find((p) => p.id === r.partnerId);
  if (!partner?.mockConfirms || r.status === ES.CLOSED || r.status === ES.FAILED) return r;
  let idx = REQ_STEPS.indexOf(r.status);
  let { lastAt } = r.progress;
  let next = r;
  const now = Date.now();
  while (idx < REQ_STEPS.length - 1 && now - lastAt >= STEP_MS) {
    idx += 1;
    lastAt += STEP_MS;
    next = { ...next, status: REQ_STEPS[idx], timeline: [...next.timeline, ev(REQ_STEPS[idx], REQ_NOTES[REQ_STEPS[idx]], new Date(lastAt).toISOString())] };
  }
  if (next === r) return r;
  next = { ...next, progress: { lastAt } };
  table(user).set('emergencyRequests', table(user).get('emergencyRequests', []).map((x) => (x.id === next.id ? next : x)));
  return next;
};
const publicReq = (r) => omit(r, 'progress');

export const emergency = {
  /** { contactIds[], location:{text,lat,lng} } → one message, per-contact delivery status (mock). */
  alertContacts({ user, body }) {
    const contacts = table(user).get('profile', {}).emergencyContacts ?? [];
    const ids = Array.isArray(body?.contactIds) ? body.contactIds : [];
    const chosen = contacts.filter((c) => ids.includes(c.id));
    if (chosen.length === 0) fail(422, 'validation_error', 'Choose at least one contact.', 'contactIds');
    const location = validLocation(body?.location);
    const link = mapsLink(location);
    const message = `${user.name} needs urgent help. Location: ${location.text || 'shared as a map link'}${link ? ` ${link}` : ''}. Time: ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}. Call back on ${user.phone}.`;
    const deliveries = chosen.map((c) => (c.phone
      ? { contactId: c.id, name: c.name, status: 'sent', note: 'Handed to the message service (demo: nothing is actually sent)' }
      : { contactId: c.id, name: c.name, status: 'failed', note: 'No phone number saved for this contact' }));
    const alert = { id: newId('alr'), message, location, deliveries, at: nowIso() };
    const t = table(user);
    t.set('emergencyAlerts', [alert, ...t.get('emergencyAlerts', [])].slice(0, 50));
    notify(user.id, { category: 'appointments', title: 'Emergency alert recorded', body: `${deliveries.filter((d) => d.status === 'sent').length} of ${deliveries.length} contacts`, link: '/user/emergency' });
    return alert;
  },
  listAlerts: ({ user }) => table(user).get('emergencyAlerts', []),

  partners: () => EMERGENCY_PARTNERS.map((p) => omit(p, 'mockConfirms')),

  /** { partnerId, location, callback, notes? } — only for partners with live dispatch. No diagnosis is collected. */
  createRequest({ user, body }) {
    const partner = EMERGENCY_PARTNERS.find((p) => p.id === body?.partnerId);
    if (!partner) fail(404, 'not_found', 'We could not find this ambulance partner.');
    if (!partner.liveDispatch) fail(409, 'not_dispatchable', 'This provider does not take requests here. Please call them directly.');
    const location = validLocation(body?.location);
    const callback = String(body?.callback ?? '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(callback)) fail(422, 'validation_error', 'Enter a valid 10-digit callback number.', 'callback');
    const notes = String(body?.notes ?? '').trim().slice(0, 200);
    const r = {
      id: `EMR-${newId('e').slice(2, 8).toUpperCase()}`, partnerId: partner.id, partnerName: partner.name, location, callback, notes,
      status: ES.SENT, createdAt: nowIso(), progress: { lastAt: Date.now() },
      timeline: [ev(ES.SENT, 'Request sent. Awaiting provider confirmation. Call 112 or 108 if this is urgent')]
    };
    const t = table(user);
    t.set('emergencyRequests', [r, ...t.get('emergencyRequests', [])].slice(0, 50));
    return publicReq(r);
  },
  listRequests: ({ user }) => table(user).get('emergencyRequests', []).map((r) => publicReq(progressRequest(user, r))),
  getRequest({ user, params }) {
    const r = table(user).get('emergencyRequests', []).find((x) => x.id === params.id);
    if (!r) fail(404, 'not_found', 'We could not find this request.');
    return publicReq(progressRequest(user, r));
  },
  closeRequest({ user, params }) {
    const r = table(user).get('emergencyRequests', []).find((x) => x.id === params.id);
    if (!r) fail(404, 'not_found', 'We could not find this request.');
    if ([ES.CLOSED, ES.FAILED].includes(r.status)) return publicReq(r);
    const next = { ...r, status: ES.CLOSED, timeline: [...r.timeline, ev(ES.CLOSED, 'You closed this request')] };
    table(user).set('emergencyRequests', table(user).get('emergencyRequests', []).map((x) => (x.id === r.id ? next : x)));
    return publicReq(next);
  }
};

// --- Content (banners and announcements) ------------------------------------------

const day = 86400000;
export const content = {
  list() {
    const now = Date.now();
    const all = [
      { id: 'bn_seva', kind: 'banner', title: 'Free and assisted care', body: 'See programmes that may help with consultations, medicines and treatment costs.', image: null, link: '/user/seva', startsAt: new Date(now - day).toISOString(), endsAt: new Date(now + 90 * day).toISOString(), priority: 2 },
      { id: 'bn_schemes', kind: 'banner', title: 'Government health schemes', body: 'Find out about PM-JAY, ABHA, eSanjeevani and Jan Aushadhi.', image: null, link: '/user/schemes', startsAt: new Date(now - day).toISOString(), endsAt: new Date(now + 90 * day).toISOString(), priority: 1 },
      { id: 'bn_old', kind: 'banner', title: 'An expired banner', body: 'This one should never show.', image: null, link: null, startsAt: new Date(now - 30 * day).toISOString(), endsAt: new Date(now - day).toISOString(), priority: 9 },
      { id: 'an_demo', kind: 'announcement', title: 'This is a demo', body: 'All doctors, hospitals, pharmacies and labs in this app are sample data. Payments are tests.', image: null, link: null, startsAt: new Date(now - day).toISOString(), endsAt: new Date(now + 90 * day).toISOString(), priority: 1 }
    ];
    return all.filter((c) => Date.parse(c.startsAt) <= now && now <= Date.parse(c.endsAt)).sort((a, b) => b.priority - a.priority);
  }
};
