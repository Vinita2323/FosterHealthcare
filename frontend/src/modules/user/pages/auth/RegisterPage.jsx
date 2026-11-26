import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { USER_PATHS } from '../../paths';
import { useHealth } from '../../context/HealthContext';
import { authService, normalizePhone } from '../../services/authService';
import { FormField, SubmitButton, FormAlert } from '../../components/auth/FormField';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const passwordChecks = (password) => [
  { label: '8+ characters', ok: password.length >= 8 },
  { label: 'A letter', ok: /[A-Za-z]/.test(password) },
  { label: 'A number', ok: /\d/.test(password) }
];

const validate = (form) => {
  const errors = {};
  const name = form.name.trim();
  if (name.length < 2) errors.name = 'Enter your full name.';
  else if (!/^[\p{L} .'-]+$/u.test(name)) errors.name = 'Name can only contain letters, spaces, . \' and -';

  const phone = form.phone.replace(/\D/g, '');
  if (!phone) errors.phone = 'Enter your mobile number.';
  else if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number.';

  if (!form.email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address.';

  if (!form.password) errors.password = 'Create a password.';
  else if (!passwordChecks(form.password).every((c) => c.ok))
    errors.password = 'Use at least 8 characters with a letter and a number.';

  if (!form.confirmPassword) errors.confirmPassword = 'Re-enter your password.';
  else if (form.confirmPassword !== form.password) errors.confirmPassword = 'Passwords do not match.';

  if (!form.acceptTerms) errors.acceptTerms = 'Please accept the Terms and Privacy Policy to continue.';
  return errors;
};

export const RegisterPage = () => {
  const { startSession } = useHealth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || USER_PATHS.home;
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false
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
    try {
      const session = await authService.register({
        name: form.name,
        email: form.email,
        phone: normalizePhone(form.phone),
        password: form.password
      });
      startSession(session, { isNewAccount: true });
      navigate(from, { replace: true });
    } catch (err) {
      if (err.field) setErrors({ [err.field]: err.message });
      else setFormError(err.message || 'Could not create your account. Please try again.');
      setLoading(false);
    }
  };

  const checks = passwordChecks(form.password);

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-2xl lg:text-[28px] leading-tight font-bold tracking-tight text-on-surface">Create your account</h1>
        <p className="text-[15px] text-on-surface-variant mt-1.5">Book doctors, order medicines and track lab reports in one place.</p>
      </div>

      <FormAlert message={formError} />

      <FormField
        id="name"
        label="Full name"
        icon="badge"
        value={form.name}
        onChange={setField('name')}
        error={errors.name}
        autoComplete="name"
        placeholder="Enter your full name"
        maxLength={60}
        autoFocus
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
        <FormField
          id="email"
          label="Email"
          icon="mail"
          type="email"
          value={form.email}
          onChange={setField('email')}
          error={errors.email}
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
        />
      </div>

      <div className="flex flex-col gap-2">
        <FormField
          id="password"
          label="Password"
          icon="lock"
          type="password"
          value={form.password}
          onChange={setField('password')}
          error={errors.password}
          autoComplete="new-password"
          placeholder="Create a password"
        />
        <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Password requirements">
          {checks.map((c) => (
            <li
              key={c.label}
              className={`flex items-center gap-1 text-xs font-medium ${c.ok ? 'text-primary' : 'text-on-surface-variant'}`}
            >
              <span className="material-symbols-outlined text-[14px]">{c.ok ? 'check_circle' : 'radio_button_unchecked'}</span>
              {c.label}
            </li>
          ))}
        </ul>
      </div>

      <FormField
        id="confirmPassword"
        label="Confirm password"
        icon="lock_reset"
        type="password"
        value={form.confirmPassword}
        onChange={setField('confirmPassword')}
        error={errors.confirmPassword}
        autoComplete="new-password"
        placeholder="Re-enter your password"
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="acceptTerms" className="flex items-start gap-2.5 cursor-pointer">
          <input
            id="acceptTerms"
            type="checkbox"
            checked={form.acceptTerms}
            onChange={(e) => setField('acceptTerms')(e.target.checked)}
            aria-invalid={!!errors.acceptTerms}
            className="mt-0.5 w-4 h-4 accent-[#006861] shrink-0"
          />
          <span className="text-sm text-on-surface-variant">
            I agree to the <span className="font-semibold text-primary">Terms of Service</span> and{' '}
            <span className="font-semibold text-primary">Privacy Policy</span>, and consent to my health data being stored
            securely.
          </span>
        </label>
        {errors.acceptTerms && (
          <p className="text-xs font-medium text-error flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {errors.acceptTerms}
          </p>
        )}
      </div>

      <SubmitButton loading={loading} loadingText="Creating account...">
        Create Account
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
