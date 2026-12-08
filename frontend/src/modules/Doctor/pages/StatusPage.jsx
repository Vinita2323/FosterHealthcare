import React from 'react';
import { Link } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS } from '../paths';
import { fmtDateTime } from '../utils/time';
import { Badge, Btn, Card, Icon, Notice, PageHead, STATUS } from '../components/ui';

const FLOW = [['draft', 'Draft'], ['submitted', 'Submitted'], ['under_review', 'Under review'], ['approved', 'Approved']];
const ORDER = { draft: 0, submitted: 1, under_review: 2, approved: 3, rejected: 2, more_info: 2 };

export const StatusPage = () => {
  const { doctor, demoSetStatus, audit, approved } = useDoctor();
  const s = STATUS[doctor.status];
  const at = ORDER[doctor.status];
  const mine = audit.filter((a) => a.who === doctor.name || a.who === 'Demo reviewer').slice(-5).reverse();

  return (
    <div className="max-w-2xl mx-auto">
      <PageHead title="Verification status" sub="We only show a doctor as verified after their registration is checked." />
      <Card>
        <div className="flex items-center gap-3">
          <span className={`w-12 h-12 rounded-lg flex items-center justify-center ${approved ? 'bg-leaf-100 text-leaf-600' : 'bg-brand-100 text-brand-600'}`}><Icon name={s.icon} className="text-[28px]" fill /></span>
          <div><p className="text-[12px] font-medium text-slate-500">Current status</p><p className="text-[18px] font-bold text-slate-900">{s.label}</p></div>
        </div>
        <ol className="mt-5 grid grid-cols-4 gap-1">
          {FLOW.map(([k, l], i) => (
            <li key={k} className="text-center">
              <span className={`mx-auto w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold ${i < at || (i === at && approved) ? 'bg-leaf-500 text-white' : i === at ? 'bg-brand-600 text-white ring-4 ring-brand-100' : 'bg-slate-200 text-slate-500'}`}>{i < at || (i === at && approved) ? <Icon name="check" className="text-[16px]" /> : i + 1}</span>
              <span className="block mt-1 text-[10.5px] font-semibold text-slate-500">{l}</span>
            </li>
          ))}
        </ol>
        {(doctor.status === 'rejected' || doctor.status === 'more_info') && (
          <div className="mt-4"><Notice tone="rose" icon="reviews" title={doctor.status === 'rejected' ? 'Not approved' : 'More information needed'}>{doctor.reviewNote}</Notice></div>
        )}
        {doctor.status === 'under_review' && <div className="mt-4"><Notice tone="amber" icon="hourglass_top" title="We are checking your details">Consultations, slots and prescribing are paused until the review is complete.</Notice></div>}
        {approved && <div className="mt-4"><Notice tone="green" icon="verified" title="You are verified">All doctor features are unlocked.</Notice></div>}
        <div className="mt-4 flex gap-2 flex-wrap">
          {['draft', 'rejected', 'more_info'].includes(doctor.status) && <Btn as={Link} to={DOCTOR_PATHS.onboarding} icon="edit">Edit and resubmit</Btn>}
          {approved && <Btn as={Link} to={DOCTOR_PATHS.home} icon="space_dashboard">Go to dashboard</Btn>}
        </div>
      </Card>

      <div className="mt-4 rounded-lg border-2 border-dashed border-brand-300 bg-brand-50/60 p-4">
        <div className="flex items-center gap-2"><Badge tone="violet" icon="science">Demo only</Badge><p className="text-[12.5px] font-bold text-brand-900">Pretend to be the reviewer</p></div>
        <p className="text-[12px] text-brand-800/80 mt-1">The real review happens in the admin module. Use these to preview each state of this app.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn size="sm" variant="success" onClick={() => demoSetStatus('approved')}>Approve</Btn>
          <Btn size="sm" variant="ghost" onClick={() => demoSetStatus('under_review')}>Under review</Btn>
          <Btn size="sm" variant="ghost" onClick={() => demoSetStatus('more_info', 'Please upload a clearer copy of your registration certificate.')}>Ask for more info</Btn>
          <Btn size="sm" variant="dangerSoft" onClick={() => demoSetStatus('rejected', 'The registration number could not be matched with the council register.')}>Reject</Btn>
        </div>
        {mine.length > 0 && (
          <ul className="mt-3 text-[11.5px] text-brand-900/80 grid gap-0.5">{mine.map((a, i) => <li key={i}>{fmtDateTime(a.at)} · {a.what}{a.note ? ` – ${a.note}` : ''}</li>)}</ul>
        )}
      </div>
    </div>
  );
};
