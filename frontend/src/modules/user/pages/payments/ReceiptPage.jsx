import React from 'react';
import { useParams } from 'react-router';
import { usePayment } from '../../hooks/queries';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { statusLabel } from '../../constants/statuses';
import { USER_PATHS } from '../../paths';
import { inr } from '../../utils/orders';

export const ReceiptPage = () => {
  const { paymentId } = useParams();
  const { data: p, error, isLoading, reload } = usePayment(paymentId);
  if (error && !p) return <PageShell title="Receipt" back={{ to: USER_PATHS.payments, label: 'Payments' }}><ErrorState error={error} onRetry={reload} title="We couldn't find this receipt" /></PageShell>;
  if (isLoading || !p) return <LoadingState label="Loading receipt…" />;
  const paid = p.status === 'success' || p.refund;
  return (
    <PageShell title="Payment receipt" back={{ to: USER_PATHS.payments, label: 'Payments' }}>
      <article id="receipt" className="bg-white rounded-2xl border border-surface-container p-5 print:border-0 print:p-0">
        <h2 className="text-[18px] font-bold">Foster Healthcare – payment receipt</h2>
        <p className="text-[12px] text-on-surface-variant">Test payment – no real money was charged. This is not a tax invoice.</p>
        {!paid && <p role="alert" className="mt-3 text-[13px] font-semibold text-error">This payment was not completed, so no receipt applies.</p>}
        <dl className="grid grid-cols-[130px_1fr] gap-y-2 mt-4 text-[14px]">
          <dt className="text-on-surface-variant">Reference</dt><dd className="font-mono">{p.reference ?? '—'}</dd>
          <dt className="text-on-surface-variant">For</dt><dd>{p.title}</dd>
          <dt className="text-on-surface-variant">Patient</dt><dd>{p.patientName}</dd>
          <dt className="text-on-surface-variant">Method</dt><dd>{p.method}</dd>
          <dt className="text-on-surface-variant">Date</dt><dd>{new Date(p.paidAt ?? p.createdAt).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}</dd>
          <dt className="text-on-surface-variant">Status</dt><dd>{statusLabel('payment', p.status)}</dd>
          <dt className="text-on-surface-variant">Amount</dt><dd className="font-bold text-[18px]">{inr(p.amount)}</dd>
          {p.refund && <><dt className="text-on-surface-variant">Refund</dt><dd>{inr(p.refund.amount)} · {statusLabel('payment', p.refund.status)}</dd></>}
        </dl>
      </article>
      <button type="button" onClick={() => window.print()} className="print:hidden mt-3 h-11 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2">
        <span className="material-symbols-outlined text-[18px]">print</span>Print receipt
      </button>
    </PageShell>
  );
};
