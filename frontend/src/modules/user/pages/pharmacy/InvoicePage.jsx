import React from 'react';
import { useParams } from 'react-router';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useAuth } from '../../context/contexts';
import { ordersApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { orderPath } from '../../paths';
import { inr } from '../../utils/orders';

export const InvoicePage = () => {
  const { orderId } = useParams();
  const { user } = useAuth();
  const { data: inv, error, isLoading, reload } = useApiQuery(`user:${user.id}:invoice:${orderId}`, () => ordersApi.invoice(orderId));
  const back = { to: orderPath(orderId), label: 'Order' };
  if (error && !inv) return <PageShell title="Invoice" back={back}><ErrorState error={error} onRetry={reload} title="No invoice yet" /></PageShell>;
  if (isLoading || !inv) return <LoadingState label="Loading invoice…" />;

  return (
    <PageShell title="Invoice" back={back}>
      <article id="invoice" className="bg-white rounded-2xl border border-surface-container p-5 print:border-0 print:p-0">
        <div className="flex justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-[18px] font-bold">{inv.seller?.name ?? 'Pharmacy'}</h2>
            <p className="text-[12px] text-on-surface-variant">{inv.seller?.verificationStatus === 'verified' ? 'Verified pharmacy' : 'Sample pharmacy – not verified'}</p>
          </div>
          <div className="text-right text-[13px]">
            <p className="font-bold">{inv.invoiceNo}</p>
            <p className="text-on-surface-variant">{new Date(inv.date).toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
            <p className="text-on-surface-variant">Order {inv.orderId}</p>
          </div>
        </div>
        <p className="text-[13px] mt-3"><span className="text-on-surface-variant">Patient: </span>{inv.patient?.name ?? '—'}</p>
        <p className="text-[13px]"><span className="text-on-surface-variant">{inv.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'}: </span>{inv.fulfilment === 'pickup' ? inv.seller?.name : inv.address}</p>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-[13px] min-w-[460px]">
            <thead><tr className="text-left text-on-surface-variant border-b border-surface-container">
              <th className="py-1.5 font-semibold">Item</th><th className="font-semibold text-right">Qty</th><th className="font-semibold text-right">Price</th><th className="font-semibold text-right">Discount</th><th className="font-semibold text-right">GST incl.</th><th className="font-semibold text-right">Amount</th>
            </tr></thead>
            <tbody>
              {inv.lines.map((l, i) => (
                <tr key={i} className="border-b border-surface-container align-top">
                  <td className="py-1.5 pr-2">{l.name}<span className="block text-[11px] text-on-surface-variant">{l.pack}</span></td>
                  <td className="text-right">{l.qty}</td><td className="text-right">{inr(l.price)}</td><td className="text-right">{l.discount ? `−${inr(l.discount)}` : '—'}</td><td className="text-right">{inr(l.taxAmount)} ({l.taxPercent}%)</td><td className="text-right font-semibold">{inr(l.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="grid grid-cols-[1fr_auto] gap-y-1 mt-3 text-[14px] max-w-xs ml-auto">
          <dt>Items</dt><dd>{inr(inv.subtotal)}</dd>
          <dt>Delivery</dt><dd>{inv.deliveryFee ? inr(inv.deliveryFee) : 'Free'}</dd>
          <dt className="text-on-surface-variant text-[12px]">Discount already applied</dt><dd className="text-on-surface-variant text-[12px]">{inr(inv.discount)}</dd>
          <dt className="text-on-surface-variant text-[12px]">GST included</dt><dd className="text-on-surface-variant text-[12px]">{inr(inv.taxIncluded)}</dd>
          <dt className="font-bold text-[16px] pt-1">Total</dt><dd className="font-bold text-[16px] pt-1">{inr(inv.total)}</dd>
        </dl>

        <p className="text-[13px] mt-4"><span className="text-on-surface-variant">Payment: </span>{inv.payment.method} · ref <span className="font-mono">{inv.payment.reference ?? '—'}</span> · {inv.payment.status}</p>
        <p className="text-[11px] text-on-surface-variant mt-2">{inv.note}</p>
      </article>
      <button type="button" onClick={() => window.print()} className="print:hidden mt-3 h-11 w-full rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2">
        <span className="material-symbols-outlined text-[18px]">print</span>Print invoice
      </button>
    </PageShell>
  );
};
