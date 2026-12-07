import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useDoctors, useHospitals, useLabCatalogue, useProducts, useSpecialties } from '../hooks/queries';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';
import { PageShell, Card } from '../components/common/PageShell';
import { USER_PATHS, doctorPath, hospitalPath, labTestPath, productPath } from '../paths';
import { inr } from '../utils/orders';

const has = (q, ...fields) => fields.some((f) => String(f ?? '').toLowerCase().includes(q));

const Group = ({ title, count, children }) => (
  <Card title={`${title} (${count})`} className="mt-3">
    {count === 0 ? <p className="text-[13px] text-on-surface-variant">No matches.</p> : <ul className="flex flex-col divide-y divide-surface-container">{children}</ul>}
  </Card>
);

const Row = ({ to, title, sub, end }) => (
  <li><Link to={to} className="flex items-center justify-between gap-3 py-2.5 hover:bg-surface-container-low rounded-lg px-1">
    <span className="min-w-0"><span className="block text-[14px] font-semibold truncate">{title}</span>{sub && <span className="block text-[12px] text-on-surface-variant truncate">{sub}</span>}</span>
    {end && <span className="text-[13px] font-bold shrink-0">{end}</span>}
  </Link></li>
);

/** /user/search?q= — one query across doctors, specialties, tests, medicines and hospitals. */
export const SearchPage = () => {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const [text, setText] = useState(q);
  const doctors = useDoctors();
  const specialties = useSpecialties();
  const labs = useLabCatalogue();
  const products = useProducts();
  const hospitalQuery = useHospitals({ q });

  const loading = [doctors, specialties, labs, products].some((x) => x.isLoading && !x.data);
  const failed = [doctors, specialties, labs, products].find((x) => x.error && !x.data);
  const needle = q.toLowerCase();

  const docMatches = needle ? (doctors.data ?? []).filter((d) => has(needle, d.name, d.specialty, d.hospital, d.city)) : [];
  const specMatches = needle ? (specialties.data ?? []).filter((s) => s.id !== 'all' && has(needle, s.label)) : [];
  const testMatches = needle ? (labs.data?.items ?? []).filter((t) => has(needle, t.name, t.category, t.specimen, ...(t.includes ?? []))) : [];
  const medMatches = needle ? (products.data ?? []).filter((p) => has(needle, p.name, p.composition, p.manufacturer, p.category)) : [];
  const hospitals = needle ? (hospitalQuery.data ?? []) : [];
  const total = docMatches.length + specMatches.length + testMatches.length + medMatches.length + hospitals.length;

  const submit = (e) => { e.preventDefault(); setParams(text.trim() ? { q: text.trim() } : {}); };

  return (
    <PageShell title="Search">
      <form onSubmit={submit} role="search" className="flex gap-2">
        <input aria-label="Search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Doctors, specialties, tests, medicines, hospitals" className="flex-1 min-w-0 h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />
        <button type="submit" className="h-11 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold">Search</button>
      </form>

      {!q ? <p className="mt-6 text-center text-[14px] text-on-surface-variant">Type a name, symptom-related specialty, test or medicine to search.</p>
        : failed ? <div className="mt-3"><ErrorState error={failed.error} onRetry={failed.reload} /></div>
          : loading ? <LoadingState label="Searching…" />
            : (
              <>
                <p role="status" className="mt-3 text-[13px] text-on-surface-variant">{total} {total === 1 ? 'result' : 'results'} for “{q}”</p>
                {total === 0 && <p className="mt-2 text-[14px]">Nothing matched. Try a shorter word, or browse <Link className="text-primary font-semibold" to={USER_PATHS.doctors}>doctors</Link>, <Link className="text-primary font-semibold" to={USER_PATHS.labs}>lab tests</Link> or <Link className="text-primary font-semibold" to={USER_PATHS.pharmacy}>medicines</Link>.</p>}
                <Group title="Doctors" count={docMatches.length}>{docMatches.map((d) => <Row key={d.id} to={doctorPath(d.id)} title={d.name} sub={`${d.specialty} · ${d.hospital}`} />)}</Group>
                <Group title="Specialties" count={specMatches.length}>{specMatches.map((s) => <Row key={s.id} to={`${USER_PATHS.doctors}?spec=${encodeURIComponent(s.id)}`} title={s.label} sub="See doctors" />)}</Group>
                <Group title="Lab tests" count={testMatches.length}>{testMatches.map((t) => <Row key={t.id} to={labTestPath(t.id)} title={t.name} sub={t.category} end={inr(t.price)} />)}</Group>
                <Group title="Medicines" count={medMatches.length}>{medMatches.map((p) => <Row key={p.id} to={productPath(p.id)} title={p.name} sub={p.composition} end={inr(p.price)} />)}</Group>
                <Group title="Hospitals and clinics" count={hospitals.length}>{hospitals.map((h) => <Row key={h.id} to={hospitalPath(h.id)} title={h.name} sub={`${h.type === 'government' ? 'Government' : 'Private'} · ${h.address}`} />)}</Group>
                <p className="mt-3 text-[11px] text-on-surface-variant">Results come from sample data.</p>
              </>
            )}
    </PageShell>
  );
};
