import React from 'react';
import { useDoctor } from '../context/DoctorContext';
import { fmtDate, inr, iso, addDays } from '../utils/time';
import { Badge, Card, Empty, Icon, Notice, PageHead } from '../components/ui';

const CUT = 0.12;

export const EarningsPage = () => {
  const { appointments } = useDoctor();
  const done = appointments.filter((a) => a.status === 'completed');
  const paid = done.filter((a) => !a.sponsored);
  const sponsored = done.filter((a) => a.sponsored);
  const settledBefore = iso(addDays(new Date(), -7));
  const rows = paid.map((a) => ({ a, fee: a.fee, cut: Math.round(a.fee * CUT), net: a.fee - Math.round(a.fee * CUT), settled: a.date <= settledBefore })).sort((x, y) => y.a.date.localeCompare(x.a.date));
  const sum = (k, f = () => true) => rows.filter(f).reduce((s, r) => s + r[k], 0);

  return (
    <div className="max-w-3xl">
      <PageHead title="Earnings" sub="Paid consultations only. Sponsored consultations are listed separately." />
      <div className="mb-4"><Notice tone="indigo" icon="science" title="Sample figures">Platform fee is shown as a 12% placeholder. Real settlement rules come with the payments module.</Notice></div>
      <div className="grid grid-cols-3 gap-2.5">
        {[['Gross earnings', sum('fee')], ['Net payable', sum('net')], ['Pending settlement', sum('net', (r) => !r.settled)]].map(([l, v]) => (
          <div key={l} className="rounded-lg bg-white border border-[#cfd8e3] p-3 min-w-0"><p className="text-[12px] text-slate-500 truncate">{l}</p><p className="text-[18px] lg:text-[22px] font-bold text-slate-900 mt-1 truncate">{inr(v)}</p></div>
        ))}
      </div>

      <h2 className="mt-6 mb-2 text-[14px] font-semibold text-slate-800">Paid consultations</h2>
      {rows.length === 0 ? <Card><Empty icon="payments" title="No paid consultations yet" /></Card> : (
        <Card pad={false}>
          <ul className="divide-y divide-slate-100">
            {rows.map(({ a, fee, cut, net, settled }) => (
              <li key={a.id} className="p-3.5 flex items-center gap-3">
                <span className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"><Icon name="receipt_long" className="text-[22px]" /></span>
                <div className="min-w-0 flex-1"><p className="text-[13.5px] font-bold text-slate-900 truncate">{a.patient.name}</p><p className="text-[11.5px] text-slate-500">{fmtDate(a.date)} · Fee {inr(fee)} − fee {inr(cut)}</p></div>
                <div className="text-right shrink-0"><p className="text-[14px] font-bold text-slate-900">{inr(net)}</p><Badge tone={settled ? 'green' : 'amber'}>{settled ? 'Settled' : 'Pending'}</Badge></div>
              </li>))}
          </ul>
        </Card>
      )}

      <h2 className="mt-6 mb-2 text-[14px] font-semibold text-slate-800 flex items-center gap-2">Sponsored consultations <Badge tone="violet" icon="volunteer_activism">Not in totals</Badge></h2>
      {sponsored.length === 0 ? <Card><p className="text-[12.5px] text-slate-500">No sponsored consultations completed yet.</p></Card> : (
        <Card pad={false}><ul className="divide-y divide-slate-100">{sponsored.map((a) => (
          <li key={a.id} className="p-3.5 flex items-center gap-3"><span className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"><Icon name="volunteer_activism" className="text-[22px]" /></span>
            <div className="min-w-0 flex-1"><p className="text-[13.5px] font-bold text-slate-900 truncate">{a.patient.name}</p><p className="text-[11.5px] text-slate-500">{fmtDate(a.date)} · funded by a sponsor programme</p></div><Badge tone="violet">Free for patient</Badge></li>))}</ul>
          <p className="text-[11.5px] text-slate-400 px-3.5 pb-3">Sponsor payments are tracked separately from your earnings.</p></Card>
      )}
    </div>
  );
};
