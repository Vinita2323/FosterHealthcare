import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS } from '../paths';
import { Btn, Card, Chip, Field, Icon, Input, Notice, PageHead, Select, Textarea, MODES } from '../components/ui';

const STEPS = ['Personal', 'Credentials', 'Documents', 'Review'];
const LANGS = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Tamil', 'Telugu', 'Bengali', 'Malayalam', 'Urdu'];
const SPECIALTIES = ['General Medicine', 'Paediatrics', 'Gynaecology', 'Cardiology', 'Dermatology', 'Orthopaedics', 'Neurology', 'ENT', 'Psychiatry'];
const MAX = 5 * 1024 * 1024;
const OK = ['application/pdf', 'image/jpeg', 'image/png'];

export const OnboardingPage = () => {
  const { doctor, saveDraft, submitApplication, say } = useDoctor();
  const nav = useNavigate();
  const locked = ['submitted', 'under_review', 'approved'].includes(doctor.status);
  const [step, setStep] = useState(0);
  const [errs, setErrs] = useState({});
  const [fileErr, setFileErr] = useState('');
  const fileRef = useRef(null);
  const pr = doctor.profile;
  const set = (k, v) => saveDraft({ profile: { [k]: v } });
  const toggle = (k, v) => set(k, pr[k].includes(v) ? pr[k].filter((x) => x !== v) : [...pr[k], v]);

  const check = (i) => {
    const e = {};
    if (i === 0) {
      if (doctor.name.trim().length < 3) e.name = 'Enter your full name.';
      if (!pr.hospital.trim()) e.hospital = 'Add your clinic or hospital.';
    }
    if (i === 1) {
      if (!pr.qualifications.trim()) e.qualifications = 'Required.';
      if (!pr.specialty) e.specialty = 'Choose a specialisation.';
      if (!pr.regNo.trim()) e.regNo = 'Required.';
      if (!pr.council.trim()) e.council = 'Required.';
      if (!(Number(pr.experience) >= 0) || pr.experience === '') e.experience = 'Enter your years of experience.';
      if (!pr.languages.length) e.languages = 'Pick at least one language.';
      if (!(Number(pr.fee) >= 0) || pr.fee === '') e.fee = 'Enter your consultation fee.';
    }
    if (i === 2 && doctor.documents.length < 2) e.docs = 'Upload at least your registration certificate and a degree or ID.';
    setErrs(e);
    return !Object.keys(e).length;
  };
  const next = () => { if (check(step)) { setStep(step + 1); window.scrollTo({ top: 0 }); } };

  const addFiles = (list) => {
    setFileErr('');
    const good = [];
    for (const f of list) {
      if (!OK.includes(f.type)) { setFileErr(`${f.name}: only PDF, JPG or PNG files are accepted.`); continue; }
      if (f.size > MAX) { setFileErr(`${f.name}: files must be 5 MB or smaller.`); continue; }
      good.push({ name: f.name, size: f.size });
    }
    if (good.length) saveDraft({ documents: [...doctor.documents, ...good] });
  };

  const submit = () => {
    if (![0, 1, 2].every(check)) { setStep(0); return; }
    submitApplication();
    say('Application submitted for review');
    nav(DOCTOR_PATHS.status);
  };

  if (locked) return <Notice tone="indigo" icon="lock" title="Your application is already with our team">You can edit your profile from the Profile tab once approved.</Notice>;

  return (
    <div className="max-w-2xl mx-auto">
      <PageHead title="Set up your doctor profile" sub="Your progress is saved automatically as a draft." />
      <ol className="flex items-center gap-1 mb-5" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1 min-w-0">
            <div className={`h-1.5 rounded-full ${i <= step ? 'bg-brand-500' : 'bg-slate-200'}`} />
            <p className={`mt-1.5 text-[11px] font-semibold truncate ${i === step ? 'text-brand-700' : 'text-slate-400'}`}>{i + 1}. {s}</p>
          </li>
        ))}
      </ol>

      {doctor.status === 'rejected' || doctor.status === 'more_info' ? <div className="mb-4"><Notice tone="amber" icon="reviews" title="Reviewer's note">{doctor.reviewNote || 'Please update your details and resubmit.'}</Notice></div> : null}

      <Card>
        {step === 0 && (
          <div className="grid gap-3.5">
            <Field label="Full name (as on your registration)" error={errs.name}><Input value={doctor.name} onChange={(e) => saveDraft({ name: e.target.value })} placeholder="Dr. Full Name" /></Field>
            <Field label="Mobile number" hint="Verified at sign in"><Input value={doctor.phone} disabled /></Field>
            <Field label="Clinic / hospital" error={errs.hospital}><Input value={pr.hospital} onChange={(e) => set('hospital', e.target.value)} placeholder="Where you practise" /></Field>
            <Field label="Short bio (optional)"><Textarea value={pr.bio} maxLength={300} onChange={(e) => set('bio', e.target.value)} placeholder="A line or two patients will read" /></Field>
          </div>
        )}
        {step === 1 && (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Qualifications" error={errs.qualifications}><Input value={pr.qualifications} onChange={(e) => set('qualifications', e.target.value)} placeholder="MBBS, MD" /></Field></div>
            <Field label="Specialisation" error={errs.specialty}><Select value={pr.specialty} onChange={(e) => set('specialty', e.target.value)}><option value="">Choose…</option>{SPECIALTIES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Years of experience" error={errs.experience}><Input type="number" min="0" max="70" value={pr.experience} onChange={(e) => set('experience', e.target.value)} /></Field>
            <Field label="Registration number" error={errs.regNo}><Input value={pr.regNo} onChange={(e) => set('regNo', e.target.value)} /></Field>
            <Field label="Medical council" error={errs.council}><Input value={pr.council} onChange={(e) => set('council', e.target.value)} placeholder="e.g. Maharashtra Medical Council" /></Field>
            <Field label="Consultation fee (₹)" error={errs.fee}><Input type="number" min="0" value={pr.fee} onChange={(e) => set('fee', e.target.value)} /></Field>
            <div>
              <p className="block text-[12px] font-semibold text-slate-600 mb-1">Consultation modes</p>
              <div className="flex gap-1.5 flex-wrap">{Object.entries(MODES).map(([k, [l]]) => <Chip key={k} on={pr.modes.includes(k)} onClick={() => toggle('modes', k)}>{l}</Chip>)}</div>
            </div>
            <div className="sm:col-span-2">
              <p className="block text-[12px] font-semibold text-slate-600 mb-1">Languages you consult in</p>
              <div className="flex gap-1.5 flex-wrap">{LANGS.map((l) => <Chip key={l} on={pr.languages.includes(l)} onClick={() => toggle('languages', l)}>{l}</Chip>)}</div>
              {errs.languages && <p className="text-[11.5px] text-rose-600 mt-1">{errs.languages}</p>}
            </div>
          </div>
        )}
        {step === 2 && (
          <div>
            <p className="text-[13px] text-slate-600">Upload your registration certificate and a degree or government ID. PDF, JPG or PNG, up to 5 MB each. Files stay in this demo and are not uploaded anywhere.</p>
            <input ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label="Choose documents" onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
            <button type="button" onClick={() => fileRef.current.click()} className="mt-3 w-full rounded-lg border-2 border-dashed border-brand-200 bg-brand-50/50 py-8 text-center hover:bg-brand-50 transition">
              <Icon name="cloud_upload" className="text-[32px] text-brand-500" /><span className="block text-[13px] font-bold text-brand-700 mt-1">Choose files</span><span className="block text-[11.5px] text-slate-500">Registration certificate · degree · ID</span>
            </button>
            {(fileErr || errs.docs) && <p role="alert" className="text-[12px] text-rose-600 mt-2">{fileErr || errs.docs}</p>}
            <ul className="mt-3 grid gap-2">
              {doctor.documents.map((d, i) => (
                <li key={`${d.name}${i}`} className="flex items-center gap-3 rounded-lg bg-slate-50 ring-1 ring-slate-200 p-2.5">
                  <span className="w-9 h-9 rounded-lg bg-white ring-1 ring-slate-200 flex items-center justify-center text-brand-500"><Icon name={d.name.endsWith('.pdf') ? 'picture_as_pdf' : 'image'} className="text-[20px]" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[12.5px] font-semibold text-slate-800 truncate">{d.name}</span><span className="block text-[11px] text-slate-400">{(d.size / 1024).toFixed(0)} KB</span></span>
                  <button type="button" aria-label={`Remove ${d.name}`} onClick={() => saveDraft({ documents: doctor.documents.filter((_, j) => j !== i) })} className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"><Icon name="close" className="text-[18px]" /></button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-3">
            <Notice tone="indigo" icon="fact_check" title="Check before you submit">Your registration and documents will be verified. Consultations, slots and prescribing stay locked until you are approved.</Notice>
            <dl className="grid sm:grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
              {[['Name', doctor.name], ['Clinic', pr.hospital], ['Qualifications', pr.qualifications], ['Specialisation', pr.specialty], ['Registration', `${pr.regNo} · ${pr.council}`], ['Experience', `${pr.experience} years`], ['Fee', `₹${pr.fee}`], ['Languages', pr.languages.join(', ')], ['Documents', `${doctor.documents.length} file(s)`]].map(([k, v]) => (
                <div key={k} className="min-w-0"><dt className="text-[12px] font-medium text-slate-500">{k}</dt><dd className="text-slate-800 break-words">{v || '—'}</dd></div>
              ))}
            </dl>
          </div>
        )}
      </Card>

      <div className="mt-4 flex gap-2 justify-between">
        <Btn variant="ghost" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} icon="arrow_back">Back</Btn>
        {step < 3 ? <Btn onClick={next} icon="arrow_forward">Continue</Btn> : <Btn variant="success" onClick={submit} icon="send">Submit for review</Btn>}
      </div>
    </div>
  );
};
