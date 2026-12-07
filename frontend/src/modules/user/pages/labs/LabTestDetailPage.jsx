import React from 'react';
import { Link, useParams } from 'react-router';
import { useLabCatalogue } from '../../hooks/queries';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell } from '../../components/common/PageShell';
import { SampleDataNotice } from '../../components/common/SampleDataNotice';
import { USER_PATHS } from '../../paths';
import { inr } from '../../utils/orders';

const Row = ({ icon, label, children }) => (
  <div className="flex gap-2.5 py-2 first:pt-0 last:pb-0">
    <span className="w-7 h-7 rounded-full bg-[#eaf2fd] text-[#0a5fc0] flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-[16px]">{icon}</span></span>
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant">{label}</dt>
      <dd className="text-[13px] text-on-surface leading-snug break-words">{children}</dd>
    </div>
  </div>
);

export const LabTestDetailPage = () => {
  const { testId } = useParams();
  const { data, error, isLoading, reload } = useLabCatalogue();
  if (error && !data) return <PageShell title="Lab test" back={{ to: USER_PATHS.labs, label: 'Lab tests' }}><ErrorState error={error} onRetry={reload} /></PageShell>;
  if (isLoading || !data) return <LoadingState label="Loading…" />;
  const item = data.items.find((i) => i.id === testId);
  if (!item) return <PageShell title="Lab test" back={{ to: USER_PATHS.labs, label: 'Lab tests' }}><ErrorState error={new Error('We could not find this test.')} title="Test not found" /></PageShell>;
  const p = data.provider;

  return (
    <PageShell title={item.name} back={{ to: USER_PATHS.labs, label: 'Lab tests' }}>
      <Card>
        <h2 className="lg:hidden text-[16px] font-bold text-on-surface leading-snug mb-1">{item.name}</h2>
        {item.type === 'package' && <span className="inline-block mb-1 px-1.5 rounded-full bg-[#eaf6e8] text-[#2f8f2a] text-[10px] font-semibold">Package</span>}
        <p className="text-[13px] text-on-surface-variant">{item.description}</p>
        <p className="mt-1.5 text-[20px] font-bold text-[#0a5fc0]">{inr(item.price)}{item.originalPrice && <span className="text-[12px] text-outline line-through ml-2 font-normal">{inr(item.originalPrice)}</span>}</p>
        <dl className="flex flex-col divide-y divide-[#eef2f6] mt-2.5 pt-2.5 border-t border-[#eef2f6] [&>div]:py-2">
          <Row icon="water_drop" label="Sample">{item.specimen}</Row>
          <Row icon="info" label="Preparation">{item.preparation}</Row>
          <Row icon="schedule" label="Report time">{item.turnaround}</Row>
          <Row icon="receipt_long" label="Prescription">{item.requiresRx ? <strong className="text-[#8a5a00]">Needed – attach one when booking</strong> : 'Not needed'}</Row>
        </dl>
        {item.includes?.length > 0 && (
          <div className="mt-2.5 pt-2.5 border-t border-[#eef2f6]"><p className="text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant mb-1.5">Includes</p><ul className="flex flex-wrap gap-1.5">{item.includes.map((t) => <li key={t} className="px-2 py-0.5 rounded-md bg-[#eaf2fd] text-[#0a5fc0] text-[11px] font-medium">{t}</li>)}</ul></div>
        )}
      </Card>
      <Card title="Lab" className="mt-3">
        <p className="text-[13px] font-semibold">{p.name}</p>
        <p className="text-[12px] text-on-surface-variant">Verification: {p.verificationStatus === 'verified' ? 'Verified' : 'Not verified (sample lab)'}{p.accreditation ? ` · ${p.accreditation}` : ' · No accreditation shown'}</p>
        <ul className="mt-2 flex flex-col gap-1">{p.branches.map((b) => <li key={b.id} className="text-[12px]"><strong>{b.name}</strong> – {b.address} ({b.pincode})</li>)}</ul>
      </Card>
      <SampleDataNotice className="mt-3" />
      <Link to={`${USER_PATHS.labBook}?items=${item.id}`} className="mt-3 h-10 rounded-lg bg-[#0a5fc0] text-white text-[14px] font-semibold flex items-center justify-center hover:bg-[#084f9f]">Book this {item.type}</Link>
    </PageShell>
  );
};
