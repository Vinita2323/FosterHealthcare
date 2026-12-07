import React, { useState } from 'react';
import { Link } from 'react-router';
import { useHospitals, useSevaProgrammes } from '../../hooks/queries';
import { HEALTH_HELPLINE, SCHEMES, VOLUNTEER_REFERRALS } from '../../constants/civic';
import { Card, PageShell } from '../../components/common/PageShell';
import { USER_PATHS, hospitalPath, schemePath, sevaApplyPath } from '../../paths';
import { AVAILABILITY, availabilityText } from './sevaConfig';

const NEEDS = [
  { id: 'doctor', label: 'A doctor', icon: 'stethoscope' },
  { id: 'medicines', label: 'Medicines', icon: 'medication' },
  { id: 'tests', label: 'Tests', icon: 'biotech' },
  { id: 'treatment', label: 'Hospital treatment', icon: 'local_hospital' },
  { id: 'emergency', label: 'Emergency', icon: 'e911_emergency' }
];
const QUESTION = {
  doctor: 'Is it for a child under 12?',
  medicines: 'Do you already have a prescription?',
  tests: 'Has a doctor asked for the test?',
  treatment: 'Is the treatment already planned by a doctor?'
};
const SCHEME_FOR = { doctor: ['esanjeevani'], medicines: ['janaushadhi'], tests: ['aam'], treatment: ['pmjay'] };
const SERVICE_FOR = { doctor: 'opd', medicines: 'opd', tests: 'imaging', treatment: 'inpatient' };

const Results = ({ need, place, answer }) => {
  const programmes = useSevaProgrammes();
  const hospitals = useHospitals({ type: 'government', service: SERVICE_FOR[need] });
  const wanted = { doctor: 'consultation', medicines: 'medicine', tests: null, treatment: 'treatment' }[need];
  const programme = programmes.data?.find((p) => p.kind === wanted);
  const schemes = SCHEMES.filter((s) => (SCHEME_FOR[need] ?? []).includes(s.id));

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-on-surface-variant">Help for: <strong>{NEEDS.find((n) => n.id === need).label}</strong>{place ? ` near ${place}` : ''}{answer ? ` · ${QUESTION[need]} ${answer}` : ''}</p>

      <Card title="Programmes you may use">
        {!programmes.data ? <p className="text-[13px] text-on-surface-variant">Checking programmes…</p> : !programme ? <p className="text-[13px]">There is no programme for this need right now.</p> : (
          <div>
            <p className="text-[14px] font-semibold">{programme.name} <span className="text-[12px] font-normal text-on-surface-variant">· {availabilityText(programme)}</span></p>
            {AVAILABILITY[programme.availability].act
              ? <Link to={programme.link ?? sevaApplyPath(programme.id)} className="inline-flex mt-2 h-10 px-4 items-center rounded-xl bg-primary text-on-primary text-[13px] font-semibold">{programme.link ? 'See sponsored doctors' : 'Apply'}</Link>
              : <p className="text-[12px] text-on-surface-variant mt-1">You cannot apply to this programme right now.</p>}
            <p className="text-[11px] text-on-surface-variant mt-1">Being listed here does not mean help is guaranteed.</p>
          </div>
        )}
      </Card>

      {schemes.length > 0 && (
        <Card title="Government schemes">
          <ul className="flex flex-col gap-1.5">{schemes.map((s) => <li key={s.id}><Link className="text-[14px] font-semibold text-primary" to={schemePath(s.id)}>{s.name}</Link><span className="block text-[12px] text-on-surface-variant">{s.short}</span></li>)}</ul>
        </Card>
      )}

      <Card title="Government facilities">
        {!hospitals.data ? <p className="text-[13px] text-on-surface-variant">Loading…</p> : hospitals.data.length === 0 ? <p className="text-[13px]">No government facility with this service is listed.</p> : (
          <ul className="flex flex-col gap-1.5">{hospitals.data.map((h) => <li key={h.id} className="text-[13px]"><Link className="font-semibold text-primary" to={hospitalPath(h.id)}>{h.name}</Link> <span className="text-on-surface-variant">· {h.distanceKm} km · not verified (sample)</span></li>)}</ul>
        )}
      </Card>

      <Card title="Get help from a volunteer or NGO">
        {VOLUNTEER_REFERRALS.length === 0 ? (
          <p className="text-[13px]">No volunteer or NGO partner is connected yet. You can call the <a className="text-primary font-semibold" href={`tel:${HEALTH_HELPLINE.number}`}>health helpline {HEALTH_HELPLINE.number}</a> (available in many states) to ask about local help.</p>
        ) : (
          <ul className="flex flex-col gap-2">{VOLUNTEER_REFERRALS.map((v) => <li key={v.id} className="text-[13px]"><strong>{v.name}</strong> {v.phone && <a className="text-primary font-semibold" href={`tel:${v.phone}`}>{v.phone}</a>}</li>)}</ul>
        )}
      </Card>
    </div>
  );
};

/** /user/seva/zero-money — a short guided flow. It never asks about income or asks for proof of poverty. */
export const ZeroMoneyPage = () => {
  const [need, setNeed] = useState('');
  const [place, setPlace] = useState('');
  const [answer, setAnswer] = useState('');
  const [step, setStep] = useState(1);

  return (
    <PageShell title="Zero Money Healthcare" subtitle="Tell us what you need and we will show where help may be found" back={{ to: USER_PATHS.seva, label: 'Seva Healthcare' }}>
      <p className="text-[12px] text-on-surface-variant mb-3">We do not ask about your income or ask you to prove you are poor.</p>
      {step === 1 && (
        <Card title="What help do you need?">
          <div role="radiogroup" aria-label="Help needed" className="grid grid-cols-2 gap-2">
            {NEEDS.map((n) => (
              <button key={n.id} type="button" aria-pressed={need === n.id} onClick={() => setNeed(n.id)} className={`h-14 rounded-xl border text-[14px] font-semibold flex items-center gap-2 px-3 ${need === n.id ? 'border-primary bg-primary/5' : 'border-outline-variant'}`}><span className="material-symbols-outlined text-[20px]">{n.icon}</span>{n.label}</button>
            ))}
          </div>
          {need === 'emergency' && <Link to={USER_PATHS.emergency} className="mt-3 flex h-12 items-center justify-center rounded-xl bg-error text-white font-bold">Go to emergency help</Link>}
          {need && need !== 'emergency' && <button type="button" onClick={() => setStep(2)} className="mt-3 h-11 w-full rounded-xl bg-primary text-on-primary text-sm font-semibold">Next</button>}
        </Card>
      )}
      {step === 2 && (
        <Card title="Where are you?">
          <label htmlFor="zm-place" className="text-[13px] font-semibold text-on-surface-variant">Area, town or pincode (optional)</label>
          <input id="zm-place" value={place} maxLength={80} onChange={(e) => setPlace(e.target.value)} className="mt-1 w-full h-11 rounded-xl border border-outline-variant bg-white px-3 text-[14px]" />
          <p className="text-[12px] font-semibold mt-3">{QUESTION[need]}</p>
          <div className="flex gap-2 mt-1">{['Yes', 'No'].map((a) => <button key={a} type="button" aria-pressed={answer === a} onClick={() => setAnswer(a)} className={`h-10 px-5 rounded-xl text-[13px] font-semibold border ${answer === a ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant'}`}>{a}</button>)}</div>
          <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" onClick={() => setStep(1)} className="h-11 rounded-xl bg-surface-container text-sm font-semibold">Back</button><button type="button" onClick={() => setStep(3)} className="h-11 rounded-xl bg-primary text-on-primary text-sm font-semibold">Show help</button></div>
        </Card>
      )}
      {step === 3 && (
        <>
          <Results need={need} place={place} answer={answer} />
          <button type="button" onClick={() => { setStep(1); setNeed(''); setAnswer(''); }} className="mt-3 h-10 px-4 rounded-xl bg-surface-container text-[13px] font-semibold">Start again</button>
        </>
      )}
    </PageShell>
  );
};
