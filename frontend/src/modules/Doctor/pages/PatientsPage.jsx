import React, { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { appointmentPath } from '../paths';
import { fmtDate } from '../utils/time';
import { Avatar, Empty, Icon, Input, PageHead } from '../components/ui';

export const PatientsPage = () => {
  const { appointments } = useDoctor();
  const [q, setQ] = useState('');
  const patients = useMemo(() => {
    const m = new Map();
    appointments.filter((a) => a.status !== 'cancelled').forEach((a) => {
      const key = a.patient.name;
      const cur = m.get(key) || { ...a.patient, visits: 0, last: a, shared: 0 };
      cur.visits += a.status === 'completed' ? 1 : 0;
      cur.shared = Math.max(cur.shared, a.sharedRecords.length);
      if (`${a.date}${a.time}` > `${cur.last.date}${cur.last.time}`) cur.last = a;
      m.set(key, cur);
    });
    return [...m.values()].filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.last.date.localeCompare(a.last.date));
  }, [appointments, q]);

  return (
    <div className="-mx-4 -mt-4 lg:mx-0 lg:mt-0">
      <div className="px-4 pt-4 pb-3 bg-white lg:bg-transparent lg:px-0 lg:pt-0">
        <PageHead title="Patients" sub="Patients with an appointment assigned to you." />
        <div className="relative lg:max-w-sm">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[19px] text-slate-400" />
          <Input aria-label="Search patients" placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} className="!pl-9 !h-10" />
        </div>
      </div>

      <div className="bg-white lg:border border-[#cfd8e3] lg:rounded-lg lg:mt-1 overflow-hidden">
        <div className="hidden lg:grid grid-cols-[2.2fr_1.2fr_.8fr_1.2fr_1fr] gap-4 px-4 py-2.5 bg-slate-50 border-b border-[#cfd8e3] text-[12px] font-semibold text-slate-500">
          <span>Patient</span><span>Age / gender</span><span>Visits</span><span>Last visit</span><span>Records</span>
        </div>
        {patients.length === 0 ? <Empty icon="groups" title={q ? 'No patients match' : 'No patients yet'} hint="Patients appear after they book you." /> : (
          <ul className="divide-y divide-slate-100">
            {patients.map((p) => (
              <li key={p.name}>
                <Link to={appointmentPath(p.last.id)} className="grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[2.2fr_1.2fr_.8fr_1.2fr_1fr] items-center gap-x-3 lg:gap-x-4 px-4 py-3 hover:bg-slate-50 min-w-0">
                  <div className="flex items-center gap-3 min-w-0 lg:col-start-1">
                    <Avatar name={p.name} size={38} />
                    <div className="min-w-0 lg:hidden"><p className="text-[14px] font-semibold text-slate-900 truncate">{p.name}</p><p className="text-[12.5px] text-slate-500 truncate">{p.gender}, {p.age} yrs · {p.visits} visit{p.visits === 1 ? '' : 's'}</p>{p.shared > 0 && <p className="text-[12px] text-leaf-700">Records shared</p>}</div>
                    <p className="hidden lg:block text-[14px] font-semibold text-slate-900 truncate">{p.name}</p>
                  </div>
                  <div className="lg:hidden text-right"><p className="text-[11px] text-slate-400">Last visit</p><p className="text-[12.5px] font-medium text-slate-700">{fmtDate(p.last.date, { day: 'numeric', month: 'short' })}</p></div>
                  <span className="hidden lg:block text-[13px] text-slate-600">{p.gender}, {p.age} yrs</span>
                  <span className="hidden lg:block text-[13px] text-slate-600">{p.visits}</span>
                  <span className="hidden lg:block text-[13px] text-slate-600">{fmtDate(p.last.date)}</span>
                  <span className={`hidden lg:block text-[13px] ${p.shared ? 'text-leaf-700 font-medium' : 'text-slate-400'}`}>{p.shared ? 'Shared' : 'Not shared'}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {patients.length > 0 && <p className="px-4 py-2.5 text-[12px] text-slate-400">{patients.length} patient{patients.length === 1 ? '' : 's'}</p>}
      </div>
    </div>
  );
};
