import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useAuth, usePatient } from '../../context/contexts';
import { refreshBookingData, useAddresses, useLabCatalogue } from '../../hooks/queries';
import { useApiQuery } from '../../hooks/useApiQuery';
import { errorMessage, labsApi, newIdempotencyKey, paymentsApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { AddressField } from '../../components/common/AddressField';
import { FormAlert } from '../../components/auth/FormField';
import { PrescriptionPicker } from '../../components/records/PrescriptionPicker';
import { USER_PATHS, checkoutPath } from '../../paths';
import { inr } from '../../utils/orders';
import { fromISODate } from '../../utils/slots';
import { isViewOnly, memberLabel } from '../../utils/family';

const dayLabel = (iso) => fromISODate(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const pinOf = (text) => (String(text || '').match(/\b\d{6}\b/) ?? [''])[0];

const Pill = ({ on, children, ...rest }) => (
  <button type="button" aria-pressed={on} {...rest} className={`h-10 px-3 rounded-xl text-[13px] font-semibold border disabled:opacity-40 disabled:line-through ${on ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant bg-surface-container-lowest'}`}>{children}</button>
);

export const LabBookPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { family, selectedPatient, profile } = usePatient();
  const { data: catalogue, error, isLoading, reload } = useLabCatalogue();
  const { data: saved = [] } = useAddresses();

  const [ids, setIds] = useState((params.get('items') ?? '').split(',').filter(Boolean));
  const [memberId, setMemberId] = useState(selectedPatient && !isViewOnly(selectedPatient) ? selectedPatient.id : '');
  const [mode, setMode] = useState('home');
  const [address, setAddress] = useState(profile.address ?? '');
  const [branchId, setBranchId] = useState('');
  const [instructions, setInstructions] = useState('');
  const [slot, setSlot] = useState(null);
  const [rxId, setRxId] = useState('');
  const [area, setArea] = useState(null); // { homeAvailable } for the address pincode
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [errors, setErrors] = useState({});
  const key = useRef(newIdempotencyKey());

  const slotsQuery = useApiQuery(`catalogue:labslots:${mode}`, () => labsApi.slots({ mode, days: 7 }));
  const pincode = pinOf(address);
  useEffect(() => { slotsQuery.reload(); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !catalogue) return <PageShell title="Book lab tests"><ErrorState error={error} onRetry={reload} /></PageShell>;
  if (isLoading || !catalogue) return <LoadingState label="Loading…" />;

  const items = ids.map((id) => catalogue.items.find((i) => i.id === id)).filter(Boolean);
  const total = items.reduce((s, i) => s + i.price, 0);
  const needsRx = items.some((i) => i.requiresRx);

  const checkArea = async (text) => {
    const pin = pinOf(text);
    setArea(null);
    if (!pin) return;
    setChecking(true);
    try { setArea(await labsApi.serviceability(pin)); } catch { setArea(null); } finally { setChecking(false); }
  };
  const areaBad = mode === 'home' && area && !area.homeAvailable;

  const submit = async () => {
    const errs = {};
    if (items.length === 0) errs.items = 'Choose at least one test or package.';
    if (!memberId) errs.member = 'Choose who the test is for.';
    if (mode === 'home') {
      if (!address) errs.address = 'Add the collection address.';
      else if (areaBad) errs.address = 'Home collection not available in this area. Choose a branch visit.';
    } else if (!branchId) errs.branch = 'Choose a branch to visit.';
    if (!slot?.window) errs.slot = 'Choose a date and time slot.';
    if (needsRx && !rxId) errs.rx = 'This test needs a doctor’s prescription. Attach one to continue.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setProblem('');
    try {
      const booking = await labsApi.createBooking({
        items: items.map((i) => ({ id: i.id })),
        memberId,
        mode,
        branchId: mode === 'centre' ? branchId : undefined,
        address: mode === 'home' ? address : undefined,
        pincode: mode === 'home' ? pincode : undefined,
        instructions,
        date: slot.date,
        window: slot.window,
        prescriptionRecordId: needsRx ? rxId : undefined,
        idempotencyKey: key.current
      });
      refreshBookingData(user.id);
      const payment = await paymentsApi.createOrder({ purpose: 'lab', refId: booking.id });
      navigate(checkoutPath(payment.id), { replace: true });
    } catch (e) {
      if (e?.code === 'slot_taken' || e?.code === 'slot_unavailable') {
        setSlot(null);
        slotsQuery.reload();
        key.current = newIdempotencyKey();
      }
      setProblem(errorMessage(e));
      setBusy(false);
    }
  };

  const selectedDay = slotsQuery.data?.find((d) => d.date === slot?.date) ?? slotsQuery.data?.find((d) => d.windows.some((w) => w.available));

  return (
    <PageShell title="Book lab tests" back={{ to: USER_PATHS.labs, label: 'Lab tests' }}>
      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}

      <Card title="Your tests" action={<Link to={USER_PATHS.labs} className="text-[13px] font-semibold text-primary hover:underline">Add more</Link>}>
        {items.length === 0 ? <p className="text-[13px] text-on-surface-variant">Nothing selected yet.</p> : (
          <ul className="flex flex-col gap-2">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-2 text-[14px]">
                <span className="flex-1 min-w-0 truncate">{i.name}</span><span className="font-semibold">{inr(i.price)}</span>
                <button type="button" aria-label={`Remove ${i.name}`} onClick={() => setIds(ids.filter((x) => x !== i.id))} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center"><span className="material-symbols-outlined text-[18px]">close</span></button>
              </li>
            ))}
          </ul>
        )}
        {errors.items && <p role="alert" className="text-[12px] text-error mt-1">{errors.items}</p>}
      </Card>

      <Card title="Who is it for?" className="mt-3">
        <div role="radiogroup" aria-label="Patient" className="flex flex-wrap gap-2">
          {family.map((m) => <Pill key={m.id} on={memberId === m.id} disabled={isViewOnly(m)} onClick={() => { setMemberId(m.id); setRxId(''); }}>{memberLabel(m, profile.name)}</Pill>)}
        </div>
        {errors.member && <p role="alert" className="text-[12px] text-error mt-1">{errors.member}</p>}
      </Card>

      <Card title="Collection" className="mt-3">
        <div className="flex gap-2 mb-3">
          <Pill on={mode === 'home'} onClick={() => { setMode('home'); setSlot(null); }}>Home collection</Pill>
          <Pill on={mode === 'centre'} onClick={() => { setMode('centre'); setSlot(null); }}>Visit a branch</Pill>
        </div>
        {mode === 'home' ? (
          <div className="flex flex-col gap-3">
            <AddressField label="Collection address" value={address} saved={saved} onChange={(v) => { setAddress(v); checkArea(v); setErrors({}); }} />
            {pincode && !area && !checking && <button type="button" onClick={() => checkArea(address)} className="self-start text-[13px] font-semibold text-primary hover:underline">Check if we collect at {pincode}</button>}
            {checking && <p className="text-[12px] text-on-surface-variant">Checking the area…</p>}
            {area?.homeAvailable && <p role="status" className="text-[13px] text-primary font-semibold">Home collection is available at {area.pincode}.</p>}
            {areaBad && <p role="alert" className="text-[13px] text-error font-semibold">Home collection not available in this area. Choose “Visit a branch” instead.</p>}
            {errors.address && <p role="alert" className="text-[12px] text-error">{errors.address}</p>}
            <div>
              <label htmlFor="instr" className="text-[13px] font-semibold text-on-surface-variant">Instructions for the collector (optional)</label>
              <input id="instr" value={instructions} maxLength={200} onChange={(e) => setInstructions(e.target.value)} placeholder="For example: ring the bell twice" className="mt-1 w-full h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />
            </div>
          </div>
        ) : (
          <div role="radiogroup" aria-label="Branch" className="flex flex-col gap-2">
            {catalogue.provider.branches.map((b) => (
              <label key={b.id} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${branchId === b.id ? 'border-primary bg-primary/5' : 'border-outline-variant'}`}>
                <input type="radio" name="branch" checked={branchId === b.id} onChange={() => setBranchId(b.id)} className="accent-primary mt-1" />
                <span><span className="block text-[14px] font-semibold">{b.name}</span><span className="block text-[12px] text-on-surface-variant">{b.address} · {b.pincode}</span></span>
              </label>
            ))}
            {errors.branch && <p role="alert" className="text-[12px] text-error">{errors.branch}</p>}
          </div>
        )}
        <p className="text-[12px] text-on-surface-variant mt-3">{catalogue.provider.name} · {catalogue.provider.verificationStatus === 'verified' ? 'Verified' : 'Not verified (sample lab)'}</p>
      </Card>

      <Card title="Date and time" className="mt-3">
        {slotsQuery.isLoading || !slotsQuery.data ? <LoadingState label="Loading slots…" /> : (
          <>
            <div role="tablist" aria-label="Date" className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
              {slotsQuery.data.map((d) => {
                const free = d.windows.some((w) => w.available);
                return <Pill key={d.date} on={selectedDay?.date === d.date} disabled={!free} onClick={() => setSlot({ date: d.date, window: null })}>{dayLabel(d.date)}</Pill>;
              })}
            </div>
            <div role="group" aria-label="Time slot" className="grid grid-cols-2 gap-2 mt-1">
              {selectedDay?.windows.map((w) => (
                <Pill key={w.window} on={slot?.date === selectedDay.date && slot?.window === w.window} disabled={!w.available} onClick={() => setSlot({ date: selectedDay.date, window: w.window })}>{w.window}</Pill>
              ))}
            </div>
          </>
        )}
        {errors.slot && <p role="alert" className="text-[12px] text-error mt-1">{errors.slot}</p>}
      </Card>

      {needsRx && (
        <Card title="Prescription needed" className="mt-3">
          <p className="text-[13px] text-on-surface-variant mb-2">One of your tests is ordered by a doctor. Attach the prescription for this person.</p>
          {memberId ? <PrescriptionPicker memberId={memberId} value={rxId} onChange={setRxId} error={errors.rx} /> : <p className="text-[13px]">Choose who it is for first.</p>}
        </Card>
      )}

      <Card title="Summary" className="mt-3">
        <div className="flex justify-between text-[15px] font-bold"><span>Total</span><span>{inr(total)}</span></div>
        <p className="text-[12px] text-on-surface-variant mt-1">{mode === 'home' ? 'Home collection is free (sample).' : 'No collection charge for a branch visit.'} Next you pay with a test checkout – no real money.</p>
      </Card>
      <div className="mt-3"><PrimaryButton className="w-full" onClick={submit} loading={busy} loadingText="Booking…" disabled={areaBad}>Continue to payment · {inr(total)}</PrimaryButton></div>
    </PageShell>
  );
};
