import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useLabCatalogue } from '../hooks/queries';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';
import { SampleDataNotice } from '../components/common/SampleDataNotice';
import { USER_PATHS, labTestPath } from '../paths';
import { inr } from '../utils/orders';

export const LabTestsPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, error, isLoading, reload } = useLabCatalogue();
  const [selected, setSelected] = useState([]);

  const q = (params.get('q') ?? '').trim().toLowerCase();
  const category = params.get('category') ?? '';
  const type = params.get('type') ?? '';
  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  const items = useMemo(() => (data?.items ?? [])
    .filter((i) => !category || i.category === category)
    .filter((i) => !type || i.type === type)
    .filter((i) => !q || `${i.name} ${i.description} ${(i.includes ?? []).join(' ')}`.toLowerCase().includes(q)), [data, q, category, type]);

  if (error && !data) return <div className="px-4 pt-4 pb-28 lg:px-0 lg:pt-8"><ErrorState error={error} onRetry={reload} title="Couldn't load lab tests" /></div>;
  if (isLoading || !data) return <LoadingState label="Loading lab tests…" />;

  const chosen = data.items.filter((i) => selected.includes(i.id));
  const total = chosen.reduce((s, i) => s + i.price, 0);
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="flex flex-col w-full px-margin pt-3 pb-40 lg:px-0 lg:pt-8 lg:pb-28">
      <div className="hidden lg:block mb-6">
        <h1 className="text-[28px] leading-tight font-bold text-on-surface">Lab Tests</h1>
        <p className="text-[14px] text-on-surface-variant mt-1">Choose tests or packages, then book home collection or a centre visit</p>
      </div>
      <SampleDataNotice className="mb-2 !rounded-lg !py-1.5">These tests, prices and labs are sample data for demonstration. Bookings are not sent to any real lab.</SampleDataNotice>

      <div className="flex items-center h-10 bg-white rounded-full border border-[#cfd8e3] pl-3 pr-1 focus-within:border-[#0a5fc0] transition-colors">
        <span className="material-symbols-outlined text-[#0a5fc0] text-[18px] mr-2">search</span>
        <input aria-label="Search lab tests" className="flex-1 min-w-0 bg-transparent text-[13px] focus:outline-none" placeholder="Search tests & packages" value={params.get('q') ?? ''} onChange={(e) => set({ q: e.target.value })} type="search" />
        <Link to={`${USER_PATHS.recordUpload}?category=prescription`} aria-label="Upload prescription" className="h-8 px-3 rounded-full bg-[#eaf2fd] text-[#0a5fc0] flex items-center gap-1.5 text-[12px] font-semibold shrink-0">
          <span className="material-symbols-outlined text-[17px]">upload_file</span><span className="hidden sm:inline">Upload Rx</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 mt-2.5 sm:flex">
        <select aria-label="Category" value={category} onChange={(e) => set({ category: e.target.value })} className="h-9 w-full sm:w-52 rounded-lg border border-[#cfd8e3] bg-white px-3 text-[13px] text-on-surface outline-none focus:border-[#0a5fc0]">
          {[{ id: '', label: 'All categories' }, ...data.categories].map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select aria-label="Type" value={type} onChange={(e) => set({ type: e.target.value })} className="h-9 w-full sm:w-52 rounded-lg border border-[#cfd8e3] bg-white px-3 text-[13px] text-on-surface outline-none focus:border-[#0a5fc0]">
          {[['', 'Tests & packages'], ['package', 'Packages'], ['test', 'Single tests']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 mt-3">
        {items.length === 0 && <p className="lg:col-span-2 text-center py-10 text-on-surface-variant">No tests match your search.</p>}
        {items.map((i) => {
          const on = selected.includes(i.id);
          return (
            <article key={i.id} className={`bg-white rounded-lg border p-3 flex flex-col gap-1.5 ${on ? 'border-[#0a5fc0] bg-[#f4f8fe]' : 'border-[#cfd8e3]'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {i.type === 'package' && <span className="inline-block mb-1 px-1.5 rounded-full bg-[#eaf6e8] text-[#2f8f2a] text-[10px] font-semibold">Package</span>}
                  <Link to={labTestPath(i.id)} className="block text-[14px] font-bold text-on-surface hover:underline leading-snug">{i.name}</Link>
                  <p className="text-[12px] text-on-surface-variant line-clamp-2">{i.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[14px] font-bold">{inr(i.price)}</p>
                  {i.originalPrice && <p className="text-[11px] text-outline line-through">{inr(i.originalPrice)}</p>}
                </div>
              </div>
              <p className="text-[11px] text-on-surface-variant flex flex-wrap gap-x-3">
                <span>{i.preparation.split('.')[0]}</span><span>· {i.turnaround}</span>
                {i.requiresRx && <span className="font-semibold text-[#8a5a00]">· Prescription needed</span>}
              </p>
              <div className="flex gap-2 pt-0.5">
                <Link to={labTestPath(i.id)} className="h-8 px-4 rounded-lg bg-[#eaf2fd] text-[#0a5fc0] text-[12px] font-semibold flex items-center">Details</Link>
                <button type="button" aria-pressed={on} onClick={() => toggle(i.id)} className={`flex-1 h-8 rounded-lg text-[12px] font-semibold ${on ? 'bg-[#0a5fc0] text-white' : 'border border-[#0a5fc0] text-[#0a5fc0]'}`}>{on ? '✓ Added' : 'Add'}</button>
              </div>
            </article>
          );
        })}
      </div>

      {chosen.length > 0 && (
        <div className="fixed inset-x-0 bottom-[68px] lg:bottom-0 z-30 px-3 pb-2 lg:pb-4 pointer-events-none">
          <div className="max-w-3xl mx-auto bg-[#0a3d7a] text-white rounded-xl shadow-lg p-2.5 pl-3 flex items-center gap-3 pointer-events-auto">
            <div className="min-w-0 flex-1"><p className="text-[13px] font-semibold">{chosen.length} selected</p><p className="text-[12px] opacity-80 truncate">{chosen.map((c) => c.name).join(', ')}</p></div>
            <p className="text-[15px] font-bold">{inr(total)}</p>
            <button type="button" onClick={() => navigate(`${USER_PATHS.labBook}?items=${selected.join(',')}`)} className="h-9 px-4 rounded-lg bg-[#2f9e2b] text-white text-[13px] font-semibold">Book</button>
          </div>
        </div>
      )}
    </div>
  );
};
