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
      {/* Actions */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mb-3">
        <Link to={`${USER_PATHS.recordUpload}?category=${category}`} className="col-span-2 sm:col-span-1 h-10 px-4 rounded-lg bg-primary text-on-primary text-[13px] font-semibold flex items-center justify-center gap-1.5 hover:opacity-90">
          <span className="material-symbols-outlined text-[18px]">upload_file</span>Upload record
        </Link>
        <Link to={USER_PATHS.recordShare} className="h-10 px-3 rounded-lg border border-[#cfd8e3] bg-white text-[13px] font-semibold text-on-surface flex items-center justify-center gap-1.5 hover:bg-surface-container-low">
          <span className="material-symbols-outlined text-[18px] text-primary">share</span><span className="truncate">Share with doctor</span>
        </Link>
        <Link to={USER_PATHS.recordShares} className="h-10 px-3 rounded-lg border border-[#cfd8e3] bg-white text-[13px] font-semibold text-on-surface flex items-center justify-center gap-1.5 hover:bg-surface-container-low">
          <span className="material-symbols-outlined text-[18px] text-primary">lock_open</span><span className="truncate">Who can see</span>
        </Link>
      </div>

      {/* Filters */}
      <section className="bg-white rounded-lg border border-[#cfd8e3] p-3 flex flex-col gap-3">
        <MemberFilter value={member} onChange={setMember} />

        <div role="tablist" aria-label="Record type" className="grid grid-cols-3 p-1 rounded-lg bg-surface-container">
          {Object.entries(RECORD_CATEGORIES).map(([id, c]) => (
            <button key={id} type="button" role="tab" aria-selected={category === id} onClick={() => setCategory(id)}
              className={`h-9 rounded-md text-[12px] sm:text-[13px] flex items-center justify-center gap-1 min-w-0 px-1 ${category === id ? 'bg-white text-primary font-bold shadow-sm' : 'text-on-surface-variant font-semibold'}`}>
              <span className="material-symbols-outlined text-[16px] shrink-0">{c.icon}</span><span className="truncate">{c.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-[1fr_auto_auto] gap-2">
          <input type="search" aria-label="Search records by title" placeholder="Search by title" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputClass} col-span-2 sm:col-span-1 w-full`} />
          <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-on-surface-variant min-w-0">From
            <input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={`${inputClass} w-full`} />
          </label>
          <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-on-surface-variant min-w-0">To
            <input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={`${inputClass} w-full`} />
          </label>
        </div>
        {(q || from || to) && (
          <button type="button" onClick={() => { setQ(''); setFrom(''); setTo(''); }} className="self-start text-[12px] font-semibold text-primary hover:underline">Clear filters</button>
        )}
      </section>

      {/* Results */}
      {data && !isLoading && data.length > 0 && (
        <p className="mt-4 mb-2 text-[12px] font-semibold text-on-surface-variant">{data.length} {RECORD_CATEGORIES[category].label.toLowerCase()}</p>
      )}
      <div className={`${data && data.length > 0 ? '' : 'mt-4'} grid grid-cols-1 md:grid-cols-2 gap-3`}>
        {error && !data ? <div className="md:col-span-2"><ErrorState error={error} onRetry={reload} title="Couldn't load records" /></div>
          : isLoading ? <div className="md:col-span-2"><LoadingState label="Loading records…" /></div>
            : data.length === 0 ? (
              <div className="md:col-span-2 py-12 px-6 text-center bg-white rounded-lg border border-[#cfd8e3]">
                <span className="material-symbols-outlined text-[36px] text-outline">{RECORD_CATEGORIES[category].icon}</span>
                <p className="text-[15px] font-semibold mt-2">No {RECORD_CATEGORIES[category].label.toLowerCase()} {q || from || to ? 'match these filters' : 'yet'}</p>
                <p className="text-[13px] text-on-surface-variant mt-1">
                  {category === 'prescription' ? 'Prescriptions from your consultations appear here. You can also upload one.' : category === 'lab_report' ? 'Reports appear here when your lab tests are ready.' : 'Upload discharge summaries, scans, bills or vaccination records.'}
                </p>
              </div>
            ) : data.map((r) => (
              <Link key={r.id} to={recordPath(r.id)} className="bg-white rounded-lg border border-[#cfd8e3] p-3 flex items-center gap-3 hover:border-primary hover:shadow-sm transition min-w-0">
                <span className="w-11 h-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">{RECORD_CATEGORIES[r.category].icon}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-bold text-on-surface truncate">{r.title}</span>
                  <span className="block text-[12px] text-on-surface-variant truncate">{r.date} · {r.patientName}</span>
                  <span className="block text-[12px] text-on-surface-variant truncate">{r.source}{r.kind ? ` · ${OTHER_KINDS[r.kind]}` : ''}</span>
                  {r.isSampleData && <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-surface-container text-[10px] text-on-surface-variant">Sample</span>}
                </span>
                <span className="material-symbols-outlined text-[20px] text-outline shrink-0">chevron_right</span>
              </Link>
            ))}
      </div>
    </PageShell>
  );
};
