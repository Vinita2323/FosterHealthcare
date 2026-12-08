import React from 'react';
import { Link } from 'react-router';
import { DOCTOR_PATHS, appointmentPath } from '../paths';
import { fmtDate, fmtTime } from '../utils/time';
import { Avatar, Badge, Btn, Icon, MODES, Notice } from './ui';
import { DEMO_MODE, useDoctor } from '../context/DoctorContext';

export const APPT_STATUS = {
  requested: ['Awaiting you', 'amber'], confirmed: ['Confirmed', 'indigo'], completed: ['Completed', 'green'], cancelled: ['Cancelled', 'rose'], missed: ['Missed', 'slate']
};

export const LockNotice = ({ what = 'This feature' }) => {
  const { demoSetStatus, say } = useDoctor();
  return (
    <Notice tone="amber" icon="lock" title={`${what} is locked`}
      action={(
        <div className="flex flex-wrap items-center gap-2">
          <Link to={DOCTOR_PATHS.status} className="text-[12px] font-bold underline">View verification status</Link>
          {DEMO_MODE && <Btn size="sm" variant="success" icon="verified" onClick={() => { demoSetStatus('approved'); say('Demo: doctor approved. Everything is unlocked.'); }}>Approve (demo)</Btn>}
        </div>
      )}>
      Your profile has to be approved before you can use it. We never allow unverified doctors to consult or prescribe.
    </Notice>
  );
};

export const ApptRow = ({ a, showDate = true }) => {
  const [label, tone] = APPT_STATUS[a.status];
  const [clock, ampm] = fmtTime(a.time).split(' ');
  return (
    <Link to={appointmentPath(a.id)} className="flex items-center gap-3 rounded-lg bg-white border border-[#cfd8e3] p-3 hover:border-brand-400 transition min-w-0">
      <div className="w-14 shrink-0 text-center rounded-lg bg-brand-50 py-1.5">
        <p className="text-[15px] font-bold text-brand-700 leading-none">{clock}</p>
        <p className="text-[10px] font-bold text-brand-500 mt-0.5">{ampm}</p>
        {showDate && <p className="text-[10px] font-semibold text-slate-500 mt-0.5">{fmtDate(a.date, { day: 'numeric', month: 'short' })}</p>}
      </div>
      <div className="hidden sm:block"><Avatar name={a.patient.name} size={38} /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[13.5px] font-bold text-slate-900 truncate">{a.patient.name}</p>
          <Badge tone={tone}>{label}</Badge>
        </div>
        <p className="mt-0.5 text-[12px] text-slate-500 flex items-center gap-1 min-w-0">
          <Icon name={MODES[a.mode][1]} className="text-[14px] shrink-0" /><span className="shrink-0">{MODES[a.mode][0]}</span>
          <span className="shrink-0">·</span><span className="truncate">{a.reason || 'No reason added'}</span>
        </p>
        {a.sponsored && <div className="mt-1"><Badge tone="violet" icon="volunteer_activism">Sponsored</Badge></div>}
      </div>
    </Link>
  );
};
