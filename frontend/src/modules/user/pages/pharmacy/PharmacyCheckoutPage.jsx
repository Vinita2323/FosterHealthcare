import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth, useCart, usePatient } from '../../context/contexts';
import { refreshBookingData, useAddresses, usePharmacies } from '../../hooks/queries';
import { errorMessage, newIdempotencyKey, ordersApi, paymentsApi } from '../../services/api';
import { LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { AddressField } from '../../components/common/AddressField';
import { FormAlert } from '../../components/auth/FormField';
import { PrescriptionPicker } from '../../components/records/PrescriptionPicker';
import { DELIVERY_FEE, GST_INCLUDED_PERCENT } from '../../constants/config';
import { USER_PATHS, checkoutPath } from '../../paths';
import { inr } from '../../utils/orders';
import { isViewOnly, memberLabel } from '../../utils/family';

const Pill = ({ on, children, ...rest }) => (
  <button type="button" aria-pressed={on} {...rest} className={`h-10 px-3 rounded-xl text-[13px] font-semibold border disabled:opacity-40 ${on ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant bg-surface-container-lowest'}`}>{children}</button>
);

export const PharmacyCheckoutPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { family, selectedPatient, profile } = usePatient();
  const { cartItems, clearCart, updateCartQuantity } = useCart();
  const { data: saved = [] } = useAddresses();
  const ids = cartItems.map((c) => c.product.id);
  const pharmacies = usePharmacies(ids);

  const [memberId, setMemberId] = useState(selectedPatient && !isViewOnly(selectedPatient) ? selectedPatient.id : '');
  const [pharmacyId, setPharmacyId] = useState('');
  const [fulfilment, setFulfilment] = useState('delivery');
  const [address, setAddress] = useState(profile.address ?? '');
  const [rxId, setRxId] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const key = useRef(newIdempotencyKey());

  if (cartItems.length === 0) {
    return (
      <PageShell title="Checkout" back={{ to: USER_PATHS.pharmacy, label: 'Pharmacy' }}>
        <div className="py-12 text-center bg-surface-container-lowest rounded-2xl border border-surface-container">
          <span className="material-symbols-outlined text-[40px] text-outline">remove_shopping_cart</span>
          <p className="text-[15px] font-semibold mt-2">Your cart is empty</p>
          <Link to={USER_PATHS.pharmacy} className="inline-flex mt-3 h-10 px-5 items-center rounded-xl bg-primary text-on-primary text-sm font-semibold">Browse medicines</Link>
        </div>
      </PageShell>
    );
  }

  const needsRx = cartItems.some((c) => c.product.requiresRx);
  const rxNames = cartItems.filter((c) => c.product.requiresRx).map((c) => c.product.name);
  const chosen = pharmacies.data?.find((p) => p.id === pharmacyId);
  const mode = chosen && !chosen[fulfilment] ? (chosen.delivery ? 'delivery' : 'pickup') : fulfilment;
  const priceOf = (productId) => chosen?.lines.find((l) => l.productId === productId)?.price ?? 0;
  const subtotal = Math.round(cartItems.reduce((s, c) => s + priceOf(c.product.id) * c.qty, 0) * 100) / 100;
  const deliveryFee = mode === 'delivery' && subtotal < DELIVERY_FEE.freeAbove ? DELIVERY_FEE.amount : 0;
  const total = Math.round((subtotal + deliveryFee) * 100) / 100;
  const tax = Math.round(((subtotal * GST_INCLUDED_PERCENT) / (100 + GST_INCLUDED_PERCENT)) * 100) / 100;

  const blocked = !memberId ? 'Choose who the medicines are for.'
    : !chosen ? 'Choose a pharmacy.'
      : mode === 'delivery' && !address ? 'Add a delivery address.'
        : needsRx && !rxId ? 'Some medicines need a prescription. Attach one to continue.'
          : '';

  const place = async () => {
    if (busy || blocked) return;
    setBusy(true);
    setProblem('');
    try {
      const order = await ordersApi.create({
        items: cartItems.map(({ product, qty }) => ({ productId: product.id, qty })),
        pharmacyId,
        fulfilment: mode,
        address: mode === 'delivery' ? address : undefined,
        memberId,
        prescriptionRecordId: needsRx ? rxId : undefined,
        idempotencyKey: key.current
      });
      refreshBookingData(user.id);
      const payment = await paymentsApi.createOrder({ purpose: 'order', refId: order.id });
      clearCart();
      navigate(checkoutPath(payment.id), { replace: true });
    } catch (e) {
      key.current = newIdempotencyKey();
      setProblem(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <PageShell title="Checkout" back={{ to: USER_PATHS.pharmacy, label: 'Pharmacy' }}>
      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}

      <Card title="Your medicines">
        <ul className="flex flex-col gap-2">
          {cartItems.map(({ product, qty }) => (
            <li key={product.id} className="flex items-center gap-2 text-[14px]">
              <span className="flex-1 min-w-0"><span className="block truncate">{product.name}</span>{product.requiresRx && <span className="text-[11px] font-bold text-[#93000a]">Prescription required</span>}</span>
              <span className="flex items-center gap-1">
                <button type="button" aria-label={`Fewer ${product.name}`} onClick={() => updateCartQuantity(product.id, -1)} className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center"><span className="material-symbols-outlined text-[16px]">remove</span></button>
                <span className="min-w-5 text-center font-bold">{qty}</span>
                <button type="button" aria-label={`More ${product.name}`} onClick={() => updateCartQuantity(product.id, 1)} className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center"><span className="material-symbols-outlined text-[16px]">add</span></button>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Who are the medicines for?" className="mt-3">
        <div role="radiogroup" aria-label="Patient" className="flex flex-wrap gap-2">
          {family.map((m) => <Pill key={m.id} on={memberId === m.id} disabled={isViewOnly(m)} onClick={() => { setMemberId(m.id); setRxId(''); }}>{memberLabel(m, profile.name)}</Pill>)}
        </div>
      </Card>

      <Card title="Choose a pharmacy" className="mt-3">
        {pharmacies.isLoading || !pharmacies.data ? <LoadingState label="Checking stock…" /> : (
          <div role="radiogroup" aria-label="Pharmacy" className="flex flex-col gap-2">
            {pharmacies.data.map((ph) => {
              const missing = ph.lines.filter((l) => !l.inStock).map((l) => cartItems.find((c) => c.product.id === l.productId)?.product.name);
              const sum = ph.lines.reduce((s, l) => s + l.price * (cartItems.find((c) => c.product.id === l.productId)?.qty ?? 0), 0);
              return (
                <label key={ph.id} className={`flex items-start gap-3 p-3 rounded-xl border ${pharmacyId === ph.id ? 'border-primary bg-primary/5' : 'border-outline-variant'} ${ph.canFulfil ? 'cursor-pointer' : 'opacity-60'}`}>
                  <input type="radio" name="pharmacy" disabled={!ph.canFulfil} checked={pharmacyId === ph.id} onChange={() => { setPharmacyId(ph.id); if (!ph[fulfilment]) setFulfilment(ph.delivery ? 'delivery' : 'pickup'); }} className="accent-primary mt-1" />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2"><span className="text-[14px] font-semibold break-words">{ph.name}</span><span className="text-[14px] font-bold shrink-0">{ph.canFulfil ? inr(Math.round(sum * 100) / 100) : '—'}</span></span>
                    <span className="block text-[12px] text-on-surface-variant">{ph.distanceKm} km · {[ph.delivery && `Delivery${ph.deliveryEta ? ` (${ph.deliveryEta})` : ''}`, ph.pickup && 'Pickup'].filter(Boolean).join(' · ')}</span>
                    <span className="block text-[12px] text-on-surface-variant">{ph.verificationStatus === 'verified' ? 'Verified' : 'Not verified (sample pharmacy)'}</span>
                    {!ph.canFulfil && <span className="block text-[12px] font-semibold text-error">Out of stock: {missing.join(', ')}</span>}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </Card>

      {chosen && (
        <Card title="Delivery or pickup" className="mt-3">
          <div className="flex gap-2 mb-3">
            <Pill on={mode === 'delivery'} disabled={!chosen.delivery} onClick={() => setFulfilment('delivery')}>Home delivery</Pill>
            <Pill on={mode === 'pickup'} disabled={!chosen.pickup} onClick={() => setFulfilment('pickup')}>Pick up</Pill>
          </div>
          {mode === 'delivery' ? <AddressField label="Delivery address" value={address} saved={saved} onChange={setAddress} /> : <p className="text-[13px] text-on-surface-variant">You collect the order from {chosen.name} ({chosen.distanceKm} km away).</p>}
        </Card>
      )}

      {needsRx && (
        <Card title="Prescription" className="mt-3">
          <p className="text-[13px] text-on-surface-variant mb-2">Needed for: {rxNames.join(', ')}. A pharmacist reviews it before the order is accepted.</p>
          {memberId ? <PrescriptionPicker memberId={memberId} value={rxId} onChange={setRxId} /> : <p className="text-[13px]">Choose who the medicines are for first.</p>}
          <p className="text-[11px] text-on-surface-variant mt-2">Demo: a prescription whose title contains the word “reject” is rejected by the demo pharmacist, so you can see what that looks like.</p>
        </Card>
      )}

      <Card title="Bill" className="mt-3">
        {chosen ? (
          <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-[14px]">
            <dt>Medicines</dt><dd>{inr(subtotal)}</dd>
            <dt>{mode === 'delivery' ? 'Delivery' : 'Pickup'}</dt><dd>{deliveryFee ? inr(deliveryFee) : 'Free'}</dd>
            <dt className="text-on-surface-variant text-[12px]">Includes GST ({GST_INCLUDED_PERCENT}%)</dt><dd className="text-on-surface-variant text-[12px]">{inr(tax)}</dd>
            <dt className="font-bold text-[16px] pt-1">Total</dt><dd className="font-bold text-[16px] pt-1">{inr(total)}</dd>
          </dl>
        ) : <p className="text-[13px] text-on-surface-variant">Choose a pharmacy to see your bill. Prices differ by pharmacy.</p>}
        <p className="text-[12px] text-on-surface-variant mt-2">Next you pay with a test checkout – no real money. The order goes to the pharmacy after payment.</p>
      </Card>

      {blocked && <p role="status" className="mt-3 text-[13px] font-semibold text-[#8a5a00]">{blocked}</p>}
      <div className="mt-3"><PrimaryButton className="w-full" onClick={place} loading={busy} loadingText="Placing order…" disabled={!!blocked}>Place order · {chosen ? inr(total) : '—'}</PrimaryButton></div>
    </PageShell>
  );
};
