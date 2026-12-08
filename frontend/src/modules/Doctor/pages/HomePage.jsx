import React from 'react';
import { Link } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS, appointmentPath } from '../paths';
import { iso, fmtDate, fmtTime, toMin } from '../utils/time';
import { consultEligibility } from '../utils/consult';
import { Badge, Btn, Card, Empty, Icon, PageHead, STATUS } from '../components/ui';
import { ApptRow, LockNotice } from '../components/appointments';

const Stat = ({ icon, label, value }) => (
  <div className="rounded-lg bg-white border border-[#cfd8e3] px-3 py-2.5 min-w-0">
    <div className="flex items-center justify-between gap-2"><p className="text-[12px] text-slate-500 truncate">{label}</p><Icon name={icon} className="text-[18px] text-brand-600 shrink-0" /></div>
    <p className="text-[22px] font-bold text-slate-900 leading-none mt-1.5">{value}</p>
  </div>
);

export const HomePage = () => {
  const { doctor, approved, appointments, availability } = useDoctor();
  const today = iso(new Date());
  const st = STATUS[doctor.status];
  const todays = appointments.filter((a) => a.date === today && ['confirmed', 'requested', 'completed'].includes(a.status)).sort((a, b) => toMin(a.time) - toMin(b.time));
  const requests = appointments.filter((a) => a.status === 'requested');
  const due = appointments.filter((a) => a.followUp && a.followUp.date <= iso(new Date(Date.now() + 7 * 864e5)) && a.followUp.date >= today);
  const needRx = appointments.filter((a) => a.status === 'completed' && !a.rxId);
  const next = todays.find((a) => a.status === 'confirmed');
  const nextOk = next && consultEligibility(next, doctor, availability?.duration);
  const hour = new Date().getHours();
  const first = (doctor.name || 'Doctor').replace(/^Dr\.?\s*/i, '').split(' ')[0];

  return (
    <div>
      <header className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="text-[12.5px] text-slate-500">{fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <h1 className="text-[20px] lg:text-[22px] font-bold text-slate-900 leading-tight">{hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, Dr. {first}</h1>
        </div>
        <Badge tone={st.tone} icon={st.icon}>{st.label}</Badge>
      </header>

      <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <Stat icon="today" label="Today" value={todays.length} />
        <Stat icon="mark_email_unread" label="Awaiting you" value={requests.length} />
        <Stat icon="event_repeat" label="Follow-ups" value={due.length} />
        <Stat icon="edit_note" label="Rx pending" value={needRx.length} />
      </div>

      {next && (
        <div className="mt-3 rounded-lg bg-white border border-brand-200 border-l-4 border-l-brand-600 p-3 flex items-center gap-3">
          <div className="min-w-0 flex-1"><p className="text-[12px] font-medium text-brand-600">Next consultation</p><p className="text-[14px] font-semibold text-slate-900 truncate">{next.patient.name} · {fmtTime(next.time)}</p><p className="text-[12.5px] text-slate-500 truncate">{next.reason}</p></div>
          <Btn as={Link} to={appointmentPath(next.id)} variant={nextOk?.ok ? 'primary' : 'ghost'} size="sm">{nextOk?.ok ? 'Open' : 'View'}</Btn>
        </div>
      )}

      {!approved && <div className="mt-4"><LockNotice what="Consultations, slots and prescribing" /></div>}

      <div className="mt-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-4">
        <div className="min-w-0">
          <PageHead title="Today's schedule" />
          {todays.length === 0 ? <Card><Empty icon="event_available" title="Nothing scheduled today" hint="New bookings will appear here as soon as patients book you." /></Card>
            : <div className="grid grid-cols-1 gap-2">{todays.map((a) => <ApptRow key={a.id} a={a} showDate={false} />)}</div>}
        </div>
        <div className="grid grid-cols-1 gap-4 content-start min-w-0">
          <Card title="Needs your attention">
            <ul className="grid grid-cols-1 gap-2 text-[13px]">
              {requests.slice(0, 3).map((a) => <li key={a.id} className="min-w-0"><Link to={appointmentPath(a.id)} className="flex items-center gap-2 min-w-0 rounded-lg bg-amber-50 p-2.5 text-amber-900 hover:bg-amber-100"><Icon name="mark_email_unread" className="text-[18px]" /><span className="min-w-0 flex-1 truncate">Accept or decline {a.patient.name}</span><Icon name="chevron_right" className="text-[18px] shrink-0" /></Link></li>)}
              {needRx.slice(0, 3).map((a) => <li key={a.id} className="min-w-0"><Link to={appointmentPath(a.id)} className="flex items-center gap-2 min-w-0 rounded-lg bg-brand-50 p-2.5 text-brand-900 hover:bg-brand-100"><Icon name="edit_note" className="text-[18px]" /><span className="min-w-0 flex-1 truncate">Write prescription for {a.patient.name}</span><Icon name="chevron_right" className="text-[18px] shrink-0" /></Link></li>)}
              {due.slice(0, 3).map((a) => <li key={a.id} className="min-w-0"><Link to={appointmentPath(a.id)} className="flex items-center gap-2 min-w-0 rounded-lg bg-leaf-50 p-2.5 text-leaf-900 hover:bg-leaf-100"><Icon name="event_repeat" className="text-[18px]" /><span className="min-w-0 flex-1 truncate">Follow-up: {a.patient.name} · {fmtDate(a.followUp.date)}</span><Icon name="chevron_right" className="text-[18px] shrink-0" /></Link></li>)}
              {!requests.length && !needRx.length && !due.length && <li className="text-slate-500 text-[12.5px] py-3 text-center">You are all caught up.</li>}
            </ul>
          </Card>
          <Card title="Quick links">
            <div className="grid grid-cols-2 gap-2">
              {[['Set availability', 'calendar_clock', DOCTOR_PATHS.availability], ['Prescriptions', 'prescriptions', DOCTOR_PATHS.prescriptions], ['Earnings', 'account_balance_wallet', DOCTOR_PATHS.earnings], ['Help & safety', 'support_agent', DOCTOR_PATHS.support]].map(([l, i, to]) => (
                <Link key={l} to={to} className="rounded-lg bg-slate-50 hover:bg-brand-50 ring-1 ring-slate-200/70 p-3 flex flex-col gap-1.5 text-[12.5px] font-semibold text-slate-700 transition"><Icon name={i} className="text-[22px] text-brand-500" />{l}</Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
