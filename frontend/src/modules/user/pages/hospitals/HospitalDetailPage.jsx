import React, { useState } from 'react';
import { useParams } from 'react-router';
import { useHospital } from '../../hooks/queries';
import { errorMessage, hospitalsApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { SampleDataNotice } from '../../components/common/SampleDataNotice';
import { USER_PATHS } from '../../paths';
import { SCHEMES } from '../../constants/civic';
import { VerificationLine } from './hospitalParts';
import { SERVICE_LABELS, formatDate } from './hospitalConfig';

export const HospitalDetailPage = () => {
  const { hospitalId } = useParams();
  const { data: h, error, isLoading, reload } = useHospital(hospitalId);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [sent, setSent] = useState(false);
  const back = { to: USER_PATHS.hospitals, label: 'Hospitals' };

  if (error && !h) return <PageShell title="Hospital" back={back}><ErrorState error={error} onRetry={reload} title="We could not find this hospital" /></PageShell>;
  if (isLoading || !h) return <LoadingState label="Loading…" />;

  const verifiedBadges = h.empanelments.filter((e) => e.verified && e.source && e.verifiedOn);
  const mapUrl = `https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lng}#map=16/${h.lat}/${h.lng}`;

  const report = async () => {
    setBusy(true); setProblem('');
    try { await hospitalsApi.reportOutdated(h.id, note); setSent(true); setOpen(false); setNote(''); } catch (e) { setProblem(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <PageShell title={h.name} back={back}>
      <Card>
        <h2 className="lg:hidden text-[18px] font-bold break-words">{h.name}</h2>
        <p className="text-[13px] text-on-surface-variant">{h.type === 'government' ? 'Government hospital' : 'Private hospital'}</p>
        <VerificationLine h={h} />
        <dl className="grid grid-cols-[100px_1fr] gap-y-2 mt-3 text-[14px]">
          <dt className="text-on-surface-variant">Address</dt><dd>{h.address} {h.pincode}</dd>
          <dt className="text-on-surface-variant">Phone</dt><dd>{h.phone ? <a className="text-primary font-semibold" href={`tel:${h.phone}`}>{h.phone}</a> : 'Not available in this sample'}</dd>
          <dt className="text-on-surface-variant">Hours</dt><dd>{h.hours}</dd>
          <dt className="text-on-surface-variant">Services</dt><dd>{h.services.map((s) => SERVICE_LABELS[s]).join(', ')}</dd>
        </dl>
        <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex mt-3 h-10 px-4 items-center rounded-xl bg-surface-container text-[13px] font-semibold">Open on map</a>
      </Card>

      <Card title="Departments" className="mt-3">
        <div className="flex flex-wrap gap-2">{h.departments.map((d) => <span key={d} className="px-2.5 py-1 rounded-full bg-surface-container text-[12px]">{d}</span>)}</div>
      </Card>

      <Card title="Scheme empanelment" className="mt-3">
        {verifiedBadges.length > 0 ? (
          <ul className="flex flex-col gap-1.5">{verifiedBadges.map((e) => <li key={e.scheme} className="text-[13px]"><span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold text-[12px]">{SCHEMES.find((s) => s.id === e.scheme)?.name ?? e.scheme}</span> Source: {e.source}, checked {formatDate(e.verifiedOn)}</li>)}</ul>
        ) : <p className="text-[13px] text-on-surface-variant">No verified scheme empanelment is on record for this hospital. Ask the hospital help desk before you rely on a scheme.</p>}
      </Card>

      <div className="mt-3">
        {sent && <p role="status" className="text-[13px] text-primary font-semibold mb-2">Thank you. We have noted that this information may be out of date.</p>}
        {!open ? <button type="button" onClick={() => { setOpen(true); setSent(false); }} className="h-10 px-4 rounded-xl border border-outline-variant text-[13px] font-semibold">Report outdated information</button> : (
          <Card title="What is out of date?">
            {problem && <div className="mb-2"><FormAlert message={problem} /></div>}
            <label htmlFor="rep" className="sr-only">What is out of date</label>
            <textarea id="rep" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-xl border border-outline-variant p-3 text-[14px]" placeholder="For example: the phone number has changed" />
            <div className="mt-2 grid grid-cols-2 gap-2"><PrimaryButton onClick={report} loading={busy} loadingText="Sending…" disabled={note.trim().length < 5}>Send report</PrimaryButton><PrimaryButton variant="secondary" onClick={() => setOpen(false)}>Cancel</PrimaryButton></div>
          </Card>
        )}
      </div>
      <SampleDataNotice className="mt-3">This hospital is sample data and has not been verified.</SampleDataNotice>
    </PageShell>
  );
};
