import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useAppointment, usePrescriptions } from '../../hooks/queries';
import { useNow } from '../../hooks/useCountdown';
import { appointmentsApi, errorMessage, paymentsApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { DoctorAvatar } from '../../components/doctors/DoctorParts';
import { SlotPicker } from '../../components/doctors/SlotPicker';
import { statusLabel } from '../../constants/statuses';
import { CONSULT_MODES, REFUND_POLICY } from '../../constants/config';
import { USER_PATHS, checkoutPath, consultationPath, bookDoctorPath, doctorPath, receiptPath, recordPath } from '../../paths';
import { canJoin, modeLabel, timeUntil } from '../../utils/appointments';
import { formatSlot } from '../../utils/slots';
import { inr } from '../../utils/orders';

const Row = ({ label, children }) => (
  <>
    <dt className="text-on-surface-variant text-[13px]">{label}</dt>
    <dd className="text-[14px] text-on-surface min-w-0 break-words">{children}</dd>
  </>
);

const statusTone = (s) =>
  s === 'confirmed' || s === 'rescheduled' || s === 'completed' ? 'bg-primary-fixed text-on-primary-fixed'
    : s === 'pending_payment' || s === 'in_progress' ? 'bg-[#fff4d6] text-[#6b4e00]'
      : 'bg-[#ffdad6] text-[#93000a]';

export const BookingDetailPage = () => {
  const { appointmentId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: apt, error, isLoading, reload } = useAppointment(appointmentId);
  const { data: prescriptions = [] } = usePrescriptions(appointmentId);
  const now = useNow(20000);
  const [panel, setPanel] = useState(null); // 'reschedule' | 'cancel'
  const [slot, setSlot] = useState(null);
  const [reason, setReason] = useState('');
  const [terms, setTerms] = useState(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => { reload(); }, [appointmentId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (panel !== 'cancel') return;
    appointmentsApi.cancelPreview(appointmentId).then(setTerms).catch((e) => setProblem(errorMessage(e)));
  }, [panel, appointmentId]);

  if (error && !apt) return <PageShell title="Booking" back={{ to: USER_PATHS.bookings, label: 'My bookings' }}><ErrorState error={error} onRetry={reload} title="We couldn't find this booking" /></PageShell>;
  if (isLoading || !apt) return <LoadingState label="Loading booking…" />;

  const act = async (fn) => {
    setBusy(true);
    setProblem('');
    try {
      await fn();
      refreshBookingData(user.id);
      await reload();
      setPanel(null);
      setSlot(null);
      setReason('');
    } catch (e) {
      setProblem(e?.code === 'slot_taken' ? 'This slot was just taken — please choose another.' : errorMessage(e));
      if (e?.code === 'slot_taken') setSlot(null);
    } finally {
      setBusy(false);
    }
  };

  const payNow = async () => {
    setBusy(true);
    try {
      const pay = await paymentsApi.createOrder({ purpose: 'appointment', refId: apt.id });
      navigate(checkoutPath(pay.id));
    } catch (e) {
      setProblem(e?.code === 'hold_expired' ? 'This slot was just taken — please choose another. No money was charged.' : errorMessage(e));
      refreshBookingData(user.id);
      setBusy(false);
    }
  };

  const joinable = canJoin(apt, now);
  const active = ['confirmed', 'rescheduled'].includes(apt.status);
  const remote = apt.mode !== 'clinic';
  const rx = prescriptions[0];

  return (
    <PageShell title="Booking details" back={{ to: USER_PATHS.bookings, label: 'My bookings' }}>
      {state?.justBooked && apt.status === 'confirmed' && (
        <div role="status" className="rounded-2xl bg-primary-fixed text-on-primary-fixed p-4 mb-3 flex gap-3">
          <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
          <div>
            <p className="text-[16px] font-bold">Your appointment is confirmed</p>
            <p className="text-[13px]">Booking ID <strong>{apt.bookingId}</strong>. We will remind you 24 hours and 1 hour before.</p>
          </div>
        </div>
      )}
      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}

      <Card>
        <div className="flex gap-3">
          <DoctorAvatar doctor={apt.doctor} size={56} />
          <div className="min-w-0 flex-1">
            <Link to={doctorPath(apt.doctorId)} className="text-[16px] font-bold text-on-surface hover:underline block truncate">{apt.doctor.name}</Link>
            <p className="text-[13px] text-on-surface-variant truncate">{apt.doctor.specialty} · {apt.doctor.hospital}</p>
            <span className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${statusTone(apt.status)}`}>{statusLabel('appointment', apt.status)}</span>
          </div>
        </div>
        <dl className="grid grid-cols-[110px_1fr] gap-y-2 mt-4 pt-4 border-t border-surface-container">
          <Row label="Booking ID"><span className="font-mono font-semibold">{apt.bookingId}</span></Row>
          <Row label="When">{formatSlot(apt.date, apt.time)} ({apt.durationMinutes} min){active && <span className="block text-[12px] text-primary font-semibold">{timeUntil(apt, now)}</span>}</Row>
          <Row label="Type">{modeLabel(apt.mode)}</Row>
          <Row label="Patient">{apt.patient.name}</Row>
          <Row label="Reason">{apt.reason}{apt.symptoms?.length ? ` (${apt.symptoms.join(', ')})` : ''}</Row>
          <Row label="Payment">
            {apt.sponsored ? `Free – sponsored by ${apt.sponsored}` : `${inr(apt.fee)} · ${apt.paymentStatus ? statusLabel('payment', apt.paymentStatus) : 'Not paid yet'}`}
            {apt.paymentId && <Link to={receiptPath(apt.paymentId)} className="block text-[12px] font-semibold text-primary hover:underline">View receipt</Link>}
          </Row>
          {apt.cancelReason && <Row label="Cancelled because">{apt.cancelReason}</Row>}
          {apt.refund && <Row label="Refund">{inr(apt.refund.amount)} · {statusLabel('payment', apt.refund.status)}</Row>}
        </dl>
      </Card>

      {/* Actions */}
      <div className="flex flex-col gap-2 mt-3">
        {apt.status === 'pending_payment' && <PrimaryButton onClick={payNow} loading={busy} loadingText="Opening…">Pay {inr(apt.fee)} to confirm</PrimaryButton>}
        {remote && (active || apt.status === 'in_progress') && (
          joinable ? (
            <Link to={consultationPath(apt.id)} className="h-12 rounded-xl bg-primary text-on-primary text-[15px] font-semibold flex items-center justify-center gap-2 hover:bg-[#005a54]">
              <span className="material-symbols-outlined">{CONSULT_MODES[apt.mode].icon}</span>Join consultation
            </Link>
          ) : (
            <button type="button" disabled className="h-12 rounded-xl bg-surface-container text-on-surface-variant text-[14px] font-semibold">
              Join opens 10 minutes before the start
            </button>
          )
        )}
        {active && apt.status !== 'in_progress' && (
          <div className="grid grid-cols-2 gap-2">
            <PrimaryButton variant="secondary" onClick={() => { setPanel(panel === 'reschedule' ? null : 'reschedule'); setProblem(''); }}>Reschedule</PrimaryButton>
            <PrimaryButton variant="secondary" onClick={() => { setPanel(panel === 'cancel' ? null : 'cancel'); setProblem(''); }}>Cancel</PrimaryButton>
          </div>
        )}
        {apt.status === 'pending_payment' && <PrimaryButton variant="secondary" onClick={() => { setPanel('cancel'); setProblem(''); }}>Cancel this booking</PrimaryButton>}
      </div>

      {panel === 'reschedule' && (
        <Card title="Choose a new time" className="mt-3">
          <SlotPicker doctorId={apt.doctorId} value={slot} onChange={setSlot} days={14} ignore={{ date: apt.date, time: apt.time }} />
          <div className="flex gap-2 mt-3">
            <PrimaryButton variant="secondary" onClick={() => setPanel(null)}>Keep current time</PrimaryButton>
            <PrimaryButton className="flex-1" disabled={!(slot?.date && slot?.time)} loading={busy} loadingText="Moving…" onClick={() => act(() => appointmentsApi.reschedule(apt.id, slot))}>
              Confirm new time
            </PrimaryButton>
          </div>
        </Card>
      )}

      {panel === 'cancel' && (
        <Card title="Cancel this appointment" className="mt-3">
          {!terms ? <LoadingState label="Checking refund…" /> : (
            <>
              <div className="rounded-xl bg-surface-container-low p-3 text-[13px] mb-3">
                <p className="font-semibold text-on-surface">{terms.paid ? `Refund: ${inr(terms.refundAmount)} (${terms.percent}%)` : 'No refund needed'}</p>
                <p className="text-on-surface-variant mt-0.5">{terms.rule}</p>
                <ul className="list-disc pl-4 mt-2 text-on-surface-variant">{REFUND_POLICY.map((r) => <li key={r.label}>{r.label}</li>)}</ul>
              </div>
              <label htmlFor="cancel-reason" className="text-[13px] font-semibold text-on-surface-variant">Reason for cancelling</label>
              <textarea id="cancel-reason" rows={2} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-outline-variant bg-white p-3 text-[14px]" />
              <div className="flex gap-2 mt-3">
                <PrimaryButton variant="secondary" onClick={() => setPanel(null)}>Keep appointment</PrimaryButton>
                <PrimaryButton className="flex-1" variant="danger" disabled={reason.trim().length < 3} loading={busy} loadingText="Cancelling…" onClick={() => act(() => appointmentsApi.cancel(apt.id, reason.trim()))}>
                  Cancel appointment
                </PrimaryButton>
              </div>
            </>
          )}
        </Card>
      )}

      {apt.status === 'completed' && (
        <Card title="Prescription" className="mt-3">
          {rx ? (
            <div className="text-[14px]">
              {rx.isSampleData && <p className="text-[12px] text-on-surface-variant mb-2">Sample prescription generated by the demo consultation – not medical advice.</p>}
              <p className="text-on-surface-variant">{rx.summary}</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {rx.medicines.map((m) => <li key={m.name} className="rounded-lg bg-surface-container-low px-3 py-2"><strong>{m.name}</strong> · {m.dosage} · {m.duration}</li>)}
              </ul>
              <p className="mt-2">{rx.advice}</p>
              <p className="text-on-surface-variant mt-1">{rx.followUp}</p>
              <Link to={`${bookDoctorPath(apt.doctorId)}?member=${encodeURIComponent(apt.memberId)}&mode=${encodeURIComponent(apt.mode)}`} className="inline-flex mt-3 mr-2 h-10 px-4 items-center rounded-xl bg-primary text-on-primary text-[13px] font-semibold">Book a follow-up</Link>
              <Link to={recordPath(rx.id)} className="inline-flex mt-3 h-10 px-4 items-center rounded-xl bg-surface-container text-[13px] font-semibold">Open in health records</Link>
            </div>
          ) : <p className="text-[13px] text-on-surface-variant">No prescription was shared for this consultation.</p>}
        </Card>
      )}

      <Card title="Status history" className="mt-3">
        <ol className="flex flex-col gap-3">
          {apt.timeline.map((e, i) => (
            <li key={i} className="flex gap-3">
              <span className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${i === apt.timeline.length - 1 ? 'bg-primary' : 'bg-outline-variant'}`} />
              <div className="min-w-0">
                <p className="text-[14px] font-semibold">{statusLabel('appointment', e.status)}</p>
                <p className="text-[12px] text-on-surface-variant break-words">{e.note}</p>
                <p className="text-[11px] text-outline">{new Date(e.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </PageShell>
  );
};
