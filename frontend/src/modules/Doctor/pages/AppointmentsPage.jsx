import React, { useState } from 'react';
import { Link } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS } from '../paths';
import { iso, toMin } from '../utils/time';
import { Btn, Chip, Empty, Input, MODES, PageHead } from '../components/ui';
import { ApptRow } from '../components/appointments';

export const AppointmentsPage = () => {
  const { appointments } = useDoctor();
  const today = iso(new Date());
  const [tab, setTab] = useState('upcoming');
  const [mode, setMode] = useState('');
  const [date, setDate] = useState('');

  const groups = {
    upcoming: appointments.filter((a) => ['confirmed', 'requested'].includes(a.status)),
    completed: appointments.filter((a) => a.status === 'completed'),
    cancelled: appointments.filter((a) => a.status === 'cancelled'),
    missed: appointments.filter((a) => a.status === 'missed')
  };
  const sortFn = tab === 'upcoming' ? (a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`) : (a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`);
  const list = groups[tab].filter((a) => (!mode || a.mode === mode) && (!date || a.date === date)).sort(sortFn);
  const byDay = list.reduce((m, a) => ({ ...m, [a.date]: [...(m[a.date] || []), a] }), {});
  const filtered = mode || date;

  const TABS = [['upcoming', 'Upcoming', 'event_upcoming'], ['completed', 'Completed', 'task_alt'], ['cancelled', 'Cancelled', 'event_busy'], ['missed', 'Missed', 'timer_off']];

  return (
    <div className="max-w-3xl">
      <PageHead title="Appointments" sub="Bookings with you, grouped by day." />

      <div role="tablist" aria-label="Appointment status" className="grid grid-cols-4 gap-2">
        {TABS.map(([id, label, icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`rounded-lg border px-1 py-2.5 flex flex-col items-center gap-0.5 transition ${tab === id ? 'bg-brand-600 border-brand-600 text-white' : 'bg-white border-[#cfd8e3] text-slate-600 hover:border-brand-300'}`}>
            <span className="text-[18px] font-bold leading-none">{groups[id].length}</span>
            <span className={`text-[11px] font-semibold ${tab === id ? 'text-brand-100' : 'text-slate-500'}`}>{label}</span>
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-lg bg-white border border-[#cfd8e3] p-2.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar" role="group" aria-label="Consultation mode">
          <Chip on={!mode} onClick={() => setMode('')}>All</Chip>
          {Object.entries(MODES).map(([k, [l]]) => <Chip key={k} on={mode === k} onClick={() => setMode(mode === k ? '' : k)}>{l}</Chip>)}
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          <Input type="date" aria-label="Filter by date" value={date} onChange={(e) => setDate(e.target.value)} className="!h-8 !text-[12px] flex-1 sm:!w-40" />
          {(date || mode) && <button type="button" onClick={() => { setDate(''); setMode(''); }} className="text-[12px] font-semibold text-brand-600 whitespace-nowrap">Clear</button>}
        </div>
      </div>

      <div className="mt-4 grid gap-5">
        {list.length === 0 ? (
          <div className="rounded-lg bg-white border border-[#cfd8e3]">
            <Empty icon={TABS.find((t) => t[0] === tab)[2]} title={filtered ? 'No appointments match these filters' : `No ${tab} appointments`} hint={tab === 'upcoming' ? 'New bookings from patients will appear here. Make sure your availability is open.' : 'They will appear here as they happen.'}
              action={tab === 'upcoming' && !filtered ? <Btn as={Link} to={DOCTOR_PATHS.availability} variant="soft" size="sm" icon="calendar_clock">Open availability</Btn> : null} />
          </div>
        ) : Object.entries(byDay).map(([d, items]) => (
          <section key={d}>
            <h2 className="mb-2 flex items-center gap-2 text-[12px] font-bold text-slate-700">
              <span className={`w-1.5 h-4 rounded-full ${d === today ? 'bg-leaf-600' : 'bg-brand-600'}`} />
              {d === today ? 'Today' : new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
              <span className="font-medium text-slate-400">· {items.length}</span>
            </h2>
            <div className="grid gap-2">{items.sort((a, b) => toMin(a.time) - toMin(b.time)).map((a) => <ApptRow key={a.id} a={a} showDate={false} />)}</div>
          </section>
        ))}
      </div>
    </div>
  );
};
