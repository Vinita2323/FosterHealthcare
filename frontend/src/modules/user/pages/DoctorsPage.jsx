import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useDoctors, useSpecialties } from '../hooks/queries';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';
import { SampleDataNotice } from '../components/common/SampleDataNotice';
import { DoctorAvatar, DoctorBadges, FeeText, NextSlot } from '../components/doctors/DoctorParts';
import { CONSULT_MODES } from '../constants/config';
import { doctorPath } from '../paths';
import { addDays, toISODate } from '../utils/slots';

const SORTS = {
  relevance: 'Relevance',
  earliest: 'Earliest available',
  fee: 'Fee: low to high',
  experience: 'Most experienced',
  rating: 'Top rated'
};

const distanceKm = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

const fieldClass = 'h-9 w-full rounded-lg border border-[#cfd8e3] bg-white px-3 text-[13px] text-on-surface outline-none focus:border-[#0a5fc0]';
export const DoctorsPage = () => {
  const doctorsQuery = useDoctors();
  const specialtiesQuery = useSpecialties();
  const [params, setParams] = useSearchParams();
  const get = (k, d = '') => params.get(k) ?? d;
  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === '' || v == null || v === false ? next.delete(k) : next.set(k, String(v))));
    setParams(next, { replace: true });
  };

  const q = get('q').trim().toLowerCase();
  const spec = get('spec', 'all');
  const lang = get('lang');
  const mode = get('mode');
  const city = get('city');
  const gender = get('gender');
  const when = get('when');
  const free = get('free') === '1';
  const sort = SORTS[get('sort')] ? get('sort') : 'relevance';
  const minFee = get('minFee') === '' ? null : Number(get('minFee'));
  const maxFee = get('maxFee') === '' ? null : Number(get('maxFee'));
  const latParam = params.get('lat');
  const lngParam = params.get('lng');
  const here = useMemo(() => (latParam && lngParam ? { lat: Number(latParam), lng: Number(lngParam) } : null), [latParam, lngParam]);
  const radius = Number(get('km', '10'));

  const allDoctors = useMemo(() => doctorsQuery.data ?? [], [doctorsQuery.data]);
  const specialties = specialtiesQuery.data ?? [{ id: 'all', label: 'All', icon: 'medical_services' }];

  const [opened] = useState(() => new Date());
  const today = toISODate(opened);
  const limit = { today, tomorrow: toISODate(addDays(opened, 1)), week: toISODate(addDays(opened, 7)) }[when];

  const results = useMemo(() => {
    const score = (d) => {
      if (!q) return 0;
      const name = d.name.toLowerCase();
      return (name.includes(q) ? 3 : 0) + (d.specialty.toLowerCase().includes(q) ? 2 : 0) + (d.hospital.toLowerCase().includes(q) ? 1 : 0);
    };
    let list = allDoctors
      .map((d) => ({ ...d, km: here && d.lat != null ? distanceKm(here, d) : null, match: score(d) }))
      .filter((d) => (q ? d.match > 0 : true))
      .filter((d) => spec === 'all' || d.specialtyId === spec)
      .filter((d) => !lang || d.languages?.includes(lang))
      .filter((d) => !mode || d.modes.includes(mode))
      .filter((d) => !city || d.city === city)
      .filter((d) => !gender || d.gender === gender)
      .filter((d) => !free || d.fee === 0)
      .filter((d) => minFee == null || d.fee >= minFee)
      .filter((d) => maxFee == null || d.fee <= maxFee)
      .filter((d) => !here || (d.km != null && d.km <= radius))
      .filter((d) => !limit || (d.nextAvailable && d.nextAvailable.date <= limit && (when !== 'today' || d.nextAvailable.date === today)));
    const when2 = (d) => (d.nextAvailable ? `${d.nextAvailable.date} ${d.nextAvailable.time}` : '9999');
    const sorters = {
      relevance: (a, b) => b.match - a.match || Number(!!b.promoted) - Number(!!a.promoted) || (b.rating ?? 0) - (a.rating ?? 0),
      earliest: (a, b) => when2(a).localeCompare(when2(b)),
      fee: (a, b) => a.fee - b.fee,
      experience: (a, b) => b.experienceYears - a.experienceYears,
      rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0)
    };
    list = [...list].sort(sorters[sort]);
    return list;
  }, [allDoctors, q, spec, lang, mode, city, gender, free, minFee, maxFee, here, radius, limit, when, today, sort]);

  const clearAll = () => setParams(new URLSearchParams(), { replace: true });

  return (
    <div className="flex flex-col w-full px-margin pt-3 pb-28 lg:px-0 lg:pt-8 lg:pb-12">
      <div className="hidden lg:block mb-5">
        <h1 className="text-[28px] leading-tight font-bold text-on-surface">Find a Doctor</h1>
        <p className="text-[14px] text-on-surface-variant mt-1">Search, compare and book a consultation</p>
      </div>
      <SampleDataNotice className="mb-2 !rounded-lg !py-1.5" />

      {/* Search + sort */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-[#0a5fc0]">search</span>
          <input
            type="search"
            aria-label="Search by doctor name, specialty or hospital"
            value={get('q')}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Doctor name, specialty or hospital"
            className={`${fieldClass} pl-9 h-10 rounded-full`}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select aria-label="Specialty" value={spec} onChange={(e) => set({ spec: e.target.value === 'all' ? '' : e.target.value })} className={`${fieldClass} sm:w-52`}>
            {specialties.map((x) => <option key={x.id} value={x.id}>{x.id === 'all' ? 'All specialties' : x.label}</option>)}
          </select>
          <select aria-label="Sort by" value={sort} onChange={(e) => set({ sort: e.target.value === 'relevance' ? '' : e.target.value })} className={`${fieldClass} sm:w-48`}>
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      <p className="text-[12px] text-on-surface-variant mt-3 mb-2" aria-live="polite">
        {doctorsQuery.isLoading ? '' : `${results.length} doctor${results.length === 1 ? '' : 's'} found`}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 lg:gap-4 items-start">
        {doctorsQuery.error && !doctorsQuery.data ? (
          <div className="lg:col-span-2"><ErrorState error={doctorsQuery.error} onRetry={doctorsQuery.reload} title="Couldn't load doctors" /></div>
        ) : doctorsQuery.isLoading ? (
          <div className="lg:col-span-2"><LoadingState label="Finding doctors…" /></div>
        ) : results.length === 0 ? (
          <div className="lg:col-span-2 py-12 px-6 text-center bg-white rounded-lg border border-[#cfd8e3]">
            <span className="material-symbols-outlined text-[36px] text-outline">search_off</span>
            <p className="text-[15px] font-semibold text-on-surface mt-2">No doctors match these filters</p>
            <button type="button" onClick={clearAll} className="mt-3 h-9 px-5 rounded-lg bg-[#0a5fc0] text-white text-[13px] font-semibold">Clear all filters</button>
          </div>
        ) : (
          results.map((d) => (
            <article key={d.id} className="bg-white rounded-lg p-3 border border-[#cfd8e3] flex flex-col gap-2">
              <div className="flex gap-3">
                <DoctorAvatar doctor={d} size={48} className="!rounded-full" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[14px] font-bold text-on-surface truncate">{d.name}</h2>
                  <p className="text-[12px] text-on-surface-variant truncate">{d.specialty} · {d.experienceYears} yrs</p>
                  <p className="text-[11px] text-on-surface-variant truncate">{d.hospital}{d.city ? ` · ${d.city}` : ''}{d.km != null ? ` · ${d.km.toFixed(1)} km` : ''}</p>
                </div>
                <div className="text-right shrink-0">
                  <FeeText doctor={d} className="text-[14px]" />
                  <p className="text-[11px] text-on-surface-variant whitespace-nowrap">
                    {d.rating ? `★ ${d.rating} (${d.reviewsCount})` : 'No ratings yet'}
                  </p>
                </div>
              </div>
              <DoctorBadges doctor={d} />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-on-surface-variant">
                <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">event_available</span>Next: <NextSlot slot={d.nextAvailable} /></span>
                <span className="flex items-center gap-1">
                  {d.modes.map((m) => <span key={m} className="material-symbols-outlined text-[15px]" title={CONSULT_MODES[m].label}>{CONSULT_MODES[m].icon}</span>)}
                </span>
                <span>{d.languages?.join(', ')}</span>
              </div>
              <Link to={doctorPath(d.id)} className="h-9 rounded-lg bg-[#0a5fc0] text-white text-[13px] font-semibold flex items-center justify-center hover:bg-[#084f9f]">
                View profile & book
              </Link>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
