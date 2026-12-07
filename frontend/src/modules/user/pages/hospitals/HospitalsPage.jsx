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
  <button type="button" aria-pressed={on} {...rest} className={`h-9 px-3 rounded-full text-[13px] font-semibold border whitespace-nowrap ${on ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant bg-surface-container-lowest'}`}>{children}</button>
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
    <PageShell title="Hospitals" subtitle="Find hospitals and clinics near you">
      <form onSubmit={(e) => { e.preventDefault(); set({ q: text.trim() }); }} role="search" className="flex gap-2">
        <input aria-label="Search hospitals" value={text} onChange={(e) => setText(e.target.value)} placeholder="Name, area, pincode or department" className="flex-1 min-w-0 h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />
        <button type="submit" className="h-11 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold">Search</button>
      </form>

      <div className="mt-3 flex flex-col gap-2">
        <div role="group" aria-label="Service" className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {Object.entries(SERVICE_LABELS).map(([id, label]) => <Chip key={id} on={filters.service === id} onClick={() => set({ service: filters.service === id ? '' : id })}>{label}</Chip>)}
        </div>
        <div role="group" aria-label="Type" className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <Chip on={filters.type === 'government'} onClick={() => set({ type: filters.type === 'government' ? '' : 'government' })}>Government</Chip>
          <Chip on={filters.type === 'private'} onClick={() => set({ type: filters.type === 'private' ? '' : 'private' })}>Private</Chip>
          <Chip on={!!filters.lat} onClick={filters.lat ? () => set({ lat: '', lng: '' }) : shareLocation}>{geo.busy ? 'Locating…' : filters.lat ? 'Near me ✓' : 'Use my location'}</Chip>
        </div>
        <label className="text-[12px] text-on-surface-variant flex items-center gap-2">Department
          <select aria-label="Department" value={filters.specialty} onChange={(e) => set({ specialty: e.target.value })} className="h-9 rounded-lg border border-outline-variant bg-white px-2 text-[13px]">
            <option value="">Any</option>
            {['Cardiology', 'General Medicine', 'Gynaecology', 'Neurology', 'Orthopaedics', 'Paediatrics', 'Radiology', 'Surgery', 'Emergency Medicine'].map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        {geo.msg && <p role="status" className="text-[12px] text-on-surface-variant">{geo.msg}</p>}
      </div>

      <div className="mt-3">
        {error && !data ? <ErrorState error={error} onRetry={reload} /> : isLoading || !data ? <LoadingState label="Loading hospitals…" /> : data.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-on-surface-variant">No hospitals match. Try fewer filters.</p>
        ) : (
          <>
            <p role="status" className="text-[13px] text-on-surface-variant mb-2">{data.length} {data.length === 1 ? 'hospital' : 'hospitals'}{filters.lat ? ' · nearest first' : ' · distances are from a sample city centre'}</p>
            <ul className="flex flex-col gap-3">
              {data.map((h) => (
                <li key={h.id}>
                  <Link to={hospitalPath(h.id)} className="block rounded-2xl border border-surface-container bg-surface-container-lowest p-4 hover:shadow-sm">
                    <div className="flex justify-between gap-2"><h3 className="text-[15px] font-bold break-words min-w-0">{h.name}</h3><span className="text-[12px] text-on-surface-variant shrink-0">{h.distanceKm} km</span></div>
                    <p className="text-[12px] text-on-surface-variant">{h.type === 'government' ? 'Government' : 'Private'} · {h.address}</p>
                    <p className="text-[12px] mt-1">{h.services.map((s) => SERVICE_LABELS[s]).join(' · ')}</p>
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
