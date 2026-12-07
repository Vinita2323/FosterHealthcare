import React from 'react';
import { Link } from 'react-router';
import { usePayments } from '../../hooks/queries';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { statusLabel } from '../../constants/statuses';
import { USER_PATHS, checkoutPath, receiptPath, refPath } from '../../paths';
import { inr } from '../../utils/orders';

const tone = (s) => (s === 'success' ? 'bg-primary-fixed text-on-primary-fixed' : s === 'pending' ? 'bg-[#fff4d6] text-[#6b4e00]' : s === 'failed' ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-surface-container text-on-surface-variant');

export const PaymentsPage = () => {
  const { data, error, isLoading, reload } = usePayments();
  return (
    <PageShell title="Payments" subtitle="Test payments for consultations, lab tests and medicines" back={{ to: USER_PATHS.profile, label: 'Profile' }}>
      <p className="text-[12px] text-on-surface-variant mb-3">These are test payments. No real money has been charged.</p>
      {error && !data ? <ErrorState error={error} onRetry={reload} title="Couldn't load payments" />
        : isLoading ? <LoadingState label="Loading payments…" />
          : data.length === 0 ? (
            <div className="py-12 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
              <span className="material-symbols-outlined text-[36px] text-outline">receipt_long</span>
              <p className="text-[15px] font-semibold mt-2">No payments yet</p>
              <Link to={USER_PATHS.doctors} className="inline-flex mt-3 h-10 px-5 items-center rounded-xl bg-primary text-on-primary text-sm font-semibold">Find a doctor</Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.map((p) => (
                <li key={p.id} className="bg-surface-container-lowest rounded-2xl border border-surface-container p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold truncate">{p.title}</p>
                      <p className="text-[12px] text-on-surface-variant">{p.patientName} · {new Date(p.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                      {p.reference && <p className="text-[11px] font-mono text-outline">Ref {p.reference}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[15px] font-bold">{inr(p.amount)}</p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${tone(p.status)}`}>{statusLabel('payment', p.status)}</span>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-3 text-[13px] font-semibold">
                    {p.status === 'success' || p.refund ? <Link to={receiptPath(p.id)} className="text-primary hover:underline">Receipt</Link> : null}
                    {p.status === 'pending' && p.outcome !== 'pending' && <Link to={checkoutPath(p.id)} className="text-primary hover:underline">Continue payment</Link>}
                    <Link to={refPath(p.purpose, p.refId)} className="text-primary hover:underline">View details</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
    </PageShell>
  );
};
