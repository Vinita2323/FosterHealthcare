import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useAppointment, usePayment } from '../../hooks/queries';
import { useCountdown, mmss } from '../../hooks/useCountdown';
import { errorMessage, paymentsApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { doctorPath, refPath, USER_PATHS } from '../../paths';
import { inr } from '../../utils/orders';

/**
 * Test checkout. A real payment provider would be mounted here (see services/api paymentsApi).
 * This screen never asks for card numbers.
 */
export const CheckoutPage = () => {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const payment = usePayment(paymentId);
  const p = payment.data;
  const isAppointment = !p || p.purpose === 'appointment';
  const appointment = useAppointment(p && isAppointment ? p.refId : 'none');
  const apt = p && isAppointment ? appointment.data : null;
  const seconds = useCountdown(apt?.status === 'pending_payment' ? apt.holdExpiresAt : null);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');

  const done = () => navigate(refPath(p.purpose, p.refId), { replace: true, state: { justBooked: true } });

  // After choosing "Pending", keep checking until the test payment settles
  useEffect(() => {
    if (p?.status !== 'pending' || p?.outcome !== 'pending') return undefined;
    const t = setInterval(() => { payment.reload(); }, 2000);
    return () => clearInterval(t);
  }, [p?.status, p?.outcome]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (p?.status === 'success') {
      refreshBookingData(user.id);
      done();
    }
  }, [p?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (payment.error && !p) return <PageShell title="Payment"><ErrorState error={payment.error} onRetry={payment.reload} title="We couldn't find this payment" /></PageShell>;
  if (payment.isLoading || !p) return <LoadingState label="Loading payment…" />;

  const expired = apt && (apt.status !== 'pending_payment' || seconds === 0) && p.status !== 'success';
  const waiting = p.status === 'pending' && p.outcome === 'pending';

  const choose = async (outcome) => {
    setBusy(outcome);
    setMessage('');
    try {
      await paymentsApi.confirm(p.id, outcome);
      refreshBookingData(user.id);
      payment.reload();
    } catch (e) {
      refreshBookingData(user.id);
      setMessage(e?.code === 'hold_expired' ? 'This slot was just taken — please choose another. No money was charged.' : errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  const retry = async () => {
    setBusy('retry');
    try {
      const fresh = await paymentsApi.createOrder({ purpose: p.purpose ?? 'appointment', refId: p.refId });
      navigate(`${USER_PATHS.payments}/checkout/${fresh.id}`, { replace: true });
    } catch (e) {
      setMessage(e?.code === 'hold_expired' ? 'This slot was just taken — please choose another. No money was charged.' : errorMessage(e));
      refreshBookingData(user.id);
    } finally {
      setBusy('');
    }
  };

  if (expired) {
    return (
      <PageShell title="Slot no longer held" back={{ to: USER_PATHS.doctors, label: 'Doctors' }}>
        <Card>
          <div role="alert" className="flex flex-col items-center text-center gap-2 py-4">
            <span className="material-symbols-outlined text-[40px] text-error">timer_off</span>
            <p className="text-[16px] font-bold">This slot was just taken — please choose another</p>
            <p className="text-[13px] text-on-surface-variant">The 10-minute hold ended before payment finished. No money was charged.</p>
            <Link to={apt ? doctorPath(apt.doctorId) : USER_PATHS.doctors} className="mt-2 h-11 px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center">
              Choose another slot
            </Link>
          </div>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell title="Payment" subtitle="Test checkout">
      <div className="rounded-xl bg-[#fff4d6] border border-[#f0d58a] text-[#6b4e00] text-[13px] font-semibold px-3 py-2 mb-3 flex items-center gap-2">
        <span className="material-symbols-outlined text-[18px]">science</span>
        Test payment – no money will be charged
      </div>

      {seconds != null && (
        <div role="timer" aria-live="off" className={`mb-3 text-[13px] font-semibold flex items-center gap-1.5 ${seconds < 60 ? 'text-error' : 'text-on-surface-variant'}`}>
          <span className="material-symbols-outlined text-[18px]">timer</span>
          Your slot is held for {mmss(seconds)}
        </div>
      )}

      <Card title="Order summary">
        <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[14px]">
          <dt className="text-on-surface-variant">For</dt><dd>{p.title}</dd>
          <dt className="text-on-surface-variant">Patient</dt><dd>{p.patientName}</dd>
          {apt && <><dt className="text-on-surface-variant">When</dt><dd>{apt.scheduledTime}</dd></>}
          <dt className="text-on-surface-variant">Amount</dt><dd className="font-bold text-[18px]">{inr(p.amount)}</dd>
        </dl>
      </Card>

      <div className="mt-3 flex flex-col gap-3">
        {message && <FormAlert message={message} />}

        {p.status === 'failed' && (
          <Card>
            <div role="alert" className="flex flex-col gap-2">
              <p className="text-[15px] font-bold text-error flex items-center gap-1.5"><span className="material-symbols-outlined">error</span>Payment failed</p>
              <p className="text-[13px] text-on-surface-variant">{p.failureReason || 'The payment did not go through.'} Nothing was charged. {isAppointment ? 'Your slot is still held — you can try again.' : 'You can try again.'}</p>
              <PrimaryButton onClick={retry} loading={busy === 'retry'} loadingText="Starting…">Try payment again</PrimaryButton>
            </div>
          </Card>
        )}

        {waiting && (
          <Card>
            <div role="status" className="flex flex-col items-center text-center gap-2 py-2">
              <span className="material-symbols-outlined animate-spin text-primary text-[28px]">progress_activity</span>
              <p className="text-[15px] font-bold">Payment pending</p>
              <p className="text-[13px] text-on-surface-variant">We are waiting for the bank to confirm. Your booking is confirmed only after the payment succeeds. This page updates by itself.</p>
            </div>
          </Card>
        )}

        {p.status === 'pending' && !waiting && (
          <Card title="Choose a test result">
            <p className="text-[13px] text-on-surface-variant mb-3">This stand-in checkout lets you try each outcome. A real checkout would take payment here.</p>
            <div className="flex flex-col gap-2">
              <PrimaryButton onClick={() => choose('success')} loading={busy === 'success'} loadingText="Paying…">Simulate success</PrimaryButton>
              <PrimaryButton variant="secondary" onClick={() => choose('failure')} loading={busy === 'failure'} loadingText="Working…">Simulate failure</PrimaryButton>
              <PrimaryButton variant="secondary" onClick={() => choose('pending')} loading={busy === 'pending'} loadingText="Working…">Simulate pending</PrimaryButton>
            </div>
          </Card>
        )}
      </div>
    </PageShell>
  );
};
