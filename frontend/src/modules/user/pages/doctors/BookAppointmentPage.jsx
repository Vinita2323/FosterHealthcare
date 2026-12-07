import React, { useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useAuth, usePatient } from '../../context/contexts';
import { refreshBookingData, useDoctor } from '../../hooks/queries';
import { appointmentsApi, errorMessage, newIdempotencyKey, paymentsApi } from '../../services/api';
import { ErrorState, LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { CheckField, FormAlert } from '../../components/auth/FormField';
import { DoctorAvatar, DoctorBadges } from '../../components/doctors/DoctorParts';
import { SlotPicker } from '../../components/doctors/SlotPicker';
import { CONSULT_MODES, SLOT_HOLD_MINUTES, SYMPTOMS } from '../../constants/config';
import { USER_PATHS, bookingPath, checkoutPath, doctorPath } from '../../paths';
import { formatSlot } from '../../utils/slots';
import { inr } from '../../utils/orders';
import { isViewOnly, memberLabel } from '../../utils/family';

const STEPS = ['Who', 'Type', 'Time', 'Reason', 'Review'];

const Choice = ({ selected, disabled, onClick, children }) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    disabled={disabled}
    onClick={onClick}
    className={`w-full text-left p-3 rounded-xl border flex items-center gap-3 transition-colors ${
      selected ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low'
    } disabled:opacity-50`}
  >
    {children}
  </button>
);

export const BookAppointmentPage = () => {
  const { doctorId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { family, selectedPatient, profile } = usePatient();
  const { data: doctor, error, isLoading, reload } = useDoctor(doctorId);

  const firstMode = params.get('mode');
  const presetSlot = params.get('date') && params.get('time') ? { date: params.get('date'), time: params.get('time') } : null;

  const [step, setStep] = useState(presetSlot ? 3 : 0);
  const [memberId, setMemberId] = useState(() => {
    const wanted = family.find((m) => m.id === params.get('member') && !isViewOnly(m));
    return wanted ? wanted.id : selectedPatient && !isViewOnly(selectedPatient) ? selectedPatient.id : '';
  });
  const [mode, setMode] = useState(firstMode || '');
  const [slot, setSlot] = useState(presetSlot);
  const [reason, setReason] = useState('');
  const [symptoms, setSymptoms] = useState([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const idempotencyKey = useRef(newIdempotencyKey());

  if (error && !doctor) return <PageShell title="Book"><ErrorState error={error} onRetry={reload} title="We couldn't find this doctor" /></PageShell>;
  if (isLoading || !doctor) return <LoadingState label="Loading…" />;

  const remote = (mode || doctor.modes[0]) !== 'clinic';
  const chosenMode = mode || (doctor.modes.length === 1 ? doctor.modes[0] : '');
  const member = family.find((m) => m.id === memberId);
  const free = doctor.fee === 0;
  const stepsDone = [!!memberId, !!chosenMode, !!(slot?.date && slot?.time), reason.trim().length >= 3 && (!remote || consent)];

  const next = () => {
    const errs = {};
    if (step === 0 && !memberId) errs.member = 'Choose who this appointment is for.';
    if (step === 1 && !chosenMode) errs.mode = 'Choose how you want to consult.';
    if (step === 2 && !(slot?.date && slot?.time)) errs.slot = 'Choose a date and a time.';
    if (step === 3) {
      if (reason.trim().length < 3) errs.reason = 'Tell the doctor briefly why you are visiting (at least 3 letters).';
      if (remote && !consent) errs.consent = 'Please agree to the teleconsultation consent to continue.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length === 0) {
      setProblem('');
      setStep(step + 1);
    }
  };

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setProblem('');
    try {
      const apt = await appointmentsApi.create({
        doctorId: doctor.id,
        memberId,
        mode: chosenMode,
        date: slot.date,
        time: slot.time,
        reason: reason.trim(),
        symptoms,
        teleConsent: remote ? consent : false,
        idempotencyKey: idempotencyKey.current
      });
      refreshBookingData(user.id);
      if (apt.status === 'confirmed') {
        navigate(bookingPath(apt.id), { replace: true, state: { justBooked: true } });
      } else {
        const payment = await paymentsApi.createOrder({ purpose: 'appointment', refId: apt.id });
        navigate(checkoutPath(payment.id), { replace: true });
      }
    } catch (e) {
      // A new attempt after an error must not reuse a key that may have produced a result
      if (e?.code === 'slot_taken' || e?.code === 'hold_expired') {
        setProblem('This slot was just taken — please choose another.');
        setSlot(null);
        setStep(2);
        idempotencyKey.current = newIdempotencyKey();
      } else {
        setProblem(errorMessage(e));
      }
      setBusy(false);
    }
  };

  return (
    <PageShell title={`Book ${doctor.name}`} back={{ to: doctorPath(doctor.id), label: 'Doctor profile' }}>
      <ol className="flex items-center gap-1 mb-4" aria-label="Booking steps">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i === step ? 'step' : undefined} className="flex-1 min-w-0">
            <div className={`h-1.5 rounded-full ${i <= step ? 'bg-primary' : 'bg-surface-container-high'}`} />
            <span className={`block text-[11px] mt-1 truncate ${i === step ? 'font-bold text-primary' : 'text-on-surface-variant'}`}>{label}</span>
          </li>
        ))}
      </ol>

      <Card className="mb-3">
        <div className="flex gap-3 items-center">
          <DoctorAvatar doctor={doctor} size={44} />
          <div className="min-w-0">
            <p className="text-[14px] font-bold truncate">{doctor.name}</p>
            <p className="text-[12px] text-on-surface-variant truncate">{doctor.specialty} · {doctor.fee === 0 ? 'Free' : inr(doctor.fee)}</p>
          </div>
        </div>
        <div className="mt-2"><DoctorBadges doctor={doctor} /></div>
      </Card>

      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}

      {step === 0 && (
        <Card title="Who is this appointment for?">
          <div role="radiogroup" aria-label="Patient" className="flex flex-col gap-2">
            {family.map((m) => (
              <Choice key={m.id} selected={memberId === m.id} disabled={isViewOnly(m)} onClick={() => setMemberId(m.id)}>
                <span className="material-symbols-outlined text-primary">person</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[14px] font-semibold truncate">{memberLabel(m, profile.name)}</span>
                  {isViewOnly(m) && <span className="block text-[12px] text-on-surface-variant">Manages their own account – you can only view their information</span>}
                </span>
              </Choice>
            ))}
          </div>
          {fieldErrors.member && <p role="alert" className="text-[12px] text-error mt-2">{fieldErrors.member}</p>}
        </Card>
      )}

      {step === 1 && (
        <Card title="How would you like to consult?">
          <div role="radiogroup" aria-label="Consultation type" className="flex flex-col gap-2">
            {doctor.modes.map((m) => (
              <Choice key={m} selected={chosenMode === m} onClick={() => setMode(m)}>
                <span className="material-symbols-outlined text-primary">{CONSULT_MODES[m].icon}</span>
                <span className="text-[14px] font-semibold">{CONSULT_MODES[m].label}</span>
              </Choice>
            ))}
          </div>
          {fieldErrors.mode && <p role="alert" className="text-[12px] text-error mt-2">{fieldErrors.mode}</p>}
        </Card>
      )}

      {step === 2 && (
        <Card title="Pick a date and time">
          <SlotPicker doctorId={doctor.id} value={slot} onChange={setSlot} days={14} />
          {fieldErrors.slot && <p role="alert" className="text-[12px] text-error mt-2">{fieldErrors.slot}</p>}
        </Card>
      )}

      {step === 3 && (
        <Card title="Reason for visit">
          <label htmlFor="reason" className="text-[13px] font-semibold text-on-surface-variant">What would you like to discuss?</label>
          <textarea
            id="reason"
            rows={3}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-invalid={!!fieldErrors.reason}
            className="mt-1 w-full rounded-xl border border-outline-variant bg-white p-3 text-[14px]"
            placeholder="For example: fever for two days, follow-up on blood pressure"
          />
          {fieldErrors.reason && <p role="alert" className="text-[12px] text-error mt-1">{fieldErrors.reason}</p>}
          <fieldset className="mt-3">
            <legend className="text-[13px] font-semibold text-on-surface-variant mb-1">Symptoms (optional)</legend>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.map((s) => {
                const on = symptoms.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSymptoms(on ? symptoms.filter((x) => x !== s) : [...symptoms, s])}
                    className={`h-8 px-3 rounded-full text-[13px] border ${on ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant bg-surface-container-lowest'}`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {remote && (
            <div className="mt-4 p-3 rounded-xl bg-surface-container-low">
              <CheckField id="tele-consent" checked={consent} onChange={setConsent} error={fieldErrors.consent}>
                I agree to receive this consultation by {chosenMode === 'audio' ? 'audio call' : 'video call'}. I understand it is
                not recorded, it cannot replace an in-person visit in an emergency, and the doctor may ask me to visit a clinic.
              </CheckField>
            </div>
          )}
        </Card>
      )}

      {step === 4 && (
        <Card title="Review your booking">
          <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[14px]">
            <dt className="text-on-surface-variant">Doctor</dt><dd className="font-semibold">{doctor.name}</dd>
            <dt className="text-on-surface-variant">Patient</dt><dd>{member ? memberLabel(member, profile.name) : '—'}</dd>
            <dt className="text-on-surface-variant">Type</dt><dd>{CONSULT_MODES[chosenMode]?.label}</dd>
            <dt className="text-on-surface-variant">When</dt><dd>{slot ? formatSlot(slot.date, slot.time) : '—'}</dd>
            <dt className="text-on-surface-variant">Reason</dt><dd className="break-words">{reason}{symptoms.length ? ` (${symptoms.join(', ')})` : ''}</dd>
            <dt className="text-on-surface-variant">Fee</dt><dd className="font-semibold">{free ? `Free – sponsored by ${doctor.sponsored?.programme}` : inr(doctor.fee)}</dd>
          </dl>
          <p className="text-[12px] text-on-surface-variant mt-3">
            {free
              ? 'This slot is booked straight away. No payment is needed.'
              : `Next you pay with a test checkout (no real money). Your slot is held for ${SLOT_HOLD_MINUTES} minutes while you pay.`}
          </p>
          <p className="text-[12px] text-on-surface-variant mt-1">Free cancellation up to 2 hours before the start for a full refund.</p>
        </Card>
      )}

      <div className="flex gap-2 mt-4">
        {step > 0 && <PrimaryButton variant="secondary" onClick={() => setStep(step - 1)} disabled={busy}>Back</PrimaryButton>}
        {step < 4 ? (
          <PrimaryButton className="flex-1" onClick={next}>Continue</PrimaryButton>
        ) : (
          <PrimaryButton className="flex-1" onClick={submit} loading={busy} loadingText="Booking…" disabled={!stepsDone.every(Boolean)}>
            {free ? 'Confirm free booking' : `Continue to payment · ${inr(doctor.fee)}`}
          </PrimaryButton>
        )}
      </div>
      <button type="button" onClick={() => navigate(USER_PATHS.doctors)} className="mt-3 text-[13px] text-on-surface-variant hover:underline self-center">Cancel</button>
    </PageShell>
  );
};
