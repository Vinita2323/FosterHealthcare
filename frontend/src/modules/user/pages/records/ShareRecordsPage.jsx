import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../context/contexts';
import { refreshBookingData, useAppointments, useRecords } from '../../hooks/queries';
import { errorMessage, sharesApi } from '../../services/api';
import { LoadingState } from '../../components/feedback/StatusViews';
import { Card, PageShell, PrimaryButton } from '../../components/common/PageShell';
import { FormAlert } from '../../components/auth/FormField';
import { SHARE_EXPIRIES } from '../../constants/config';
import { USER_PATHS } from '../../paths';
import { endOf } from '../../utils/appointments';
import { formatSlot } from '../../utils/slots';

export const ShareRecordsPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const appointments = useAppointments();
  const [aptId, setAptId] = useState('');
  const [picked, setPicked] = useState(params.get('recordId') ? [params.get('recordId')] : []);
  const [purpose, setPurpose] = useState('');
  const [expiry, setExpiry] = useState('7d');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [errors, setErrors] = useState({});

  const providers = useMemo(
    () => (appointments.data ?? []).filter((a) => !['failed', 'pending_payment'].includes(a.status)),
    [appointments.data]
  );
  const apt = providers.find((a) => a.id === aptId);
  const records = useRecords({ memberId: apt?.memberId ?? 'none' });
  const list = records.data ?? [];
  const [nowAt] = useState(() => new Date());
  const canUntilEnd = apt && endOf(apt) > nowAt;

  const submit = async () => {
    const errs = {};
    if (!aptId) errs.apt = 'Choose who to share with.';
    if (picked.filter((id) => list.some((r) => r.id === id)).length === 0) errs.records = 'Choose at least one record.';
    if (purpose.trim().length < 3) errs.purpose = 'Say why you are sharing (at least 3 letters).';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setProblem('');
    try {
      await sharesApi.create({ recordIds: picked.filter((id) => list.some((r) => r.id === id)), appointmentId: aptId, purpose: purpose.trim(), expiry });
      refreshBookingData(user.id);
      navigate(USER_PATHS.recordShares, { replace: true, state: { justShared: true } });
    } catch (e) {
      setProblem(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <PageShell title="Share records with a doctor" subtitle="You choose what is shared, with whom and for how long" back={{ to: USER_PATHS.records, label: 'Health records' }}>
      {problem && <div className="mb-3"><FormAlert message={problem} /></div>}

      <Card title="1. Who do you want to share with?">
        {appointments.isLoading ? <LoadingState label="Loading…" /> : providers.length === 0 ? (
          <p className="text-[13px] text-on-surface-variant">You have no doctors yet. Book an appointment first, then you can share records with that doctor.</p>
        ) : (
          <div role="radiogroup" aria-label="Doctor" className="flex flex-col gap-2">
            {providers.map((a) => (
              <label key={a.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer ${aptId === a.id ? 'border-primary bg-primary/5' : 'border-outline-variant'}`}>
                <input type="radio" name="provider" checked={aptId === a.id} onChange={() => { setAptId(a.id); setPicked((p) => p); setErrors({}); }} className="accent-primary" />
                <span className="min-w-0"><span className="block text-[14px] font-semibold truncate">{a.doctor.name}</span><span className="block text-[12px] text-on-surface-variant">{a.patient.name} · {formatSlot(a.date, a.time)}</span></span>
              </label>
            ))}
          </div>
        )}
        {errors.apt && <p role="alert" className="text-[12px] text-error mt-1">{errors.apt}</p>}
      </Card>

      {apt && (
        <>
          <Card title={`2. Which of ${apt.patient.name}'s records?`} className="mt-3">
            {records.isLoading ? <LoadingState label="Loading records…" /> : list.length === 0 ? (
              <p className="text-[13px] text-on-surface-variant">There are no records for {apt.patient.name} yet.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {list.map((r) => (
                  <li key={r.id}>
                    <label className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant cursor-pointer">
                      <input type="checkbox" checked={picked.includes(r.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, r.id] : picked.filter((x) => x !== r.id))} className="w-4 h-4 accent-primary" />
                      <span className="min-w-0"><span className="block text-[14px] font-semibold truncate">{r.title}</span><span className="block text-[12px] text-on-surface-variant">{r.date} · {r.source}</span></span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {errors.records && <p role="alert" className="text-[12px] text-error mt-1">{errors.records}</p>}
          </Card>

          <Card title="3. Purpose and how long" className="mt-3">
            <label htmlFor="purpose" className="text-[13px] font-semibold text-on-surface-variant">Why are you sharing these?</label>
            <input id="purpose" value={purpose} maxLength={200} onChange={(e) => setPurpose(e.target.value)} placeholder="For example: review before my visit" className="mt-1 w-full h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />
            {errors.purpose && <p role="alert" className="text-[12px] text-error mt-1">{errors.purpose}</p>}
            <fieldset className="mt-3">
              <legend className="text-[13px] font-semibold text-on-surface-variant mb-1">Access ends</legend>
              {Object.entries(SHARE_EXPIRIES).map(([v, label]) => (
                <label key={v} className={`flex items-center gap-2 py-1.5 text-[14px] ${v === 'appointment_end' && !canUntilEnd ? 'opacity-50' : ''}`}>
                  <input type="radio" name="expiry" value={v} disabled={v === 'appointment_end' && !canUntilEnd} checked={expiry === v} onChange={() => setExpiry(v)} className="accent-primary" />{label}
                </label>
              ))}
            </fieldset>
          </Card>

          <Card title="4. Review" className="mt-3">
            <p className="text-[13px] text-on-surface-variant">
              You are giving <strong className="text-on-surface">{apt.doctor.name}</strong> access to {picked.filter((id) => list.some((r) => r.id === id)).length} record(s) of <strong className="text-on-surface">{apt.patient.name}</strong>, {SHARE_EXPIRIES[expiry].toLowerCase()}.
              You can stop sharing at any time, and every view is recorded in the record's access history.
            </p>
          </Card>
          <div className="mt-3"><PrimaryButton className="w-full" onClick={submit} loading={busy} loadingText="Sharing…">I agree – share these records</PrimaryButton></div>
        </>
      )}
    </PageShell>
  );
};
