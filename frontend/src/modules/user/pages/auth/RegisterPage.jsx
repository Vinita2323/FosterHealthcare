import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { USER_PATHS } from '../../paths';
import { authApi, errorMessage } from '../../services/api';
import { CONSENTS, CONSENT_TYPES, DATA_NOTICE, GENDERS, LANGUAGES } from '../../constants/config';
import { isValidDob } from '../../utils/age';
import { toChallenge } from '../../utils/otp';
import { CheckField, FormField, SelectField, SubmitButton, FormAlert } from '../../components/auth/FormField';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const passwordChecks = (password) => [
  { label: '8+ characters', ok: password.length >= 8 },
  { label: 'A letter', ok: /[A-Za-z]/.test(password) },
  { label: 'A number', ok: /\d/.test(password) }
];

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const validate = (form) => {
  const errors = {};
  const name = form.name.trim();
  if (name.length < 2) errors.name = 'Enter your full name.';
  else if (!/^[\p{L} .'-]+$/u.test(name)) errors.name = 'Name can only contain letters, spaces, . \' and -';

  const phone = form.phone.replace(/\D/g, '');
  if (!phone) errors.phone = 'Enter your mobile number.';
  else if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number.';

  if (!form.dob) errors.dob = 'Enter your date of birth.';
  else if (!isValidDob(form.dob)) errors.dob = 'Enter a valid date of birth.';

  if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address.';

  if (form.password) {
    if (!passwordChecks(form.password).every((c) => c.ok)) errors.password = 'Use at least 8 characters with a letter and a number.';
    if (form.confirmPassword !== form.password) errors.confirmPassword = 'Passwords do not match.';
  }

  if (!form.terms) errors.terms = 'Please accept the Terms and Privacy Policy to continue.';
  if (!form.healthData) errors.healthData = 'We need your agreement to store health information to set up your account.';
  return errors;
};

export const RegisterPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    dob: '',
    gender: '',
    email: '',
    language: 'English',
    password: '',
    confirmPassword: '',
    terms: false,
    healthData: false,
    notifications: false
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const setField = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      document.getElementById(Object.keys(nextErrors)[0])?.focus();
      return;
    }

    setLoading(true);
    const phone = form.phone.replace(/\D/g, '');
    try {
      const challenge = toChallenge(await authApi.requestOtp({ phone, purpose: 'register' }));
      const payload = {
        name: form.name,
        phone,
        dob: form.dob,
        gender: form.gender || null,
        email: form.email.trim() || null,
        language: form.language,
        password: form.password || null,
        consents: {
          [CONSENT_TYPES.TERMS]: form.terms,
          [CONSENT_TYPES.HEALTH_DATA]: form.healthData,
          [CONSENT_TYPES.NOTIFICATIONS]: form.notifications
        }
      };
      navigate(USER_PATHS.verifyOtp, { state: { purpose: 'register', phone, challenge, payload, from: location.state?.from } });
    } catch (err) {
      if (err?.field) setErrors({ [err.field]: err.message });
      else setFormError(errorMessage(err, 'Could not send the code. Please try again.'));
      setLoading(false);
    }
  };

  const checks = passwordChecks(form.password);
  const consentText = (type) => CONSENTS.find((c) => c.type === type);

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-center text-[20px] lg:text-[26px] leading-tight font-bold tracking-tight text-on-surface">Create your account</h1>
        <p className="text-center text-[13px] text-on-surface-variant mt-1">We&apos;ll verify your mobile number with a one-time code.</p>
      </div>

      <FormAlert message={formError} />

      <FormField id="name" label="Full name" icon="badge" value={form.name} onChange={setField('name')} error={errors.name} autoComplete="name" placeholder="Enter your full name" maxLength={60} autoFocus />

      <FormField
        id="phone"
        label="Mobile number"
        icon="call"
        type="tel"
        prefix="+91"
        value={form.phone}
        onChange={(v) => setField('phone')(v.replace(/[^\d ]/g, ''))}
        error={errors.phone}
        autoComplete="tel-national"
        inputMode="numeric"
        placeholder="98765 43210"
        maxLength={11}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField id="dob" label="Date of birth" icon="cake" type="date" value={form.dob} onChange={setField('dob')} error={errors.dob} autoComplete="bday" max={todayIso()} />
        <SelectField id="gender" label="Gender (optional)" icon="wc" value={form.gender} onChange={setField('gender')} options={GENDERS} placeholder="Prefer not to say" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField id="email" label="Email (optional)" icon="mail" type="email" value={form.email} onChange={setField('email')} error={errors.email} autoComplete="email" inputMode="email" placeholder="you@example.com" />
        <SelectField id="language" label="Preferred language" icon="translate" value={form.language} onChange={setField('language')} options={LANGUAGES} placeholder="English" />
      </div>

      <details className="rounded-xl border border-surface-container px-3 py-2.5">
        <summary className="text-[13px] font-semibold text-on-surface-variant cursor-pointer">Set a password (optional)</summary>
        <div className="flex flex-col gap-3 mt-3">
          <p className="text-xs text-on-surface-variant">You can always log in with a code sent to your mobile. A password is an extra option.</p>
          <FormField id="password" label="Password" icon="lock" type="password" value={form.password} onChange={setField('password')} error={errors.password} autoComplete="new-password" placeholder="Create a password" />
          <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Password requirements">
            {checks.map((c) => (
              <li key={c.label} className={`flex items-center gap-1 text-xs font-medium ${c.ok ? 'text-primary' : 'text-on-surface-variant'}`}>
                <span className="material-symbols-outlined text-[14px]">{c.ok ? 'check_circle' : 'radio_button_unchecked'}</span>
                {c.label}
              </li>
            ))}
          </ul>
          <FormField id="confirmPassword" label="Confirm password" icon="lock_reset" type="password" value={form.confirmPassword} onChange={setField('confirmPassword')} error={errors.confirmPassword} autoComplete="new-password" placeholder="Re-enter your password" />
        </div>
      </details>

      <section aria-label="What we collect and why" className="rounded-xl bg-surface-container-low p-3">
        <h2 className="text-[13px] font-bold text-on-surface mb-1.5 flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px] text-primary">privacy_tip</span>
          Your information
        </h2>
        <ul className="text-xs text-on-surface-variant flex flex-col gap-1 list-disc pl-4">
          {DATA_NOTICE.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-3">
        <CheckField id="terms" checked={form.terms} onChange={setField('terms')} error={errors.terms}>
          {consentText('terms').text} <span className="text-error">*</span>
        </CheckField>
        <CheckField id="healthData" checked={form.healthData} onChange={setField('healthData')} error={errors.healthData}>
          {consentText('healthData').text} <span className="text-error">*</span>
        </CheckField>
        <CheckField id="notifications" checked={form.notifications} onChange={setField('notifications')}>
          {consentText('notifications').text} <span className="text-xs">(optional)</span>
        </CheckField>
      </div>

      <SubmitButton loading={loading} loadingText="Sending code...">
        Continue
      </SubmitButton>

      <p className="text-sm text-center text-on-surface-variant pt-2">
        Already have an account?{' '}
        <Link to={USER_PATHS.login} state={location.state} className="font-semibold text-primary hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
};
