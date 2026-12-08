import React, { useMemo, useState } from 'react';
import { useDoctor } from '../context/DoctorContext';
import { DAYS, buildSlots, fmtDate, fmtTime, iso } from '../utils/time';
import { Badge, Btn, Card, Chip, Field, Icon, Input, Notice, PageHead, Select } from '../components/ui';
import { LockNotice } from '../components/appointments';

export const AvailabilityPage = () => {
  const { availability, approved, saveAvailability, say } = useDoctor();
  const [av, setAv] = useState(() => JSON.parse(JSON.stringify(availability)));
  const [err, setErr] = useState('');
  const [prev, setPrev] = useState('mon');
  const dirty = JSON.stringify(av) !== JSON.stringify(availability);
  const slots = useMemo(() => buildSlots(av.days[prev], Number(av.duration), Number(av.buffer), av.breaks), [av, prev]);
  const total = DAYS.reduce((n, [k]) => n + buildSlots(av.days[k], Number(av.duration), Number(av.buffer), av.breaks).length, 0);
  const setDay = (k, p) => setAv({ ...av, days: { ...av.days, [k]: { ...av.days[k], ...p } } });
  const num = (k) => (e) => setAv({ ...av, [k]: e.target.value === '' ? '' : Number(e.target.value) });
  const nid = () => Math.random().toString(36).slice(2, 8);

  const save = () => {
    const r = saveAvailability({ ...av, duration: Number(av.duration), buffer: Number(av.buffer) });
    if (!r.ok) { setErr(r.error); return; }
    setErr(''); say('Availability saved');
  };

  return (
    <div className="max-w-3xl">
      <PageHead title="Availability" sub="Patients can only book the slots generated from this schedule." />
      {!approved && <div className="mb-4"><LockNotice what="Opening slots" /></div>}
      {err && <div className="mb-4"><Notice tone="rose" icon="error" title="Can't save this schedule">{err}</Notice></div>}

      <fieldset disabled={!approved} className="grid gap-4 disabled:opacity-60">
        <Card title="Weekly hours">
          <ul className="grid gap-2">
            {DAYS.map(([k, label]) => { const d = av.days[k]; return (
              <li key={k} className={`rounded-lg p-2.5 ring-1 flex items-center gap-2 flex-wrap ${d.on ? 'bg-white ring-brand-200' : 'bg-slate-50 ring-slate-200'}`}>
                <label className="flex items-center gap-2 w-20 text-[13px] font-bold text-slate-800">
                  <input type="checkbox" checked={d.on} onChange={(e) => setDay(k, { on: e.target.checked })} className="w-4 h-4 accent-brand-600" aria-label={`${label} working`} />{label}
                </label>
                {d.on ? <div className="flex items-center gap-1.5 text-[12px] text-slate-500"><Input type="time" aria-label={`${label} start`} value={d.start} onChange={(e) => setDay(k, { start: e.target.value })} className="!w-28 !h-9" />to<Input type="time" aria-label={`${label} end`} value={d.end} onChange={(e) => setDay(k, { end: e.target.value })} className="!w-28 !h-9" /></div> : <span className="text-[12px] text-slate-400">Off</span>}
              </li>); })}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Appointment length (min)"><Select value={av.duration} onChange={num('duration')}>{[10, 15, 20, 30, 45, 60].map((n) => <option key={n} value={n}>{n} minutes</option>)}</Select></Field>
            <Field label="Buffer between (min)"><Select value={av.buffer} onChange={num('buffer')}>{[0, 5, 10, 15].map((n) => <option key={n} value={n}>{n ? `${n} minutes` : 'None'}</option>)}</Select></Field>
          </div>
        </Card>

        <Card title="Breaks" action={<Btn size="sm" variant="soft" icon="add" onClick={() => setAv({ ...av, breaks: [...av.breaks, { id: nid(), start: '13:00', end: '14:00' }] })}>Add</Btn>}>
          {av.breaks.length === 0 ? <p className="text-[12.5px] text-slate-500">No breaks. Add lunch or any daily pause.</p> : (
            <ul className="grid gap-2">{av.breaks.map((b) => (
              <li key={b.id} className="flex items-center gap-2 flex-wrap">
                <Input type="time" aria-label="Break start" value={b.start} onChange={(e) => setAv({ ...av, breaks: av.breaks.map((x) => (x.id === b.id ? { ...x, start: e.target.value } : x)) })} className="!w-28 !h-9" />
                <span className="text-slate-400 text-[12px]">to</span>
                <Input type="time" aria-label="Break end" value={b.end} onChange={(e) => setAv({ ...av, breaks: av.breaks.map((x) => (x.id === b.id ? { ...x, end: e.target.value } : x)) })} className="!w-28 !h-9" />
                <button type="button" aria-label="Remove break" onClick={() => setAv({ ...av, breaks: av.breaks.filter((x) => x.id !== b.id) })} className="text-slate-400 hover:text-rose-600"><Icon name="delete" className="text-[20px]" /></button>
              </li>))}</ul>
          )}
        </Card>

        <Card title="Leave & unavailable days" action={<Btn size="sm" variant="soft" icon="add" onClick={() => setAv({ ...av, leaves: [...av.leaves, { id: nid(), date: '', reason: '' }] })}>Add</Btn>}>
          {av.leaves.length === 0 ? <p className="text-[12.5px] text-slate-500">No leave planned.</p> : (
            <ul className="grid gap-2">{av.leaves.map((l) => (
              <li key={l.id} className="flex items-center gap-2 flex-wrap">
                <Input type="date" aria-label="Leave date" min={iso(new Date())} value={l.date} onChange={(e) => setAv({ ...av, leaves: av.leaves.map((x) => (x.id === l.id ? { ...x, date: e.target.value } : x)) })} className="!w-40 !h-9" />
                <Input aria-label="Reason" placeholder="Reason (optional)" value={l.reason} onChange={(e) => setAv({ ...av, leaves: av.leaves.map((x) => (x.id === l.id ? { ...x, reason: e.target.value } : x)) })} className="!h-9 flex-1 min-w-[140px]" />
                <button type="button" aria-label="Remove leave" onClick={() => setAv({ ...av, leaves: av.leaves.filter((x) => x.id !== l.id) })} className="text-slate-400 hover:text-rose-600"><Icon name="delete" className="text-[20px]" /></button>
              </li>))}</ul>
          )}
        </Card>

        <Card title="Slot preview" action={<Badge tone="indigo">{total} slots / week</Badge>}>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">{DAYS.map(([k, l]) => <Chip key={k} on={prev === k} onClick={() => setPrev(k)}>{l}</Chip>)}</div>
          {slots.length === 0 ? <p className="text-[12.5px] text-slate-500 mt-3">{av.days[prev].on ? 'No room for a slot in this range.' : 'Not working this day.'}</p> : (
            <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-1.5">{slots.map((s) => <span key={s} className="rounded-lg bg-brand-50 text-brand-700 text-[12px] font-semibold text-center py-1.5">{fmtTime(s)}</span>)}</div>
          )}
          {av.leaves.some((l) => l.date) && <p className="text-[11.5px] text-slate-400 mt-3">Closed on: {av.leaves.filter((l) => l.date).map((l) => fmtDate(l.date, { day: 'numeric', month: 'short' })).join(', ')}</p>}
        </Card>
      </fieldset>

      <div className="sticky bottom-[68px] lg:bottom-0 z-20 -mx-4 lg:-mx-8 mt-4 px-4 lg:px-8 py-3 bg-white border-t border-[#cfd8e3]">
        <div className="max-w-3xl flex items-center gap-2">
          <p className="hidden sm:block text-[12.5px] text-slate-500 mr-auto">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</p>
          <Btn variant="ghost" className="flex-1 sm:flex-none sm:w-28" disabled={!dirty} onClick={() => { setAv(JSON.parse(JSON.stringify(availability))); setErr(''); }}>Discard</Btn>
          <Btn className="flex-[2] sm:flex-none sm:w-44" icon="save" disabled={!dirty || !approved} onClick={save}>Save availability</Btn>
        </div>
      </div>
    </div>
  );
};
