import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { DEMO_MODE, DEMO_OTP, useDoctor } from '../context/DoctorContext';
import { DOCTOR_PATHS } from '../paths';
import { Btn, Field, Icon, Input, Select } from '../components/ui';

const COUNCILS = ['National Medical Commission (NMC)', 'Andhra Pradesh Medical Council', 'Delhi Medical Council', 'Gujarat Medical Council', 'Karnataka Medical Council', 'Kerala Medical Council', 'Madhya Pradesh Medical Council', 'Maharashtra Medical Council', 'Rajasthan Medical Council', 'Tamil Nadu Medical Council', 'Telangana State Medical Council', 'Uttar Pradesh Medical Council', 'West Bengal Medical Council', 'Other state medical council'];
const SPECIALTIES = ['General Medicine', 'Paediatrics', 'Gynaecology', 'Cardiology', 'Dermatology', 'Orthopaedics', 'Neurology', 'ENT', 'Psychiatry', 'Other'];
const BLANK = { name: '', phone: '', email: '', specialty: '', regNo: '', council: '', terms: false, practitioner: false };

export const LoginPage = () => {
  const { login, exists, regTaken } = useDoctor();
  const nav = useNavigate();
  const [mode, setMode] = useState('signin');
  const [step, setStep] = useState('form');
  const [f, setF] = useState(BLANK);
  const [otp, setOtp] = useState('');
  const [errs, setErrs] = useState({});
  const [wait, setWait] = useState(0);
  const set = (k, v) => { setF({ ...f, [k]: v }); setErrs({ ...errs, [k]: '', form: '' }); };
  const signup = mode === 'signup';

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const validate = () => {
    const e = {};
    if (!/^[6-9]\d{9}$/.test(f.phone)) e.phone = 'Enter a valid 10-digit Indian mobile number.';
    else if (signup && exists(f.phone)) e.phone = 'This number already has an account. Please sign in.';
    else if (!signup && !exists(f.phone)) e.phone = 'No account found for this number. Please sign up first.';
    if (signup) {
      if (f.name.trim().split(/\s+/).length < 2) e.name = 'Enter your full name, as on your registration certificate.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) e.email = 'Enter a valid email address.';
      if (!f.specialty) e.specialty = 'Choose your specialisation.';
      if (!f.council) e.council = 'Choose your registration council.';
      if (!/^[A-Za-z0-9\-/]{4,20}$/.test(f.regNo.trim())) e.regNo = 'Enter your medical registration number (letters, numbers, - or /).';
      else if (f.council && regTaken(f.regNo, f.council)) e.regNo = 'This registration number is already registered. Contact support if this is you.';
      if (!f.practitioner) e.practitioner = 'Please confirm this to continue.';
      if (!f.terms) e.terms = 'Please accept the terms and privacy policy.';
    }
    setErrs(e);
    return !Object.keys(e).length;
  };

  const send = (ev) => { ev.preventDefault(); if (validate()) { setStep('otp'); setWait(30); setOtp(''); } };
  const verify = (ev) => {
    ev.preventDefault();
    const r = login(f.phone, otp, signup ? { name: f.name.trim(), email: f.email.trim(), specialty: f.specialty, regNo: f.regNo.trim(), council: f.council } : null);
    if (!r.ok) return setErrs({ otp: r.error });
    nav(r.doctor.status === 'draft' ? DOCTOR_PATHS.onboarding : DOCTOR_PATHS.home, { replace: true });
  };
  const goBack = () => {
    if (step === 'otp') { setStep('form'); setErrs({}); return; }
    if (signup) { switchMode(); return; }
    if (window.history.length > 1) nav(-1); else nav('/user');
  };
  const switchMode = () => { setMode(signup ? 'signin' : 'signup'); setErrs({}); setStep('form'); };

  return (
    <div className="min-h-screen bg-[#f0f4f8] px-4 py-8 flex items-start sm:items-center justify-center">
      <div className="w-full max-w-md">
        <div className="rounded-xl bg-white p-5 sm:p-6 border border-[#cfd8e3] ring-1 ring-slate-900/5">
          <button type="button" onClick={goBack} aria-label="Go back" className="-mt-1 -ml-1 mb-1 h-9 pr-3 pl-1.5 rounded-lg inline-flex items-center gap-1 text-[13px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-brand-600"><Icon name="arrow_back" className="text-[20px]" />Back</button>
          <img src="/FosterHealthcare%20Logo.png" alt="Foster Healthcare" className="mx-auto h-20 w-auto object-contain mb-3" />
          <h1 className="text-[20px] font-bold text-slate-900 text-center">{step === 'otp' ? 'Verify your mobile number' : signup ? 'Register as a doctor' : 'Doctor sign in'}</h1>
          <p className="text-[12.5px] text-slate-500 mt-1 text-center">
            {step === 'otp' ? `We sent a 6-digit code to +91 ${f.phone}.` : signup ? 'For registered medical practitioners. Your registration is verified before you can consult.' : 'Enter your registered mobile number.'}
          </p>

          {step === 'form' ? (
            <form onSubmit={send} className="mt-5 grid gap-3.5" noValidate>
              {signup && (
                <>
                  <Field label="Full name (as on registration)" error={errs.name}><Input autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Dr. First Last" /></Field>
                  <Field label="Email address" error={errs.email}><Input type="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="you@hospital.com" /></Field>
                </>
              )}
              <Field label="Mobile number" error={errs.phone}>
                <div className="flex gap-2"><span className="h-10 px-3 rounded-lg bg-slate-100 ring-1 ring-slate-200 flex items-center text-[13px] font-semibold text-slate-600">+91</span>
                  <Input inputMode="numeric" autoComplete="tel-national" maxLength={10} value={f.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))} placeholder="10-digit number" /></div>
              </Field>
              {signup && (
                <>
                  <Field label="Specialisation" error={errs.specialty}><Select value={f.specialty} onChange={(e) => set('specialty', e.target.value)}><option value="">Choose…</option>{SPECIALTIES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
                  <Field label="Registration council" error={errs.council}><Select value={f.council} onChange={(e) => set('council', e.target.value)}><option value="">Choose…</option>{COUNCILS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                  <Field label="Medical registration number" error={errs.regNo} hint="You will upload your certificate in the next step."><Input value={f.regNo} onChange={(e) => set('regNo', e.target.value)} placeholder="e.g. MP-48213" /></Field>
                  <div className="grid gap-2.5 pt-1">
                    <label className="flex gap-2.5 text-[12.5px] text-slate-600 leading-snug cursor-pointer"><input type="checkbox" checked={f.practitioner} onChange={(e) => set('practitioner', e.target.checked)} className="mt-0.5 w-4 h-4 accent-brand-600 shrink-0" />I confirm that I am a registered medical practitioner and the details above are true.</label>
                    {errs.practitioner && <p className="text-[11.5px] text-rose-600 -mt-1.5">{errs.practitioner}</p>}
                    <label className="flex gap-2.5 text-[12.5px] text-slate-600 leading-snug cursor-pointer"><input type="checkbox" checked={f.terms} onChange={(e) => set('terms', e.target.checked)} className="mt-0.5 w-4 h-4 accent-brand-600 shrink-0" />I agree to the Terms of Use and Privacy Policy, including how patient information may be accessed for my consultations.</label>
                    {errs.terms && <p className="text-[11.5px] text-rose-600 -mt-1.5">{errs.terms}</p>}
                  </div>
                </>
              )}
              <Btn type="submit" className="w-full h-11" icon="sms">{signup ? 'Register & send code' : 'Send code'}</Btn>
              <p className="text-center text-[12.5px] text-slate-500">
                {signup ? 'Already registered? ' : 'New to Foster? '}
                <button type="button" onClick={switchMode} className="font-bold text-brand-600 hover:underline">{signup ? 'Sign in' : 'Register as a doctor'}</button>
              </p>
            </form>
          ) : (
            <form onSubmit={verify} className="mt-5 grid gap-3.5">
              <Field label="6-digit code" error={errs.otp} hint={DEMO_MODE ? `Demo build: no SMS is sent. Use ${DEMO_OTP}.` : undefined}>
                <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '')); setErrs({}); }} className="tracking-[.4em] text-center text-[16px] font-bold" autoFocus />
              </Field>
              <Btn type="submit" className="w-full h-11" disabled={otp.length !== 6}>{signup ? 'Verify & create account' : 'Verify & sign in'}</Btn>
              <div className="flex items-center justify-between text-[12.5px]">
                <button type="button" onClick={() => { setStep('form'); setErrs({}); }} className="font-semibold text-brand-600">Change details</button>
                {wait > 0 ? <span className="text-slate-400">Resend in {wait}s</span> : <button type="button" onClick={() => setWait(30)} className="font-semibold text-brand-600">Resend code</button>}
              </div>
            </form>
          )}
          <p className="mt-4 text-[11px] text-slate-400 text-center flex items-center justify-center gap-1"><Icon name="lock" className="text-[13px]" />Your details are used only to verify your registration.</p>
        </div>
      </div>
    </div>
  );
};
