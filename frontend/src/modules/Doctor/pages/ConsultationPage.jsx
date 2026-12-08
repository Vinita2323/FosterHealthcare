import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { appointmentPath, writeRxPath } from '../paths';
import { consultEligibility } from '../utils/consult';
import { Avatar, Badge, Btn, Icon, MODES, Modal } from '../components/ui';

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** Mock consultation room. States: waiting → connected → completed, or failed (with a fallback). Nothing is recorded. */
export const ConsultationPage = () => {
  const { id } = useParams();
  const nav = useNavigate();
  const { appointments, doctor, availability, completeAppointment, say } = useDoctor();
  const a = appointments.find((x) => x.id === id);
  const [state, setState] = useState('waiting');
  const [secs, setSecs] = useState(0);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [ending, setEnding] = useState(false);
  const timer = useRef();

  useEffect(() => {
    if (state !== 'waiting') return undefined;
    const t = setTimeout(() => setState('connected'), 3500);
    return () => clearTimeout(t);
  }, [state]);
  useEffect(() => {
    if (state !== 'connected') return undefined;
    timer.current = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(timer.current);
  }, [state]);

  if (!a) return <Navigate to="/doctor/appointments" replace />;
  const elig = consultEligibility(a, doctor, availability?.duration);
  if (!elig.ok && state !== 'completed') return <Navigate to={appointmentPath(a.id)} replace />;

  const end = () => { completeAppointment(a.id); setEnding(false); setState('completed'); say('Consultation completed'); };
  const [modeLabel, modeIcon] = MODES[a.mode];

  if (state === 'completed') {
    return (
      <div className="min-h-screen flex items-center justify-center p-5 bg-brand-950">
        <div className="w-full max-w-sm rounded-lg bg-white p-6 text-center">
          <span className="mx-auto w-16 h-16 rounded-full bg-leaf-100 text-leaf-600 flex items-center justify-center"><Icon name="check_circle" className="text-[40px]" fill /></span>
          <h1 className="mt-3 text-[20px] font-bold text-slate-900">Consultation complete</h1>
          <p className="text-[13px] text-slate-500 mt-1">{a.patient.name} · {mmss(secs)}. Nothing from this call was recorded.</p>
          <div className="mt-5 grid gap-2">
            <Btn as={Link} to={writeRxPath(a.id)} icon="edit_note" className="w-full h-11">Write prescription</Btn>
            <Btn as={Link} to={appointmentPath(a.id)} variant="ghost" className="w-full h-11">Back to appointment</Btn>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1fr_340px] bg-slate-950 text-white">
      <section className="relative flex flex-col min-h-[62vh] lg:min-h-screen bg-brand-950">
        <header className="flex items-center justify-between gap-2 p-3 lg:p-4">
          <Link to={appointmentPath(a.id)} aria-label="Back to appointment" className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center"><Icon name="arrow_back" className="text-[20px]" /></Link>
          <div className="text-center min-w-0"><p className="text-[13px] font-bold truncate">{a.patient.name}</p><p className="text-[11px] text-brand-200/80 flex items-center justify-center gap-1"><Icon name={modeIcon} className="text-[13px]" />{modeLabel} consultation</p></div>
          <Badge tone={state === 'connected' ? 'green' : state === 'failed' ? 'rose' : 'amber'}>{state === 'connected' ? mmss(secs) : state === 'failed' ? 'Disconnected' : 'Waiting'}</Badge>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          {state === 'waiting' && (
            <div className="text-center" role="status">
              <div className="relative mx-auto w-28 h-28"><span className="absolute inset-0 rounded-full bg-brand-400/20 animate-ping" /><span className="relative block"><Avatar name={a.patient.name} size={112} /></span></div>
              <p className="mt-5 text-[16px] font-bold">Waiting for {a.patient.name.split(' ')[0]} to join…</p>
              <p className="text-[12.5px] text-brand-200/70 mt-1">We will connect you automatically.</p>
            </div>
          )}
          {state === 'connected' && (
            <div className="text-center" role="status">
              <div className="mx-auto"><Avatar name={a.patient.name} size={a.mode === 'video' ? 132 : 104} /></div>
              <p className="mt-4 text-[16px] font-bold">{a.patient.name}</p>
              <p className="text-[12.5px] text-leaf-300 flex items-center justify-center gap-1.5 mt-1"><span className="w-2 h-2 rounded-full bg-leaf-400 animate-pulse" />Connected · not being recorded</p>
              {a.mode === 'video' && <div className="mt-5 mx-auto w-28 h-20 rounded-lg bg-slate-800 ring-1 ring-white/15 flex items-center justify-center text-[11px] text-slate-400">{cam ? 'You' : 'Camera off'}</div>}
            </div>
          )}
          {state === 'failed' && (
            <div className="max-w-xs text-center" role="alert">
              <span className="mx-auto w-14 h-14 rounded-lg bg-rose-500/20 text-rose-300 flex items-center justify-center"><Icon name="wifi_off" className="text-[30px]" /></span>
              <p className="mt-3 text-[16px] font-bold">Connection lost</p>
              <ul className="mt-2 text-[12.5px] text-brand-100/80 text-left list-disc pl-5 grid gap-1"><li>Try again – the patient will rejoin.</li><li>Switch to a voice call or chat if video is weak.</li><li>If it keeps failing, ask the patient to rebook from the app.</li></ul>
              <div className="mt-4 flex gap-2 justify-center"><Btn onClick={() => setState('waiting')} icon="refresh">Reconnect</Btn><Btn variant="ghost" onClick={() => setEnding(true)}>End</Btn></div>
            </div>
          )}
        </div>

        {state !== 'failed' && (
          <div className="flex items-center justify-center gap-3 p-4 pb-6">
            {a.mode !== 'chat' && <button type="button" aria-pressed={!mic} aria-label={mic ? 'Mute' : 'Unmute'} onClick={() => setMic(!mic)} className={`w-12 h-12 rounded-full flex items-center justify-center ${mic ? 'bg-white/15' : 'bg-white text-slate-900'}`}><Icon name={mic ? 'mic' : 'mic_off'} className="text-[22px]" /></button>}
            {a.mode === 'video' && <button type="button" aria-pressed={!cam} aria-label={cam ? 'Turn camera off' : 'Turn camera on'} onClick={() => setCam(!cam)} className={`w-12 h-12 rounded-full flex items-center justify-center ${cam ? 'bg-white/15' : 'bg-white text-slate-900'}`}><Icon name={cam ? 'videocam' : 'videocam_off'} className="text-[22px]" /></button>}
            <button type="button" aria-label="End consultation" onClick={() => setEnding(true)} className="h-12 px-6 rounded-full bg-rose-600 hover:bg-rose-700 font-bold text-[13px] flex items-center gap-1.5"><Icon name="call_end" className="text-[20px]" />End</button>
            <button type="button" onClick={() => setState('failed')} className="h-12 px-3 rounded-full bg-white/10 text-[11px] font-semibold text-brand-200" title="Demo: simulate poor connection">Test drop</button>
          </div>
        )}
      </section>

      <aside className="bg-white text-slate-900 p-4 lg:overflow-y-auto">
        <h2 className="text-[12px] font-medium text-slate-500">Patient context</h2>
        <p className="mt-2 text-[14px] font-bold">{a.patient.name}</p>
        <p className="text-[12.5px] text-slate-500">{a.patient.age} yrs · {a.patient.gender}</p>
        <div className="mt-3 rounded-lg bg-brand-50 p-3"><p className="text-[12px] font-medium text-brand-600">Reason for visit</p><p className="text-[13px] mt-0.5 break-words">{a.reason}</p></div>
        <h3 className="mt-4 text-[12px] font-medium text-slate-500">Shared records</h3>
        {a.sharedRecords.length === 0 ? <p className="text-[12.5px] text-slate-500 mt-1">Not shared.</p> : (
          <ul className="mt-1 grid gap-1.5">{a.sharedRecords.map((r) => <li key={r.id} className="flex items-center gap-2 rounded-lg bg-slate-50 p-2 text-[12.5px]"><Icon name="description" className="text-[18px] text-brand-500" /><span className="truncate">{r.title}</span></li>)}</ul>
        )}
        <p className="mt-4 text-[11.5px] text-slate-400 flex gap-1.5"><Icon name="shield_lock" className="text-[16px] shrink-0" />Consultations are not recorded.</p>
      </aside>

      <Modal open={ending} onClose={() => setEnding(false)} onConfirm={end} title="End this consultation?" confirmText="End & complete" danger>
        The appointment will be marked completed. You can write the prescription next.
      </Modal>
    </div>
  );
};
