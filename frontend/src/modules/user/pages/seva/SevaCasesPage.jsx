import React from 'react';
import { Link } from 'react-router';
import { useSevaCases } from '../../hooks/queries';
import { statusLabel } from '../../constants/statuses';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { USER_PATHS, sevaCasePath } from '../../paths';

export const SevaCasesPage = () => {
  const { data, error, isLoading, reload } = useSevaCases();
  return (
    <PageShell title="My Seva cases" back={{ to: USER_PATHS.seva, label: 'Seva Healthcare' }}>
      {error && !data ? <ErrorState error={error} onRetry={reload} /> : isLoading || !data ? <LoadingState label="Loading cases…" /> : data.length === 0 ? (
        <div className="py-12 text-center rounded-2xl bg-surface-container-lowest border border-surface-container">
          <p className="text-[15px] font-semibold">No applications yet</p>
          <Link to={USER_PATHS.seva} className="inline-flex mt-3 h-10 px-5 items-center rounded-xl bg-primary text-on-primary text-sm font-semibold">See programmes</Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((c) => (
            <li key={c.id}><Link to={sevaCasePath(c.id)} className="block rounded-2xl border border-surface-container bg-surface-container-lowest p-4">
              <div className="flex justify-between gap-2"><p className="text-[15px] font-bold break-words min-w-0">{c.programName}</p><span className="text-[12px] font-semibold shrink-0">{statusLabel('seva', c.status)}</span></div>
              <p className="text-[12px] text-on-surface-variant">{c.id} · For {c.patient.name} · {new Date(c.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
              {c.status === 'documents_needed' && <p className="text-[12px] font-semibold text-error mt-1">Action needed: upload a document</p>}
            </Link></li>
          ))}
        </ul>
      )}
    </PageShell>
  );
};
