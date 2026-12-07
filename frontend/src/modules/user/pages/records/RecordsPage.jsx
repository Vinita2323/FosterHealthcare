import React, { useState } from 'react';
import { Link } from 'react-router';
import { useRecords } from '../../hooks/queries';
import { useMemberFilter } from '../../hooks/useMemberFilter';
import { MemberFilter } from '../../components/common/MemberSwitcher';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { RECORD_CATEGORIES, OTHER_KINDS } from '../../constants/config';
import { USER_PATHS, recordPath } from '../../paths';

const inputClass = 'h-10 rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-[14px]';

export const RecordsPage = () => {
  const [member, setMember] = useMemberFilter();
  const [category, setCategory] = useState('prescription');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data, error, isLoading, reload } = useRecords({ memberId: member, category, q: q.trim(), from, to });

  return (
    <PageShell title="Health records" subtitle="Prescriptions, lab reports and documents for you and your family" wide>
      <div className="flex flex-wrap gap-2 mb-3">
        <Link to={`${USER_PATHS.recordUpload}?category=${category}`} className="h-10 px-4 rounded-xl bg-primary text-on-primary text-[14px] font-semibold flex items-center gap-1.5 hover:bg-[#005a54]">
          <span className="material-symbols-outlined text-[18px]">upload_file</span>Upload
        </Link>
        <Link to={USER_PATHS.recordShare} className="h-10 px-4 rounded-xl bg-surface-container text-[14px] font-semibold flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[18px]">share</span>Share with a doctor
        </Link>
        <Link to={USER_PATHS.recordShares} className="h-10 px-4 rounded-xl bg-surface-container text-[14px] font-semibold flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[18px]">lock_open</span>Who can see my records
        </Link>
      </div>

      <div className="mb-3"><MemberFilter value={member} onChange={setMember} /></div>

      <div role="tablist" aria-label="Record type" className="grid grid-cols-3 p-1 rounded-xl bg-surface-container md:max-w-lg">
        {Object.entries(RECORD_CATEGORIES).map(([id, c]) => (
          <button key={id} type="button" role="tab" aria-selected={category === id} onClick={() => setCategory(id)}
            className={`h-10 rounded-lg text-[13px] flex items-center justify-center gap-1 ${category === id ? 'bg-surface-container-lowest text-primary font-bold shadow-sm' : 'text-on-surface-variant font-semibold'}`}>
            <span className="material-symbols-outlined text-[17px]">{c.icon}</span><span className="truncate">{c.label}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        <input type="search" aria-label="Search records by title" placeholder="Search by title" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputClass} flex-1 min-w-[160px]`} />
        <label className="flex items-center gap-1.5 text-[12px] text-on-surface-variant">From <input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={inputClass} /></label>
        <label className="flex items-center gap-1.5 text-[12px] text-on-surface-variant">To <input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={inputClass} /></label>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        {error && !data ? <div className="md:col-span-2"><ErrorState error={error} onRetry={reload} title="Couldn't load records" /></div>
          : isLoading ? <div className="md:col-span-2"><LoadingState label="Loading records…" /></div>
            : data.length === 0 ? (
              <div className="md:col-span-2 py-12 px-6 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
                <span className="material-symbols-outlined text-[36px] text-outline">{RECORD_CATEGORIES[category].icon}</span>
                <p className="text-[15px] font-semibold mt-2">No {RECORD_CATEGORIES[category].label.toLowerCase()} {q || from || to ? 'match these filters' : 'yet'}</p>
                <p className="text-[13px] text-on-surface-variant">
                  {category === 'prescription' ? 'Prescriptions from your consultations appear here. You can also upload one.' : category === 'lab_report' ? 'Reports appear here when your lab tests are ready.' : 'Upload discharge summaries, scans, bills or vaccination records.'}
                </p>
              </div>
            ) : data.map((r) => (
              <Link key={r.id} to={recordPath(r.id)} className="bg-surface-container-lowest rounded-2xl border border-surface-container p-4 flex gap-3 hover:shadow-md transition-shadow">
                <span className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">{RECORD_CATEGORIES[r.category].icon}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold text-on-surface truncate">{r.title}</span>
                  <span className="block text-[12px] text-on-surface-variant">{r.date} · {r.patientName}</span>
                  <span className="block text-[12px] text-on-surface-variant truncate">{r.source}{r.kind ? ` · ${OTHER_KINDS[r.kind]}` : ''}</span>
                  {r.isSampleData && <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-surface-container text-[11px] text-on-surface-variant">Sample</span>}
                </span>
              </Link>
            ))}
      </div>
    </PageShell>
  );
};
