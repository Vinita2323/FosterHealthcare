import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useLabBooking } from '../../hooks/queries';
import { errorMessage, labsApi, paymentsApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { statusLabel } from '../../constants/statuses';
import { DEMO_STEP_SECONDS } from '../../constants/config';
import { USER_PATHS, checkoutPath, receiptPath, recordPath } from '../../paths';
import { inr } from '../../utils/orders';

const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const FINAL = ['report_ready', 'cancelled'];

export const LabBookingDetailPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: b, error, isLoading, reload } = useLabBooking(bookingId);
  const [panel, setPanel] = useState(false);
  const [terms, setTerms] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => { reload(); }, [bookingId]); // eslint-disable-line react-hooks/exhaustive-deps
  // The demo lab moves the booking forward on a timer, so keep checking until it is finished.
  useEffect(() => {
    if (!b || FINAL.includes(b.status) || !b.paymentId) return undefined;
    const t = setInterval(reload, 5000);
    return () => clearInterval(t);
  }, [b?.status, b?.paymentId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!panel) return;
    labsApi.cancelPreview(bookingId).then(setTerms).catch((e) => setProblem(errorMessage(e)));
  }, [panel, bookingId]);

  if (error && !b) return <PageShell title="Lab booking" back={{ to: USER_PATHS.bookings, label: 'My bookings' }}><ErrorState error={error} onRetry={reload} title="We couldn't find this booking" /></PageShell>;
  if (isLoading || !b) return <LoadingState label="Loading booking…" />;

  const payNow = async () => {
    setBusy(true);
    try {
      const p = await paymentsApi.createOrder({ purpose: 'lab', refId: b.id });
      navigate(checkoutPath(p.id));
    } catch (e) { setProblem(errorMessage(e)); setBusy(false); }
  };
  const cancel = async () => {
    setBusy(true);
    setProblem('');
    try {
      await labsApi.cancel(b.id, reason.trim());
      refreshBookingData(user.id);
      await reload();
      setPanel(false);
    } catch (e) { setProblem(errorMessage(e)); } finally { setBusy(false); }
  };

  const paid = b.paymentStatus === 'success';
  return (
    <PageShell title="Lab booking" back={{ to: USER_PATHS.bookings, label: 'My bookings' }}>
      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0"><p className="text-[16px] font-bold break-words">{b.testTitle}</p><p className="text-[12px] text-on-surface-variant font-mono">{b.bookingId}</p></div>
          <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[12px] font-semibold shrink-0">{statusLabel('lab', b.status)}</span>
        </div>
        <ul className="mt-3 flex flex-col gap-1">{b.items.map((i) => <li key={i.id} className="flex justify-between text-[14px]"><span>{i.name}</span><span>{inr(i.price)}</span></li>)}</ul>
        <div className="flex justify-between font-bold text-[15px] mt-2 pt-2 border-t border-surface-container"><span>Total</span><span>{inr(b.price)}</span></div>
        <dl className="grid grid-cols-[110px_1fr] gap-y-2 mt-3 text-[14px]">
          <dt className="text-on-surface-variant text-[13px]">Patient</dt><dd>{b.patient.name}</dd>
          <dt className="text-on-surface-variant text-[13px]">When</dt><dd>{b.date ? `${b.date} · ${b.slot}` : b.slot}</dd>
          <dt className="text-on-surface-variant text-[13px]">How</dt><dd>{b.mode === 'home' ? `Home collection – ${b.address ?? ''}` : `Branch visit – ${b.branch?.name ?? ''}${b.branch ? `, ${b.branch.address}` : ''}`}</dd>
          {b.instructions && <><dt className="text-on-surface-variant text-[13px]">Instructions</dt><dd>{b.instructions}</dd></>}
          <dt className="text-on-surface-variant text-[13px]">Lab</dt><dd>{b.provider?.name ?? 'Sample lab'} · {b.provider?.verificationStatus === 'verified' ? 'Verified' : 'Not verified (sample)'}</dd>
          {b.mode === 'home' && <><dt className="text-on-surface-variant text-[13px]">Collector</dt><dd>{b.collector ? <>{b.collector.name} · {b.collector.phoneMasked}</> : 'Shown once a collector is assigned'}</dd></>}
          {b.sampleCollectedAt && <><dt className="text-on-surface-variant text-[13px]">Sample taken</dt><dd>{when(b.sampleCollectedAt)}</dd></>}
          <dt className="text-on-surface-variant text-[13px]">Payment</dt>
          <dd>{paid ? 'Paid' : b.paymentStatus ? statusLabel('payment', b.paymentStatus) : 'Not paid yet'}{b.paymentId && <Link to={receiptPath(b.paymentId)} className="block text-[12px] font-semibold text-primary hover:underline">View receipt</Link>}</dd>
          {b.refund && <><dt className="text-on-surface-variant text-[13px]">Refund</dt><dd>{inr(b.refund.amount)} · {statusLabel('payment', b.refund.status)}</dd></>}
        </dl>
      </Card>

      <div className="flex flex-col gap-2 mt-3">
        {!paid && b.status !== 'cancelled' && <PrimaryButton onClick={payNow} loading={busy} loadingText="Opening…">Pay {inr(b.price)} to confirm</PrimaryButton>}
        {b.reportRecordId && <Link to={recordPath(b.reportRecordId)} className="h-12 rounded-xl bg-primary text-on-primary text-[15px] font-semibold flex items-center justify-center gap-2 hover:bg-[#005a54]"><span className="material-symbols-outlined">description</span>View report</Link>}
        {['booked', 'collector_assigned'].includes(b.status) && !b.legacy && <PrimaryButton variant="secondary" onClick={() => { setPanel(!panel); setProblem(''); }}>Cancel booking</PrimaryButton>}
      </div>

      {panel && (
        <Card title="Cancel this booking" className="mt-3">
          {!terms ? <LoadingState label="Checking refund…" /> : (
            <>
              <div className="rounded-xl bg-surface-container-low p-3 text-[13px] mb-3">
                <p className="font-semibold">{terms.paid ? `Refund: ${inr(terms.refundAmount)}` : 'No refund needed'}</p>
                <p className="text-on-surface-variant mt-0.5">{terms.rule}</p>
              </div>
              <label htmlFor="lab-cancel" className="text-[13px] font-semibold text-on-surface-variant">Reason for cancelling</label>
              <textarea id="lab-cancel" rows={2} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-outline-variant bg-white p-3 text-[14px]" />
              <div className="flex gap-2 mt-3"><PrimaryButton variant="secondary" onClick={() => setPanel(false)}>Keep booking</PrimaryButton><PrimaryButton className="flex-1" variant="danger" disabled={reason.trim().length < 3} loading={busy} loadingText="Cancelling…" onClick={cancel}>Cancel booking</PrimaryButton></div>
            </>
          )}
        </Card>
      )}

      <Card title="Status history" className="mt-3">
        <ol className="flex flex-col gap-3">
          {b.timeline.map((e, i) => (
            <li key={i} className="flex gap-3">
              <span className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${i === b.timeline.length - 1 ? 'bg-primary' : 'bg-outline-variant'}`} />
              <div className="min-w-0"><p className="text-[14px] font-semibold">{statusLabel('lab', e.status)}</p><p className="text-[12px] text-on-surface-variant break-words">{e.note}</p><p className="text-[11px] text-outline">{when(e.at)}</p></div>
            </li>
          ))}
        </ol>
        {b.paymentId && !FINAL.includes(b.status) && <p className="text-[11px] text-on-surface-variant mt-3">Demo: this booking moves to its next status about every {DEMO_STEP_SECONDS} seconds.</p>}
      </Card>
    </PageShell>
  );
};
