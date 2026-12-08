import React, { useState } from 'react';
import { useDoctor } from '../context/DoctorContext';
import { fmtDateTime } from '../utils/time';
import { Badge, Btn, Card, Chip, Field, Icon, Input, Notice, PageHead, Textarea } from '../components/ui';

const KINDS = [['technical', 'Technical issue', 'bug_report'], ['safety', 'Patient safety', 'health_and_safety']];

export const SupportPage = () => {
  const { reports, addReport, say } = useDoctor();
  const [kind, setKind] = useState('technical');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [err, setErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (subject.trim().length < 4 || details.trim().length < 10) return setErr('Add a short subject and at least a sentence of detail.');
    addReport({ kind, subject: subject.trim(), details: details.trim() });
    setSubject(''); setDetails(''); setErr(''); say('Report received. Thank you.');
  };

  return (
    <div className="max-w-2xl">
      <PageHead title="Help & safety" sub="Tell us about a problem. Patient-safety reports are prioritised." />
      <Notice tone="rose" icon="emergency" title="In a medical emergency">Do not use this form. Ask the patient to call the local emergency number (112) or go to the nearest hospital.</Notice>
      <form onSubmit={submit} className="mt-4"><Card title="Report a problem">
        <div className="grid gap-3.5">
          <div className="flex gap-1.5 flex-wrap">{KINDS.map(([k, l, i]) => <Chip key={k} on={kind === k} onClick={() => setKind(k)}><span className="inline-flex items-center gap-1"><Icon name={i} className="text-[15px]" />{l}</span></Chip>)}</div>
          <Field label="Subject"><Input value={subject} maxLength={80} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary" /></Field>
          <Field label="What happened?" hint="Please do not include patient names or phone numbers."><Textarea rows={4} value={details} maxLength={800} onChange={(e) => setDetails(e.target.value)} /></Field>
          {err && <p role="alert" className="text-[12.5px] font-semibold text-rose-600">{err}</p>}
          <Btn type="submit" icon="send">Send report</Btn>
        </div></Card></form>
      <h2 className="mt-6 mb-2 text-[14px] font-semibold text-slate-800">Your reports</h2>
      {reports.length === 0 ? <p className="text-[12.5px] text-slate-500">Nothing reported yet.</p> : (
        <ul className="grid gap-2">{reports.map((r) => (
          <li key={r.id} className="rounded-lg bg-white ring-1 ring-slate-900/[0.06] p-3"><div className="flex items-center justify-between gap-2"><p className="text-[13.5px] font-bold text-slate-900 truncate">{r.subject}</p><Badge tone={r.kind === 'safety' ? 'rose' : 'indigo'}>{r.kind === 'safety' ? 'Safety' : 'Technical'}</Badge></div><p className="text-[12.5px] text-slate-600 mt-1 break-words">{r.details}</p><p className="text-[11px] text-slate-400 mt-1">{fmtDateTime(r.at)} · Received</p></li>))}</ul>
      )}
    </div>
  );
};
