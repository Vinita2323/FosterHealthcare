import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS, appointmentPath, rxPath } from '../paths';
import { fmtDateTime } from '../utils/time';
import { Badge, Btn, Card, Empty, Icon, Modal, Notice, PageHead } from '../components/ui';
import { LockNotice } from '../components/appointments';
import { RxForm, RxSheet } from '../components/Rx';

const backTo = (to, label) => <Link to={to} className="text-[12px] font-semibold text-brand-600 flex items-center gap-1 mb-1"><Icon name="arrow_back" className="text-[16px]" />{label}</Link>;

export const PrescriptionsPage = () => {
  const { prescriptions, appointments } = useDoctor();
  const waiting = appointments.filter((a) => a.status === 'completed' && !a.rxId);
  return (
    <div>
      <PageHead title="Prescriptions" sub="Issued prescriptions keep every version." />
      {waiting.length > 0 && (
        <div className="mb-4"><Notice tone="indigo" icon="edit_note" title={`${waiting.length} completed consultation${waiting.length > 1 ? 's' : ''} without a prescription`}>
          {waiting.map((a) => <Link key={a.id} to={appointmentPath(a.id)} className="underline font-semibold mr-3">{a.patient.name}</Link>)}</Notice></div>
      )}
      {prescriptions.length === 0 ? <Card><Empty icon="prescriptions" title="No prescriptions yet" hint="Complete a consultation to write one." /></Card> : (
        <div className="grid gap-2 sm:grid-cols-2">
          {prescriptions.map((r) => { const v = r.versions[r.versions.length - 1]; return (
            <Link key={r.id} to={rxPath(r.id)} className="rounded-lg bg-white ring-1 ring-slate-900/[0.06] p-3.5 hover:ring-brand-300 transition min-w-0">
              <div className="flex items-center justify-between gap-2"><p className="text-[14px] font-bold text-slate-900 truncate">{r.patientName}</p><Badge tone={r.versions.length > 1 ? 'amber' : 'green'}>{r.versions.length > 1 ? `v${v.v} · amended` : 'Issued'}</Badge></div>
              <p className="text-[12.5px] text-slate-500 truncate mt-0.5">{v.diagnosis}</p>
              <p className="text-[11.5px] text-slate-400 mt-1">{v.medicines.length} medicine(s) · {fmtDateTime(v.at)}</p>
            </Link>); })}
        </div>
      )}
    </div>
  );
};

export const WriteRxPage = () => {
  const { apptId } = useParams();
  const nav = useNavigate();
  const { appointments, approved, issueRx, say } = useDoctor();
  const a = appointments.find((x) => x.id === apptId);
  if (!a) return <Empty icon="search_off" title="Appointment not found" />;
  if (a.rxId) return <Notice tone="indigo" icon="info" title="A prescription already exists" action={<Link className="underline font-bold text-[12px]" to={rxPath(a.rxId)}>Open it to amend</Link>}>Issued prescriptions are amended with a new version, never rewritten.</Notice>;
  return (
    <div className="max-w-2xl mx-auto">
      <PageHead back={backTo(appointmentPath(a.id), 'Appointment')} title="New prescription" sub={`For ${a.patient.name}`} />
      {!approved ? <LockNotice what="Prescribing" /> : (
        <RxForm submitText="Issue prescription" onSubmit={(data) => { const r = issueRx(a.id, data); if (!r.ok) return say(r.error, 'err'); say('Prescription issued'); nav(rxPath(r.id), { replace: true }); }} />
      )}
    </div>
  );
};

export const RxDetailPage = () => {
  const { id } = useParams();
  const { prescriptions, amendRx, say } = useDoctor();
  const rx = prescriptions.find((r) => r.id === id);
  const [sel, setSel] = useState(null);
  const [amending, setAmending] = useState(false);
  const [confirm, setConfirm] = useState(null);
  if (!rx) return <div>{backTo(DOCTOR_PATHS.prescriptions, 'Prescriptions')}<Empty icon="search_off" title="Prescription not found" /></div>;
  const latest = rx.versions[rx.versions.length - 1];
  const shown = rx.versions.find((v) => v.v === (sel ?? latest.v)) || latest;

  return (
    <div className="max-w-3xl">
      <PageHead back={backTo(DOCTOR_PATHS.prescriptions, 'Prescriptions')} title={rx.patientName} sub={`${rx.versions.length} version${rx.versions.length > 1 ? 's' : ''}`}
        action={!amending && <Btn variant="soft" icon="edit" onClick={() => setAmending(true)}>Amend</Btn>} />
      {amending ? (
        <div>
          <div className="mb-3"><Notice tone="amber" icon="history" title="Amending creates a new version">The current version stays in the history. The patient will see the latest one.</Notice></div>
          <RxForm initial={{ diagnosis: latest.diagnosis, medicines: latest.medicines, advice: latest.advice, tests: latest.tests }} needReason submitText="Save as new version" onSubmit={(data, reason) => { if (reason.trim().length < 3) return say('An amendment needs a reason.', 'err'); setConfirm({ data, reason }); }} />
          <Btn variant="ghost" className="w-full mt-2" onClick={() => setAmending(false)}>Cancel</Btn>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4 items-start">
          <RxSheet rx={rx} version={shown} />
          <Card title="Version history">
            <ol className="grid gap-2">
              {[...rx.versions].reverse().map((v) => (
                <li key={v.v}><button type="button" onClick={() => setSel(v.v)} aria-pressed={shown.v === v.v} className={`w-full text-left rounded-lg p-2.5 ring-1 transition ${shown.v === v.v ? 'bg-brand-50 ring-brand-300' : 'bg-white ring-slate-200 hover:bg-slate-50'}`}>
                  <div className="flex justify-between gap-2"><span className="text-[13px] font-bold text-slate-800">Version {v.v}{v.v === latest.v ? ' · current' : ''}</span><span className="text-[11px] text-slate-400">{fmtDateTime(v.at)}</span></div>
                  <p className="text-[12px] text-slate-500 break-words">{v.reason}</p></button></li>
              ))}
            </ol>
          </Card>
        </div>
      )}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Save this amendment?" confirmText="Save version" onConfirm={() => { const r = amendRx(rx.id, confirm.data, confirm.reason); if (!r.ok) return say(r.error, 'err'); setConfirm(null); setAmending(false); setSel(null); say('New version saved'); }}>
        Version {latest.v} is kept in the history and version {latest.v + 1} becomes the one patients see.
      </Modal>
    </div>
  );
};
