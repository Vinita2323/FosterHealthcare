import React from 'react';
import { Link } from 'react-router';
import { useSevaProgrammes } from '../../hooks/queries';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { SampleDataNotice } from '../../components/common/SampleDataNotice';
import { USER_PATHS, sevaApplyPath } from '../../paths';
import { AvailabilityBadge } from './sevaParts';
import { AVAILABILITY } from './sevaConfig';

/** /user/seva — programmes and their real status. Only programmes that are open can be acted on. */
export const SevaHomePage = () => {
  const { data, error, isLoading, reload } = useSevaProgrammes();
  return (
    <PageShell title="Seva Healthcare" subtitle="Free and assisted care">
      <div className="grid grid-cols-2 gap-2 mb-4">
        <Link to={USER_PATHS.sevaZeroMoney} className="rounded-2xl bg-primary text-on-primary p-3.5 text-[14px] font-bold">Zero Money Healthcare<span className="block text-[12px] font-normal opacity-90">Find help step by step</span></Link>
        <Link to={USER_PATHS.sevaCases} className="rounded-2xl bg-surface-container p-3.5 text-[14px] font-bold">My cases<span className="block text-[12px] font-normal text-on-surface-variant">Track your applications</span></Link>
      </div>
      {error && !data ? <ErrorState error={error} onRetry={reload} /> : isLoading || !data ? <LoadingState label="Loading programmes…" /> : (
        <ul className="flex flex-col gap-3">
          {data.map((p) => {
            const can = AVAILABILITY[p.availability].act;
            return (
              <li key={p.id} className="rounded-2xl border border-surface-container bg-surface-container-lowest p-4">
                <div className="flex items-start justify-between gap-2"><h2 className="text-[15px] font-bold min-w-0 break-words">{p.name}</h2><AvailabilityBadge p={p} /></div>
                <p className="text-[13px] text-on-surface-variant mt-1">{p.summary}</p>
                {can && p.link && <Link to={p.link} className="inline-flex mt-3 h-10 px-4 items-center rounded-xl bg-primary text-on-primary text-[13px] font-semibold">See sponsored doctors</Link>}
                {can && p.fields && <Link to={sevaApplyPath(p.id)} className="inline-flex mt-3 h-10 px-4 items-center rounded-xl bg-primary text-on-primary text-[13px] font-semibold">Apply</Link>}
                {can && p.fields && <p className="text-[11px] text-on-surface-variant mt-1">Submitting does not guarantee approval.</p>}
              </li>
            );
          })}
        </ul>
      )}
      <SampleDataNotice className="mt-3">Programmes here are sample programmes for the demo. No real assistance is given.</SampleDataNotice>
    </PageShell>
  );
};
