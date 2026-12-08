import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useHospitals } from '../../hooks/queries';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { SampleDataNotice } from '../../components/common/SampleDataNotice';
import { hospitalPath } from '../../paths';
import { VerificationLine } from './hospitalParts';
import { SERVICE_LABELS } from './hospitalConfig';

const Chip = ({ on, children, ...rest }) => (
  <button type="button" aria-pressed={on} {...rest} className={`h-7 px-2.5 rounded-full text-[12px] font-semibold border whitespace-nowrap ${on ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant bg-surface-container-lowest'}`}>{children}</button>
);

/** /user/hospitals — search by name, place or department; filter by service and type. */
export const HospitalsPage = () => {
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const [geo, setGeo] = useState({ msg: '', busy: false });
  const filters = {
    q: params.get('q') ?? '', specialty: params.get('specialty') ?? '', service: params.get('service') ?? '', type: params.get('type') ?? '',
    lat: params.get('lat') ?? '', lng: params.get('lng') ?? ''
  };
  const { data, error, isLoading, reload } = useHospitals(filters);
  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const shareLocation = () => {
    if (!navigator.geolocation) { setGeo({ msg: 'Your browser cannot share a location.', busy: false }); return; }
    setGeo({ msg: '', busy: true });
    navigator.geolocation.getCurrentPosition(
      (pos) => { set({ lat: pos.coords.latitude.toFixed(4), lng: pos.coords.longitude.toFixed(4) }); setGeo({ msg: 'Sorted by distance from you. Your location stays on this device.', busy: false }); },
      () => setGeo({ msg: 'We could not get your location. You can still search by name or place.', busy: false }),
      { timeout: 8000 }
    );
  };

  return (
    <PageShell title="Hospitals" subtitle="Find hospitals and clinics near you" wide>
      <form onSubmit={(e) => { e.preventDefault(); set({ q: text.trim() }); }} role="search" className="flex gap-2 lg:max-w-2xl">
        <input aria-label="Search hospitals" value={text} onChange={(e) => setText(e.target.value)} placeholder="Name, area, pincode or department" className="flex-1 min-w-0 h-9 rounded-lg border border-[#cfd8e3] bg-white px-3 text-[13px]" />
        <button type="submit" className="h-9 px-3.5 rounded-lg bg-primary text-on-primary text-[13px] font-semibold">Search</button>
      </form>

      <div className="mt-2 flex flex-col gap-1.5">
        <div role="group" aria-label="Filters" className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {Object.entries(SERVICE_LABELS).map(([id, label]) => <Chip key={id} on={filters.service === id} onClick={() => set({ service: filters.service === id ? '' : id })}>{label}</Chip>)}
          <Chip on={filters.type === 'government'} onClick={() => set({ type: filters.type === 'government' ? '' : 'government' })}>Government</Chip>
          <Chip on={filters.type === 'private'} onClick={() => set({ type: filters.type === 'private' ? '' : 'private' })}>Private</Chip>
          <Chip on={!!filters.lat} onClick={filters.lat ? () => set({ lat: '', lng: '' }) : shareLocation}>{geo.busy ? 'Locating…' : filters.lat ? 'Near me ✓' : 'Use my location'}</Chip>
        </div>
        <label className="text-[11px] text-on-surface-variant flex items-center gap-2">Department
          <select aria-label="Department" value={filters.specialty} onChange={(e) => set({ specialty: e.target.value })} className="h-8 rounded-lg border border-[#cfd8e3] bg-white px-2 text-[12px] text-on-surface">
            <option value="">Any</option>
            {['Cardiology', 'General Medicine', 'Gynaecology', 'Neurology', 'Orthopaedics', 'Paediatrics', 'Radiology', 'Surgery', 'Emergency Medicine'].map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        {geo.msg && <p role="status" className="text-[11px] text-on-surface-variant">{geo.msg}</p>}
      </div>

      <div className="mt-2.5">
        {error && !data ? <ErrorState error={error} onRetry={reload} /> : isLoading || !data ? <LoadingState label="Loading hospitals…" /> : data.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-on-surface-variant">No hospitals match. Try fewer filters.</p>
        ) : (
          <>
            <p role="status" className="text-[11px] text-on-surface-variant mb-1.5">{data.length} {data.length === 1 ? 'hospital' : 'hospitals'}{filters.lat ? ' · nearest first' : ' · distances are from a sample city centre'}</p>
            <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
              {data.map((h) => (
                <li key={h.id} className="min-w-0">
                  <Link to={hospitalPath(h.id)} className="block h-full rounded-lg border border-[#cfd8e3] bg-white px-3 py-2.5 hover:border-primary hover:shadow-sm">
                    <div className="flex justify-between gap-2"><h3 className="text-[13px] font-bold leading-snug break-words min-w-0">{h.name}</h3><span className="text-[11px] text-on-surface-variant shrink-0">{h.distanceKm} km</span></div>
                    <p className="text-[11px] text-on-surface-variant mt-0.5 break-words">{h.type === 'government' ? 'Government' : 'Private'} · {h.address}</p>
                    <p className="text-[11px] mt-1 break-words">{h.services.map((s) => SERVICE_LABELS[s]).join(' · ')}</p>
                    <VerificationLine h={h} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <SampleDataNotice className="mt-3">These hospitals are sample data and have not been verified.</SampleDataNotice>
    </PageShell>
  );
};
