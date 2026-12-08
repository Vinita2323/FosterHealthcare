import React from 'react';
import { useParams } from 'react-router';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useAuth } from '../../context/contexts';
import { ordersApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { PageShell } from '../../components/common/PageShell';
import { orderPath } from '../../paths';
import { inr } from '../../utils/orders';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Saves the invoice as a standalone HTML file that opens anywhere and prints cleanly to PDF. */
const downloadInvoice = (inv) => {
  const rows = inv.lines.map((l) => `<tr><td>${esc(l.name)}<br><small>${esc(l.pack)}</small></td><td class="r">${esc(l.qty)}</td><td class="r">${inr(l.price)}</td><td class="r">${l.discount ? `-${inr(l.discount)}` : '—'}</td><td class="r">${inr(l.taxAmount)} (${esc(l.taxPercent)}%)</td><td class="r"><b>${inr(l.lineTotal)}</b></td></tr>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invoice ${esc(inv.invoiceNo)}</title>
<style>body{font-family:Arial,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#111;font-size:14px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:6px 4px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}.r{text-align:right}small{color:#666}.tot{margin-left:auto;width:260px;margin-top:12px}.tot div{display:flex;justify-content:space-between;padding:2px 0}.big{font-size:17px;font-weight:bold}</style></head><body>
<h2>${esc(inv.seller?.name ?? 'Pharmacy')}</h2>
<p><b>${esc(inv.invoiceNo)}</b> · ${esc(new Date(inv.date).toLocaleDateString('en-IN', { dateStyle: 'long' }))} · Order ${esc(inv.orderId)}</p>
<p>Patient: ${esc(inv.patient?.name ?? '—')}<br>${inv.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'}: ${esc(inv.fulfilment === 'pickup' ? inv.seller?.name : inv.address)}</p>
<table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Discount</th><th class="r">GST incl.</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<div class="tot"><div><span>Items</span><span>${inr(inv.subtotal)}</span></div><div><span>Delivery</span><span>${inv.deliveryFee ? inr(inv.deliveryFee) : 'Free'}</span></div><div><small>Discount already applied</small><small>${inr(inv.discount)}</small></div><div><small>GST included</small><small>${inr(inv.taxIncluded)}</small></div><div class="big"><span>Total</span><span>${inr(inv.total)}</span></div></div>
<p>Payment: ${esc(inv.payment.method)} · ref ${esc(inv.payment.reference ?? '—')} · ${esc(inv.payment.status)}</p><p><small>${esc(inv.note)}</small></p></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${inv.invoiceNo || 'invoice'}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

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
            <h2 className="text-[18px] font-bold break-words">{inv.seller?.name ?? 'Pharmacy'}</h2>
            <p className="text-[12px] text-on-surface-variant">{inv.seller?.verificationStatus === 'verified' ? 'Verified pharmacy' : 'Sample pharmacy – not verified'}</p>
          </div>
          <div className="sm:text-right text-[13px] min-w-0 break-words">
            <p className="font-bold">{inv.invoiceNo}</p>
            <p className="text-on-surface-variant">{new Date(inv.date).toLocaleDateString('en-IN', { dateStyle: 'long' })}</p>
            <p className="text-on-surface-variant">Order {inv.orderId}</p>
          </div>
        </div>
        <p className="text-[13px] mt-3"><span className="text-on-surface-variant">Patient: </span>{inv.patient?.name ?? '—'}</p>
        <p className="text-[13px]"><span className="text-on-surface-variant">{inv.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'}: </span>{inv.fulfilment === 'pickup' ? inv.seller?.name : inv.address}</p>

        <ul className="sm:hidden mt-4 divide-y divide-surface-container border-t border-surface-container text-[13px]">
          {inv.lines.map((l, i) => (
            <li key={i} className="py-2.5">
              <div className="flex justify-between gap-3">
                <p className="font-semibold min-w-0 break-words">{l.name}<span className="block text-[11px] font-normal text-on-surface-variant">{l.pack}</span></p>
                <p className="font-bold shrink-0">{inr(l.lineTotal)}</p>
              </div>
              <p className="text-[12px] text-on-surface-variant mt-1">{l.qty} × {inr(l.price)}{l.discount ? ` · Discount −${inr(l.discount)}` : ''} · GST {inr(l.taxAmount)} ({l.taxPercent}%)</p>
            </li>
          ))}
        </ul>

        <div className="hidden sm:block overflow-x-auto mt-4">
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

        <p className="text-[13px] mt-4 break-words"><span className="text-on-surface-variant">Payment: </span>{inv.payment.method} · ref <span className="font-mono">{inv.payment.reference ?? '—'}</span> · {inv.payment.status}</p>
        <p className="text-[11px] text-on-surface-variant mt-2">{inv.note}</p>
      </article>
      <button type="button" onClick={() => downloadInvoice(inv)} className="print:hidden mt-3 h-11 w-full rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2">
        <span className="material-symbols-outlined text-[18px]">download</span>Download invoice
      </button>
      <button type="button" onClick={() => window.print()} className="print:hidden mt-2 h-11 w-full rounded-xl bg-surface-container text-on-surface text-sm font-semibold flex items-center justify-center gap-2">
        <span className="material-symbols-outlined text-[18px]">print</span>Print invoice
      </button>
    </PageShell>
  );
};
