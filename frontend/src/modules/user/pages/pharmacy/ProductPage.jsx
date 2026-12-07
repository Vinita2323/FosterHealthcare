import React from 'react';
import { Link, useParams } from 'react-router';
import { useCart } from '../../context/contexts';
import { usePharmacies, useProducts } from '../../hooks/queries';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell } from '../../components/common/PageShell';
import { SampleDataNotice } from '../../components/common/SampleDataNotice';
import { USER_PATHS, productPath } from '../../paths';
import { inr } from '../../utils/orders';

export const ProductPage = () => {
  const { productId } = useParams();
  const { data: products, error, isLoading, reload } = useProducts();
  const { cart, updateCartQuantity } = useCart();
  const pharmacies = usePharmacies([productId]);

  if (error && !products) return <PageShell title="Medicine" back={{ to: USER_PATHS.pharmacy, label: 'Pharmacy' }}><ErrorState error={error} onRetry={reload} /></PageShell>;
  if (isLoading || !products) return <LoadingState label="Loading…" />;
  const p = products.find((x) => x.id === productId);
  if (!p) return <PageShell title="Medicine" back={{ to: USER_PATHS.pharmacy, label: 'Pharmacy' }}><ErrorState error={new Error('We could not find this medicine.')} title="Not found" /></PageShell>;
  const subs = (p.substitutes ?? []).map((id) => products.find((x) => x.id === id)).filter(Boolean);
  const qty = cart[p.id] || 0;

  return (
    <PageShell title={p.name} back={{ to: USER_PATHS.pharmacy, label: 'Pharmacy' }}>
      <Card>
        <div className="flex gap-4">
          <div className="w-24 h-24 rounded-xl bg-surface-container-low flex items-center justify-center overflow-hidden shrink-0">
            {p.image ? <img src={p.image} alt="" className="w-full h-full object-cover" /> : <span className="material-symbols-outlined text-[36px] text-outline">medication</span>}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[18px] font-bold leading-snug">{p.name}</h2>
            <p className="text-[13px] text-on-surface-variant">{p.manufacturer}</p>
            {p.requiresRx && <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-error-container text-on-error-container text-[11px] font-bold">Prescription required</span>}
            <p className="mt-2 text-[20px] font-bold">{inr(p.price)} <span className="text-[13px] font-normal text-outline line-through">{inr(p.mrp)}</span></p>
            <p className="text-[11px] text-on-surface-variant">Price varies by pharmacy – see below.</p>
          </div>
        </div>
        <dl className="grid grid-cols-[120px_1fr] gap-y-2 mt-4 pt-3 border-t border-surface-container text-[14px]">
          <dt className="text-on-surface-variant text-[13px]">Composition</dt><dd>{p.composition}</dd>
          <dt className="text-on-surface-variant text-[13px]">Strength</dt><dd>{p.strength ?? '—'}</dd>
          <dt className="text-on-surface-variant text-[13px]">Form</dt><dd>{p.dosageForm ?? '—'}</dd>
          <dt className="text-on-surface-variant text-[13px]">Pack size</dt><dd>{p.pack}</dd>
          <dt className="text-on-surface-variant text-[13px]">Manufacturer</dt><dd>{p.manufacturer}</dd>
        </dl>
        <div className="mt-4 flex items-center gap-2">
          {qty > 0 ? (
            <div className="h-10 rounded-xl bg-primary text-on-primary flex items-center">
              <button type="button" aria-label="Remove one" onClick={() => updateCartQuantity(p.id, -1)} className="w-10 h-10 flex items-center justify-center"><span className="material-symbols-outlined">remove</span></button>
              <span className="min-w-6 text-center font-bold">{qty}</span>
              <button type="button" aria-label="Add one more" onClick={() => updateCartQuantity(p.id, 1)} className="w-10 h-10 flex items-center justify-center"><span className="material-symbols-outlined">add</span></button>
            </div>
          ) : <button type="button" onClick={() => updateCartQuantity(p.id, 1)} className="h-10 px-6 rounded-xl bg-primary text-on-primary text-[14px] font-semibold">Add to cart</button>}
          {qty > 0 && <Link to={USER_PATHS.pharmacyCheckout} className="h-10 px-5 rounded-xl bg-surface-container text-[14px] font-semibold flex items-center">Checkout</Link>}
        </div>
      </Card>

      {subs.length > 0 && (
        <Card title="Generic alternatives" className="mt-3">
          <p className="text-[12px] text-on-surface-variant mb-2">Same composition – confirm with your doctor or pharmacist.</p>
          <ul className="flex flex-col gap-2">
            {subs.map((s) => (
              <li key={s.id}><Link to={productPath(s.id)} className="flex items-center justify-between gap-2 p-3 rounded-xl border border-outline-variant hover:bg-surface-container-low">
                <span className="min-w-0"><span className="block text-[14px] font-semibold truncate">{s.name}</span><span className="block text-[12px] text-on-surface-variant truncate">{s.composition}</span></span>
                <span className="text-[14px] font-bold shrink-0">{inr(s.price)}</span>
              </Link></li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Available at" className="mt-3">
        {pharmacies.isLoading || !pharmacies.data ? <LoadingState label="Checking pharmacies…" /> : (
          <ul className="flex flex-col gap-2">
            {pharmacies.data.map((ph) => {
              const line = ph.lines[0];
              return (
                <li key={ph.id} className="p-3 rounded-xl border border-outline-variant">
                  <div className="flex justify-between gap-2"><p className="text-[14px] font-semibold min-w-0 break-words">{ph.name}</p><p className="text-[14px] font-bold shrink-0">{line ? inr(line.price) : '—'}</p></div>
                  <p className="text-[12px] text-on-surface-variant">{ph.distanceKm} km · {[ph.delivery && 'Delivery', ph.pickup && 'Pickup'].filter(Boolean).join(' & ')} · {ph.verificationStatus === 'verified' ? 'Verified' : 'Not verified (sample)'}</p>
                  <p className={`text-[12px] font-semibold ${line?.inStock ? 'text-primary' : 'text-error'}`}>{line?.inStock ? 'In stock' : 'Out of stock'}</p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <SampleDataNotice className="mt-3" />
    </PageShell>
  );
};
