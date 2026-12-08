import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS, consultPath, rxPath, writeRxPath } from '../paths';
import { consultEligibility } from '../utils/consult';
import { fmtDate, fmtTime, iso, addDays } from '../utils/time';
import { Avatar, Badge, Btn, Card, Empty, Field, Icon, Input, MODES, Modal, Notice, PageHead, Textarea } from '../components/ui';
import { APPT_STATUS, LockNotice } from '../components/appointments';

export const AppointmentDetailPage = () => {
  const { id } = useParams();
  const nav = useNavigate();
  const { appointments, doctor, approved, availability, decide, setFollowUp, say } = useDoctor();
  const a = appointments.find((x) => x.id === id);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const [fu, setFu] = useState({ date: '', instructions: '' });

  const back = <Link to={DOCTOR_PATHS.appointments} className="text-[12px] font-semibold text-brand-600 flex items-center gap-1 mb-1"><Icon name="arrow_back" className="text-[16px]" />Appointments</Link>;
  if (!a) return <div>{back}<Empty icon="search_off" title="Appointment not found" hint="You can only open appointments assigned to you." /></div>;

  const [label, tone] = APPT_STATUS[a.status];
  const elig = consultEligibility(a, doctor, availability?.duration);
  const accept = () => { const r = decide(a.id, 'accept'); say(r.ok ? 'Booking accepted' : r.error, r.ok ? 'ok' : 'err'); };
  const doDecline = () => { const r = decide(a.id, 'decline', reason); if (!r.ok) return say(r.error, 'err'); setDeclining(false); say('Booking declined'); };
  const saveFu = () => {
    if (!fu.date || fu.date <= a.date) return say('Choose a follow-up date after this consultation.', 'err');
    setFollowUp(a.id, { date: fu.date, instructions: fu.instructions.trim() });
    say('Follow-up shared with the patient');
  };

  return (
    <div className="max-w-3xl">
      <PageHead back={back} title={a.patient.name} sub={`${fmtDate(a.date, { weekday: 'long', day: 'numeric', month: 'long' })} · ${fmtTime(a.time)}`} action={<Badge tone={tone}>{label}</Badge>} />
      {!approved && <div className="mb-4"><LockNotice what="Consultations and prescribing" /></div>}

      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-4">
        <div className="grid gap-4 content-start">
          <Card>
            <div className="flex items-center gap-3">
              <Avatar name={a.patient.name} size={52} />
              <div className="min-w-0"><p className="text-[15px] font-bold text-slate-900 truncate">{a.patient.name}</p><p className="text-[12.5px] text-slate-500">{a.patient.age} yrs · {a.patient.gender}</p></div>
              <div className="ml-auto flex flex-col items-end gap-1"><Badge tone="indigo" icon={MODES[a.mode][1]}>{MODES[a.mode][0]}</Badge>{a.sponsored && <Badge tone="violet" icon="volunteer_activism">Sponsored · free</Badge>}</div>
            </div>
            <div className="mt-4 rounded-lg bg-slate-50 p-3"><p className="text-[12px] font-medium text-slate-500">Reason for visit</p><p className="text-[13.5px] text-slate-800 mt-0.5 break-words">{a.reason || 'Not provided'}</p></div>
            {a.status === 'cancelled' && a.declineReason && <div className="mt-3"><Notice tone="rose" icon="event_busy" title="Declined">{a.declineReason}</Notice></div>}
          </Card>

          <Card title="Records shared by the patient">
            {a.sharedRecords.length === 0 ? (
              <div className="flex items-center gap-2 text-[12.5px] text-slate-500"><Icon name="lock" className="text-[18px]" />Not shared. You only see records the patient has chosen to share for this visit.</div>
            ) : (
              <ul className="grid gap-2">{a.sharedRecords.map((r) => <li key={r.id} className="flex items-center gap-3 rounded-lg bg-slate-50 ring-1 ring-slate-200/70 p-2.5"><span className="w-9 h-9 rounded-lg bg-white ring-1 ring-slate-200 flex items-center justify-center text-brand-500"><Icon name="description" className="text-[20px]" /></span><span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-slate-800 truncate">{r.title}</span><span className="block text-[11px] text-slate-400">{r.type} · shared with consent</span></span></li>)}</ul>
            )}
          </Card>

          {a.status === 'completed' && (
            <Card title="Follow-up & care instructions">
              {a.followUp ? (
                <Notice tone="green" icon="event_repeat" title={`Follow-up on ${fmtDate(a.followUp.date, { weekday: 'long', day: 'numeric', month: 'long' })}`}>{a.followUp.instructions || 'No extra instructions.'}</Notice>
              ) : (
                <div className="grid gap-3">
                  <Field label="Follow-up date"><Input type="date" min={iso(addDays(new Date(`${a.date}T00:00:00`), 1))} value={fu.date} onChange={(e) => setFu({ ...fu, date: e.target.value })} /></Field>
                  <Field label="Care instructions" hint="Shared with the patient in their app."><Textarea value={fu.instructions} maxLength={400} onChange={(e) => setFu({ ...fu, instructions: e.target.value })} placeholder="Diet, rest, warning signs, when to call…" /></Field>
                  <Btn onClick={saveFu} icon="send" disabled={!fu.date}>Share follow-up</Btn>
                </div>
              )}
            </Card>
          )}
        </div>

        <div className="grid gap-4 content-start">
          <Card title="Actions">
            <div className="grid gap-2">
              {a.status === 'requested' && (
                <div className="grid grid-cols-2 gap-2">
                  <Btn variant="success" icon="check" onClick={accept} disabled={!approved}>Accept</Btn>
                  <Btn variant="dangerSoft" icon="close" onClick={() => { setReason(''); setDeclining(true); }} disabled={!approved}>Decline</Btn>
                </div>
              )}
              {['confirmed', 'requested'].includes(a.status) && (
                <>
                  <Btn icon={MODES[a.mode][1]} onClick={() => nav(consultPath(a.id))} disabled={!elig.ok}>Start {MODES[a.mode][0].toLowerCase()} consultation</Btn>
                  {!elig.ok && <p className="text-[12px] text-slate-500 flex gap-1.5"><Icon name="info" className="text-[16px] shrink-0" />{elig.reason}</p>}
                </>
              )}
              {a.status === 'completed' && (a.rxId
                ? <Btn as={Link} to={rxPath(a.rxId)} icon="prescriptions" variant="soft">View prescription</Btn>
                : <Btn as={Link} to={writeRxPath(a.id)} icon="edit_note" disabled={!approved}>Write prescription</Btn>)}
              {['cancelled', 'missed'].includes(a.status) && <p className="text-[12.5px] text-slate-500">No actions are available for this appointment.</p>}
            </div>
          </Card>
          <Card title="Privacy">
            <p className="text-[12.5px] text-slate-600 leading-relaxed flex gap-2"><Icon name="shield_lock" className="text-[18px] text-brand-500 shrink-0" />You can see this patient because the appointment is assigned to you. Consultations are never recorded.</p>
          </Card>
        </div>
      </div>

      <Modal open={declining} onClose={() => setDeclining(false)} onConfirm={doDecline} title="Decline this booking?" confirmText="Decline booking" danger disabled={reason.trim().length < 3}>
        <p>The patient will be told why. Please be brief and kind.</p>
        <div className="mt-3"><Field label="Reason"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="e.g. I am on leave that day" /></Field></div>
      </Modal>
    </div>
  );
};
