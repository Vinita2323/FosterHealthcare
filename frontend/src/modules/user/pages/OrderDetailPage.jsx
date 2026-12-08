import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth, useCart, useUi } from '../context/contexts';
import { refreshBookingData, useOrder } from '../hooks/queries';
import { errorMessage, ordersApi, paymentsApi } from '../services/api';
import { ORDER_STATUS, PAYMENT_STATUS } from '../constants/statuses';
import { RETURN_WINDOW_DAYS } from '../constants/config';
import { USER_PATHS, checkoutPath, invoicePath, recordPath } from '../paths';
import { formatOrderDateTime, inr, isOrderActive, orderStatusClass, orderStatusLabel } from '../utils/orders';
import { ErrorState, LoadingState } from '../components/feedback/StatusViews';
import { FormAlert } from '../components/auth/FormField';

const CANCELLABLE = [ORDER_STATUS.PLACED, ORDER_STATUS.AWAITING_PRESCRIPTION_REVIEW, ORDER_STATUS.ACCEPTED_BY_PHARMACY, ORDER_STATUS.PACKED];

const Section = ({ title, children }) => (
  <section className="mt-4">
    <h2 className="text-[15px] font-bold text-on-surface mb-2">{title}</h2>
    <div className="bg-surface-container-lowest rounded-2xl border border-surface-container p-3.5 min-w-0 break-words">{children}</div>
  </section>
);

/** /user/orders/:orderId — status timeline, prescription review, substitutions, bill, cancel/return and invoice. */
export const OrderDetailPage = () => {
  const { orderId } = useParams();
  const { user } = useAuth();
  const { addItems } = useCart();
  const { showToast } = useUi();
  const navigate = useNavigate();
  const { data: order, error, isLoading, reload } = useOrder(orderId);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [reasonFor, setReasonFor] = useState(null); // 'cancel' | 'return'
  const [reason, setReason] = useState('');

  // The demo pharmacy moves the order along every few seconds, so keep it fresh while it is active.
  const watching = !!order && !order.legacy && isOrderActive(order) && order.paymentStatus === PAYMENT_STATUS.SUCCESS;
  useEffect(() => {
    if (!watching) return undefined;
    const t = setInterval(reload, 5000);
    return () => clearInterval(t);
  }, [watching, reload]);

  if (isLoading && !order) return <LoadingState label="Loading order…" />;

  if (error && !order && error.status !== 404) {
    return (
      <div className="px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-0">
        <ErrorState error={error} onRetry={reload} title="Couldn't load this order" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20 pb-36 lg:pb-20">
        <span className="material-symbols-outlined text-[36px] text-outline">search_off</span>
        <h1 className="text-xl font-bold text-on-surface mt-2">Order not found</h1>
        <p className="text-[13px] text-on-surface-variant mt-1">We couldn&apos;t find order {orderId}.</p>
        <Link to={USER_PATHS.orders} className="mt-5 h-10 px-5 inline-flex items-center rounded-xl bg-primary text-on-primary text-sm font-semibold">
          Back to my orders
        </Link>
      </div>
    );
  }

  const paid = order.paymentStatus === PAYMENT_STATUS.SUCCESS || !!order.paymentId;
  const unpaid = !paid && !order.legacy && order.status !== ORDER_STATUS.CANCELLED;
  const mrpTotal = order.items.reduce((s, i) => s + (i.mrp ?? i.price) * i.qty, 0);
  const isActive = isOrderActive(order);
  const canCancel = CANCELLABLE.includes(order.status) && !order.legacy;
  const canReturn = order.status === ORDER_STATUS.DELIVERED && !order.legacy;
  const proposal = order.proposal?.status === 'pending' ? order.proposal : null;
  const pickup = order.fulfilment === 'pickup';

  const run = async (name, fn) => {
    setBusy(name);
    setProblem('');
    try {
      await fn();
      refreshBookingData(user.id);
      await reload();
      return true;
    } catch (e) {
      setProblem(errorMessage(e));
      return false;
    } finally {
      setBusy('');
    }
  };

  const payNow = () => run('pay', async () => {
    const payment = await paymentsApi.createOrder({ purpose: 'order', refId: order.id });
    navigate(checkoutPath(payment.id));
  });
  const decide = (decision) => run(decision, async () => {
    await ordersApi.decideProposal(order.id, decision);
    showToast(decision === 'approve' ? 'Substitute approved' : 'Substitute declined', 'success');
  });
  const submitReason = async () => {
    const ok = await run(reasonFor, () => (reasonFor === 'cancel' ? ordersApi.cancel(order.id, reason) : ordersApi.requestReturn(order.id, reason)));
    if (ok) { setReasonFor(null); setReason(''); }
  };

  return (
    <div className="flex flex-col w-full min-w-0 overflow-x-hidden px-4 pt-4 pb-28 lg:overflow-visible lg:px-0 lg:pt-8 lg:pb-0 lg:max-w-3xl">
      <div className="hidden lg:block mb-6">
        <Link to={USER_PATHS.orders} className="text-[13px] font-semibold text-primary hover:underline flex items-center gap-1">
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          My orders
        </Link>
        <h1 className="text-[30px] leading-tight font-bold text-on-surface mt-2 break-words">Order {order.id}</h1>
      </div>

      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}

      {/* Status */}
      <section className="bg-surface-container-lowest rounded-2xl border border-surface-container p-3.5 flex items-start gap-3">
        <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isActive ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'}`}>
          <span className="material-symbols-outlined text-[22px]">{pickup ? 'storefront' : 'local_shipping'}</span>
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2 py-0.5 rounded-md text-[12px] font-semibold ${orderStatusClass(order.status)}`}>{orderStatusLabel(order.status)}</span>
            <span className="text-[12px] text-on-surface-variant">{inr(order.total)}</span>
          </div>
          <p className="text-[12px] text-on-surface-variant mt-1 break-words"><span className="lg:hidden">{order.id} · </span>Placed {formatOrderDateTime(order.placedAt)}</p>
          <p className="text-[12px] text-on-surface-variant break-words">{order.pharmacy?.name}{order.pharmacy?.verificationStatus === 'verified' ? ' · Verified' : ' · Not verified (sample pharmacy)'} · {pickup ? 'Pickup' : 'Home delivery'}</p>
          {order.patient?.name && <p className="text-[12px] text-on-surface-variant">For {order.patient.name}</p>}
        </div>
      </section>

      {unpaid && (
        <div role="status" className="mt-3 rounded-2xl bg-[#fff4d6] border border-[#f0d58a] p-3.5">
          <p className="text-[14px] font-semibold text-[#6b4a00]">Payment pending</p>
          <p className="text-[13px] text-[#6b4a00]">The pharmacy receives your order after payment. This is a test payment – no real money.</p>
          <button type="button" onClick={payNow} disabled={busy === 'pay'} className="mt-2 h-10 px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold disabled:opacity-60">{busy === 'pay' ? 'Please wait…' : `Pay ${inr(order.total)}`}</button>
        </div>
      )}

      {order.status === ORDER_STATUS.PRESCRIPTION_REJECTED && order.rejection && (
        <div role="alert" className="mt-3 rounded-2xl bg-error-container text-on-error-container p-3.5">
          <p className="text-[14px] font-bold">The pharmacist could not accept the prescription</p>
          <p className="text-[13px] mt-1">{order.rejection.reason}</p>
          <p className="text-[13px] mt-1">{order.rejection.nextSteps}</p>
          <div className="mt-2 flex gap-2 flex-wrap">
            <Link to={`${USER_PATHS.recordUpload}?category=prescription`} className="h-9 px-4 rounded-lg bg-white text-[13px] font-semibold text-on-surface flex items-center">Upload a new prescription</Link>
            <Link to={USER_PATHS.doctors} className="h-9 px-4 rounded-lg bg-white text-[13px] font-semibold text-on-surface flex items-center">Consult a doctor</Link>
          </div>
        </div>
      )}

      {proposal && (
        <div role="alert" className="mt-3 rounded-2xl border border-primary bg-primary/5 p-3.5">
          <p className="text-[14px] font-bold text-on-surface">The pharmacy suggests a substitute</p>
          <p className="text-[13px] mt-1 break-words"><span className="line-through text-on-surface-variant">{proposal.fromName} ({inr(proposal.oldPrice)})</span> → <strong>{proposal.toName}</strong> ({inr(proposal.newPrice)})</p>
          <p className="text-[12px] text-on-surface-variant mt-1">{proposal.note}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => decide('approve')} disabled={!!busy} className="h-10 rounded-xl bg-primary text-on-primary text-sm font-semibold disabled:opacity-60">{busy === 'approve' ? 'Please wait…' : 'Approve'}</button>
            <button type="button" onClick={() => decide('decline')} disabled={!!busy} className="h-10 rounded-xl bg-surface-container text-on-surface text-sm font-semibold disabled:opacity-60">{busy === 'decline' ? 'Please wait…' : 'Decline'}</button>
          </div>
        </div>
      )}

      {/* Timeline */}
      <Section title="Progress">
        <ol className="flex flex-col gap-3">
          {order.timeline.map((e, i) => {
            const last = i === order.timeline.length - 1;
            return (
              <li key={i} className="flex gap-3">
                <span className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${last ? 'bg-primary' : 'bg-outline-variant'}`} aria-hidden="true" />
                <div className="min-w-0">
                  <p className={`text-[13px] ${last ? 'font-bold' : 'font-medium'}`}>{orderStatusLabel(e.status)}</p>
                  {e.note && <p className="text-[12px] text-on-surface-variant">{e.note}</p>}
                  <p className="text-[11px] text-outline">{formatOrderDateTime(e.at)}</p>
                </div>
              </li>
            );
          })}
        </ol>
        {watching && <p className="text-[11px] text-on-surface-variant mt-3">Demo: the sample pharmacy updates this order about every 20 seconds.</p>}
      </Section>

      {/* Prescription */}
      {order.requiresRx && (
        <Section title="Prescription">
          <p className="text-[13px]">
            {order.status === ORDER_STATUS.PRESCRIPTION_REJECTED ? 'Rejected by the pharmacist.'
              : order.status === ORDER_STATUS.AWAITING_PRESCRIPTION_REVIEW || order.status === ORDER_STATUS.PLACED ? 'Awaiting pharmacist review.'
                : 'Accepted by the pharmacist.'}
          </p>
          {order.prescriptionRecordId && <Link to={recordPath(order.prescriptionRecordId)} className="text-[13px] font-semibold text-primary hover:underline">View the prescription</Link>}
        </Section>
      )}

      {/* Products */}
      <Section title="Medicines">
        <ul className="divide-y divide-surface-container -my-2">
          {order.items.map((item) => (
            <li key={item.productId} className="py-2.5 flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center shrink-0 overflow-hidden">
                {item.image ? <img src={item.image} alt="" className="w-full h-full object-cover" /> : <span className="material-symbols-outlined text-outline">medication</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] sm:text-[14px] font-semibold text-on-surface leading-snug break-words">{item.name}</p>
                <p className="text-[12px] text-on-surface-variant">{item.pack}</p>
                <p className="text-[12px] text-on-surface-variant mt-0.5">{inr(item.price)} × {item.qty}</p>
              </div>
              <p className="text-[14px] font-bold text-on-surface shrink-0">{inr(item.price * item.qty)}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* Bill */}
      <Section title="Bill details">
        <div className="flex flex-col gap-1.5 text-[13px]">
          <div className="flex justify-between"><span className="text-on-surface-variant">Item total (MRP)</span><span>{inr(mrpTotal)}</span></div>
          {order.savings > 0 && <div className="flex justify-between"><span className="text-on-surface-variant">Discount</span><span className="text-primary font-medium">−{inr(order.savings)}</span></div>}
          {!order.legacy && <div className="flex justify-between"><span className="text-on-surface-variant">{pickup ? 'Pickup' : 'Delivery'}</span><span>{order.deliveryFee ? inr(order.deliveryFee) : 'Free'}</span></div>}
          {order.taxIncluded > 0 && <div className="flex justify-between text-[12px]"><span className="text-on-surface-variant">GST included</span><span className="text-on-surface-variant">{inr(order.taxIncluded)}</span></div>}
          <div className="flex justify-between pt-2 mt-1 border-t border-surface-container text-[14px] font-bold"><span>Order total</span><span>{inr(order.total)}</span></div>
          <p className="text-[12px] text-on-surface-variant">{paid ? 'Paid by test payment – no real money.' : 'Not paid yet.'}{order.refund ? ` Refund of ${inr(order.refund.amount)} started.` : ''}</p>
        </div>
        {paid && !order.legacy && <Link to={invoicePath(order.id)} className="mt-3 inline-flex h-10 px-4 items-center rounded-xl bg-surface-container text-[13px] font-semibold">View invoice</Link>}
      </Section>

      <Section title={pickup ? 'Pickup from' : 'Delivery address'}>
        <div className="flex items-start gap-2.5">
          <span className="material-symbols-outlined text-[19px] text-outline shrink-0">{pickup ? 'storefront' : 'location_on'}</span>
          <p className="text-[13px] text-on-surface min-w-0 break-words">{pickup ? order.pharmacy?.name : order.address}</p>
        </div>
      </Section>

      {order.returnReason && <Section title="Return"><p className="text-[13px]">Requested: {order.returnReason}</p></Section>}

      {/* Cancel / return reason */}
      {reasonFor && (
        <Section title={reasonFor === 'cancel' ? 'Why are you cancelling?' : 'Why are you returning it?'}>
          <label htmlFor="why" className="sr-only">Reason</label>
          <textarea id="why" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} rows={3} className="w-full rounded-xl border border-outline-variant p-3 text-[14px]" placeholder="A short reason" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={submitReason} disabled={!!busy || reason.trim().length < 3} className="h-10 rounded-xl bg-primary text-on-primary text-sm font-semibold disabled:opacity-50">{busy ? 'Please wait…' : 'Confirm'}</button>
            <button type="button" onClick={() => { setReasonFor(null); setReason(''); }} className="h-10 rounded-xl bg-surface-container text-sm font-semibold">Back</button>
          </div>
        </Section>
      )}

      {/* Actions */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
        {canCancel && !reasonFor && <button type="button" onClick={() => setReasonFor('cancel')} className="h-11 rounded-xl border border-error text-error text-sm font-semibold">Cancel order</button>}
        {canReturn && !reasonFor && <button type="button" onClick={() => setReasonFor('return')} className="h-11 rounded-xl border border-outline-variant text-sm font-semibold">Request return or refund</button>}
        <button
          type="button"
          onClick={() => {
            const added = addItems(order.items);
            showToast(added > 0 ? `Added ${added} ${added === 1 ? 'item' : 'items'} from ${order.id} to your cart` : 'These items are no longer available', added > 0 ? 'success' : 'info');
            navigate(USER_PATHS.pharmacy);
          }}
          className="h-11 rounded-xl bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#005a54] transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">replay</span>
          Order again
        </button>
        <Link to={USER_PATHS.orders} className="h-11 rounded-xl bg-surface-container text-on-surface text-sm font-semibold flex items-center justify-center hover:bg-surface-container-high transition-colors">All orders</Link>
      </div>
      {canReturn && <p className="text-[11px] text-on-surface-variant mt-2">Returns are accepted within {RETURN_WINDOW_DAYS} days of delivery.</p>}
    </div>
  );
};
