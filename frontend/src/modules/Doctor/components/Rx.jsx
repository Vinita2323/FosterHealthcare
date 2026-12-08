import React, { useState } from 'react';
import { useDoctor } from '../context/DoctorContext';
import { fmtDateTime } from '../utils/time';
import { Btn, Card, Field, Icon, Input, Select, Textarea } from './ui';

const BLANK = { name: '', dosage: '', route: 'Oral', frequency: '', duration: '', notes: '' };
const ROUTES = ['Oral', 'Topical', 'Inhalation', 'Injection', 'Eye drops', 'Ear drops', 'Other'];

export const RxForm = ({ initial, onSubmit, submitText, needReason }) => {
  const [f, setF] = useState(initial || { diagnosis: '', medicines: [{ ...BLANK }], advice: '', tests: '' });
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const setMed = (i, k, v) => setF({ ...f, medicines: f.medicines.map((m, j) => (j === i ? { ...m, [k]: v } : m)) });

  const go = () => {
    if (f.diagnosis.trim().length < 3) return setErr('Add a diagnosis or clinical note.');
    if (!f.medicines.length) return setErr('Add at least one medicine.');
    const bad = f.medicines.findIndex((m) => !m.name.trim() || !m.dosage.trim() || !m.frequency.trim() || !m.duration.trim());
    if (bad >= 0) return setErr(`Medicine ${bad + 1}: name, dosage, frequency and duration are required.`);
    setErr('');
    onSubmit(f, reason);
  };

  return (
    <div className="grid gap-4">
      <Card title="Diagnosis / clinical notes"><Textarea value={f.diagnosis} onChange={(e) => setF({ ...f, diagnosis: e.target.value })} placeholder="Findings and working diagnosis" maxLength={500} aria-label="Diagnosis" /></Card>
      <Card title="Medicines" action={<Btn size="sm" variant="soft" icon="add" onClick={() => setF({ ...f, medicines: [...f.medicines, { ...BLANK }] })}>Add</Btn>}>
        <div className="grid gap-3">
          {f.medicines.map((m, i) => (
            <div key={i} className="rounded-lg bg-slate-50 ring-1 ring-slate-200/70 p-3 grid gap-2.5 sm:grid-cols-2">
              <div className="sm:col-span-2 flex items-center justify-between"><p className="text-[12px] font-medium text-brand-600">Medicine {i + 1}</p>
                {f.medicines.length > 1 && <button type="button" aria-label={`Remove medicine ${i + 1}`} onClick={() => setF({ ...f, medicines: f.medicines.filter((_, j) => j !== i) })} className="text-slate-400 hover:text-rose-600"><Icon name="delete" className="text-[18px]" /></button>}</div>
              <div className="sm:col-span-2"><Field label="Name & strength"><Input value={m.name} onChange={(e) => setMed(i, 'name', e.target.value)} placeholder="e.g. Paracetamol 500 mg" /></Field></div>
              <Field label="Dosage"><Input value={m.dosage} onChange={(e) => setMed(i, 'dosage', e.target.value)} placeholder="1 tablet" /></Field>
              <Field label="Route"><Select value={m.route} onChange={(e) => setMed(i, 'route', e.target.value)}>{ROUTES.map((r) => <option key={r}>{r}</option>)}</Select></Field>
              <Field label="Frequency"><Input value={m.frequency} onChange={(e) => setMed(i, 'frequency', e.target.value)} placeholder="Twice daily after food" /></Field>
              <Field label="Duration"><Input value={m.duration} onChange={(e) => setMed(i, 'duration', e.target.value)} placeholder="5 days" /></Field>
              <div className="sm:col-span-2"><Field label="Instructions (optional)"><Input value={m.notes} onChange={(e) => setMed(i, 'notes', e.target.value)} /></Field></div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Advice & tests">
        <div className="grid gap-3"><Field label="Advice"><Textarea value={f.advice} onChange={(e) => setF({ ...f, advice: e.target.value })} maxLength={500} /></Field><Field label="Tests suggested"><Input value={f.tests} onChange={(e) => setF({ ...f, tests: e.target.value })} placeholder="e.g. CBC, HbA1c" /></Field></div>
      </Card>
      {needReason && <Card title="Why are you amending?"><Field hint="The previous version stays in the history."><Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Reason for this amendment" aria-label="Reason" /></Field></Card>}
      {err && <p role="alert" className="text-[12.5px] font-semibold text-rose-600">{err}</p>}
      <Btn onClick={go} icon="check" className="w-full h-11">{submitText}</Btn>
    </div>
  );
};

/** Printable-looking prescription with the doctor's identity. */
export const RxSheet = ({ rx, version }) => {
  const { doctor } = useDoctor();
  const p = doctor.profile;
  return (
    <article className="rounded-lg bg-white ring-1 ring-slate-900/[0.07] overflow-hidden">
      <header className="bg-brand-600 text-white p-4">
        <p className="text-[15px] font-bold">{doctor.name}</p>
        <p className="text-[12px] text-brand-100">{p.qualifications} · {p.specialty}</p>
        <p className="text-[11.5px] text-brand-100/80 mt-0.5">Reg. no. {p.regNo} ({p.council}){p.hospital ? ` · ${p.hospital}` : ''}</p>
      </header>
      <div className="p-4 grid gap-4 text-[13px]">
        <div className="flex flex-wrap justify-between gap-2"><p><span className="text-slate-400">Patient: </span><b>{rx.patientName}</b></p><p className="text-slate-500">Version {version.v} · {fmtDateTime(version.at)}</p></div>
        <div><p className="text-[12px] font-medium text-slate-500">Diagnosis</p><p className="break-words">{version.diagnosis}</p></div>
        <div><p className="text-[12px] font-medium text-slate-500 mb-1">Medicines</p>
          <ol className="grid gap-2">{version.medicines.map((m, i) => (
            <li key={i} className="rounded-lg bg-slate-50 p-2.5"><p className="font-bold text-slate-800">{i + 1}. {m.name}</p><p className="text-slate-600">{m.dosage} · {m.route} · {m.frequency} · {m.duration}</p>{m.notes && <p className="text-[12px] text-slate-500">{m.notes}</p>}</li>
          ))}</ol></div>
        {version.advice && <div><p className="text-[12px] font-medium text-slate-500">Advice</p><p className="break-words">{version.advice}</p></div>}
        {version.tests && <div><p className="text-[12px] font-medium text-slate-500">Tests</p><p>{version.tests}</p></div>}
      </div>
    </article>
  );
};
