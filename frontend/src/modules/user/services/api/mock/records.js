/**
 * Mock server: medical records, access history and consent-based sharing.
 * Records belong to one family member and are never listed under another.
 * Files are kept in this browser only (demo): small files are stored so they can be reopened after a reload.
 */
import { userTable, newId } from './db';
import { fail, requireString } from './helpers';
import { nowIso } from './accounts';
import { endOf } from '../../../utils/appointments';
import { MOCK_FILE_KEEP_BYTES, OTHER_KINDS, RECORD_CATEGORIES, UPLOAD_RULES } from '../../../constants/config';

const table = (user) => userTable(user.id);

const memberOf = (user, memberId) => {
  const m = table(user).get('family', []).find((x) => x.id === memberId);
  if (!m) fail(422, 'validation_error', 'Choose whose record this is.', 'memberId');
  return m;
};
export const writableMember = (user, memberId) => {
  const m = memberOf(user, memberId);
  if (m.manageMode === 'self' && m.relation !== 'Self') {
    fail(403, 'view_only', `${m.name} manages their own account, so you can only view their information.`, 'memberId');
  }
  return m;
};

// --- Access log -------------------------------------------------------------

export const logAccess = (user, recordId, action, by, note = null) => {
  const t = table(user);
  t.set('recordAccess', [{ id: newId('acc'), recordId, action, by, note, at: nowIso() }, ...t.get('recordAccess', [])].slice(0, 1000));
};

// --- Records ----------------------------------------------------------------

/** Stored uploads + prescriptions issued by consultations + lab reports, as one list. */
const allRecords = (user) => {
  const t = table(user);
  const family = t.get('family', []);
  const stored = t.get('records', []);
  const issued = t.get('prescriptions', []).map((rx) => ({
    id: rx.id,
    memberId: rx.memberId,
    category: 'prescription',
    kind: null,
    title: `Prescription – ${rx.doctor.name}`,
    date: rx.issuedAt.slice(0, 10),
    source: `Issued by ${rx.doctor.name}`,
    sourceType: 'issued',
    file: null,
    structured: { kind: 'prescription', summary: rx.summary, medicines: rx.medicines, advice: rx.advice, followUp: rx.followUp },
    appointmentId: rx.appointmentId,
    isSampleData: !!rx.isSampleData,
    createdAt: rx.issuedAt
  }));
  const known = new Set(family.map((m) => m.id));
  return [...stored, ...issued]
    .filter((r) => known.has(r.memberId))
    .map((r) => ({ ...r, patientName: family.find((m) => m.id === r.memberId)?.name ?? '' }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt.localeCompare(a.createdAt));
};

const withoutFileData = (r) => (r.file ? { ...r, file: { ...r.file, dataUrl: undefined, hasPreview: !!r.file.dataUrl } } : r);

const findRecord = (user, id) => {
  const r = allRecords(user).find((x) => x.id === id);
  if (!r) fail(404, 'not_found', 'Record not found.');
  return r;
};

export const records = {
  list({ user, query }) {
    let list = allRecords(user);
    if (query.memberId && query.memberId !== 'all') list = list.filter((r) => r.memberId === query.memberId);
    if (query.category) list = list.filter((r) => r.category === query.category);
    if (query.from) list = list.filter((r) => r.date >= query.from);
    if (query.to) list = list.filter((r) => r.date <= query.to);
    if (query.q) list = list.filter((r) => r.title.toLowerCase().includes(String(query.q).toLowerCase()));
    return list.map(withoutFileData);
  },

  get({ user, params }) {
    return withoutFileData(findRecord(user, params.id));
  },

  upload({ user, body }) {
    const member = writableMember(user, body?.memberId);
    const title = requireString(body?.title, 'title', 'Title', { min: 2, max: 100 });
    if (!RECORD_CATEGORIES[body?.category]) fail(422, 'validation_error', 'Choose a category.', 'category');
    const kind = body.category === 'other' ? (OTHER_KINDS[body?.kind] ? body.kind : 'other') : null;
    const date = typeof body?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date) ? body.date : null;
    if (!date) fail(422, 'validation_error', 'Choose the date on the document.', 'date');
    if (date > new Date().toISOString().slice(0, 10)) fail(422, 'validation_error', 'The date cannot be in the future.', 'date');
    const f = body?.file;
    if (!f || typeof f.name !== 'string') fail(422, 'validation_error', 'Choose a file to upload.', 'file');
    if (!UPLOAD_RULES.types[f.mime]) fail(422, 'unsupported_file', 'Only PDF, JPG or PNG files can be uploaded.', 'file');
    if (!(f.size > 0) || f.size > UPLOAD_RULES.maxBytes) fail(422, 'file_too_large', 'The file is larger than 10 MB.', 'file');

    const record = {
      id: newId('rec'),
      memberId: member.id,
      category: body.category,
      kind,
      title,
      date,
      source: 'Uploaded by you',
      sourceType: 'uploaded',
      file: {
        name: f.name.slice(0, 120),
        mime: f.mime,
        size: f.size,
        // Demo storage: only small files are kept so localStorage does not overflow
        dataUrl: typeof f.dataUrl === 'string' && f.size <= MOCK_FILE_KEEP_BYTES ? f.dataUrl : null,
        storedOnDeviceOnly: true
      },
      structured: null,
      appointmentId: null,
      isSampleData: false,
      createdAt: nowIso()
    };
    const t = table(user);
    t.set('records', [record, ...t.get('records', [])]);
    logAccess(user, record.id, 'uploaded', 'You');
    return withoutFileData(record);
  },

  remove({ user, params }) {
    const t = table(user);
    const rec = t.get('records', []).find((r) => r.id === params.id);
    if (!rec) fail(404, 'not_found', 'Only documents you uploaded can be deleted.');
    writableMember(user, rec.memberId);
    t.set('records', t.get('records', []).filter((r) => r.id !== params.id));
    return null;
  },

  /** The file itself (for preview / download). Opening the preview counts as a view; `download` logs a download. */
  file({ user, params, body }) {
    const rec = findRecord(user, params.id);
    logAccess(user, rec.id, body?.download ? 'downloaded' : 'viewed', 'You');
    return { id: rec.id, file: rec.file, structured: rec.structured, title: rec.title };
  },

  /** Records a view of the detail page. */
  view({ user, params }) {
    const rec = findRecord(user, params.id);
    logAccess(user, rec.id, 'viewed', 'You');
    return null;
  },

  access({ user, params }) {
    findRecord(user, params.id);
    return table(user).get('recordAccess', []).filter((a) => a.recordId === params.id);
  }
};

// --- Sharing ----------------------------------------------------------------

const shareState = (s) => (s.revokedAt ? 'revoked' : new Date(s.expiresAt) <= new Date() ? 'expired' : 'active');

export const shares = {
  list({ user }) {
    return table(user).get('shares', []).map((s) => ({ ...s, state: shareState(s) }));
  },

  /** { recordIds, appointmentId, purpose, expiry: '24h'|'7d'|'appointment_end' } — the provider comes from the appointment. */
  create({ user, body }) {
    const t = table(user);
    const apt = t.get('appointments', []).find((a) => a.id === body?.appointmentId);
    if (!apt) fail(422, 'validation_error', 'Choose the doctor you want to share with.', 'appointmentId');
    const ids = Array.isArray(body?.recordIds) ? [...new Set(body.recordIds)] : [];
    if (ids.length === 0) fail(422, 'validation_error', 'Choose at least one record to share.', 'recordIds');
    const all = allRecords(user);
    const chosen = ids.map((id) => all.find((r) => r.id === id));
    if (chosen.some((r) => !r)) fail(422, 'validation_error', 'One of the records could not be found.', 'recordIds');
    if (new Set(chosen.map((r) => r.memberId)).size > 1) fail(422, 'validation_error', 'Share records of one person at a time.', 'recordIds');
    if (chosen[0].memberId !== apt.memberId) fail(422, 'validation_error', 'This appointment is for a different person than these records.', 'appointmentId');
    const purpose = requireString(body?.purpose, 'purpose', 'Purpose', { min: 3, max: 200 });
    const now = Date.now();
    let expiresAt;
    if (body?.expiry === '24h') expiresAt = now + 24 * 3600000;
    else if (body?.expiry === '7d') expiresAt = now + 7 * 24 * 3600000;
    else if (body?.expiry === 'appointment_end') {
      expiresAt = endOf(apt).getTime();
      if (expiresAt <= now) fail(422, 'validation_error', 'That appointment has already ended. Choose another expiry.', 'expiry');
    } else fail(422, 'validation_error', 'Choose how long the share lasts.', 'expiry');

    const share = {
      id: newId('shr'),
      recordIds: ids,
      recordTitles: chosen.map((r) => r.title),
      memberId: apt.memberId,
      patientName: apt.patient.name,
      appointmentId: apt.id,
      providerName: apt.doctor.name,
      purpose,
      createdAt: nowIso(),
      expiresAt: new Date(expiresAt).toISOString(),
      revokedAt: null
    };
    t.set('shares', [share, ...t.get('shares', [])]);
    ids.forEach((id) => logAccess(user, id, 'shared', 'You', `Shared with ${share.providerName} for: ${purpose}`));
    return { ...share, state: 'active' };
  },

  revoke({ user, params }) {
    const t = table(user);
    const s = t.get('shares', []).find((x) => x.id === params.id);
    if (!s) fail(404, 'not_found', 'Share not found.');
    if (s.revokedAt) return { ...s, state: 'revoked' };
    const updated = { ...s, revokedAt: nowIso() };
    t.set('shares', t.get('shares', []).map((x) => (x.id === s.id ? updated : x)));
    s.recordIds.forEach((id) => logAccess(user, id, 'share_revoked', 'You', `Access for ${s.providerName} ended`));
    return { ...updated, state: 'revoked' };
  },

  /** Test only: what the provider would get. A revoked or expired share returns an error. */
  providerView({ user, params }) {
    const t = table(user);
    const s = t.get('shares', []).find((x) => x.id === params.id);
    if (!s) fail(404, 'not_found', 'Share not found.');
    const state = shareState(s);
    if (state === 'revoked') fail(403, 'share_revoked', 'The patient has revoked this share.');
    if (state === 'expired') fail(403, 'share_expired', 'This share has expired.');
    const all = allRecords(user);
    const list = s.recordIds.map((id) => all.find((r) => r.id === id)).filter(Boolean);
    list.forEach((r) => logAccess(user, r.id, 'viewed_by_provider', s.providerName));
    return { share: { ...s, state }, records: list.map(withoutFileData) };
  }
};
