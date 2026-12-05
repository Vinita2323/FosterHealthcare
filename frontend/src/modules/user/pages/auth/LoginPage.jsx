import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { USER_PATHS, fromPath } from '../../paths';
import { useAuth } from '../../context/contexts';
import { DEMO_ACCOUNT } from '../../services/authService';
import { API_ADAPTER, authApi, errorMessage } from '../../services/api';
import { toChallenge } from '../../utils/otp';
import { FormField, SubmitButton, FormAlert } from '../../components/auth/FormField';

const validatePassword = ({ identifier, password }) => {
  const errors = {};
  const id = identifier.trim();
  if (!id) {
    errors.identifier = 'Enter your email or mobile number.';
  } else if (!id.includes('@') && id.replace(/\D/g, '').length < 10) {
    errors.identifier = 'Enter a valid email or 10-digit mobile number.';
  }
  if (!password) errors.password = 'Enter your password.';
  return errors;
};

const TabButton = ({ active, onClick, children }) => (
  <button
    type="button"
    role="tab"
    aria-selected={active}
    onClick={onClick}
    className={`flex-1 h-10 rounded-lg text-sm font-semibold transition-colors ${
      active ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
    }`}
  >
    {children}
  </button>
);

export const LoginPage = () => {
  const { login, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = fromPath(location);
  const [mode, setMode] = useState('otp');
  const [form, setForm] = useState({ phone: '', identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const setField = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError('');
  };

  const sendCode = async (e) => {
    e.preventDefault();
    const phone = form.phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setErrors({ phone: 'Enter a valid 10-digit Indian mobile number.' });
      return;
    }
    setLoading(true);
    try {
      const challenge = toChallenge(await authApi.requestOtp({ phone, purpose: 'login' }));
      navigate(USER_PATHS.verifyOtp, { state: { purpose: 'login', phone, challenge, from: location.state?.from } });
    } catch (err) {
      if (err?.field === 'phone') setErrors({ phone: err.message });
      else setFormError(errorMessage(err, 'Could not send the code. Please try again.'));
      setLoading(false);
    }
  };

  const loginWithPassword = async (e) => {
    e.preventDefault();
    const nextErrors = validatePassword(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      await login({ identifier: form.identifier, password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(errorMessage(err, 'Could not log in. Please try again.'));
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setForm({ phone: DEMO_ACCOUNT.phone, identifier: DEMO_ACCOUNT.phone, password: DEMO_ACCOUNT.password });
    setErrors({});
    setFormError('');
  };

  const switchMode = (next) => {
    setMode(next);
    setErrors({});
    setFormError('');
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-2xl lg:text-[28px] leading-tight font-bold tracking-tight text-on-surface">Log in to your account</h1>
        <p className="text-[15px] text-on-surface-variant mt-1.5">Welcome back! Please enter your details.</p>
      </div>

      {sessionExpired && (
        <div role="status" className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 text-amber-900 text-sm border border-amber-200">
          <span className="material-symbols-outlined text-[18px] shrink-0">schedule</span>
          <span>
            <strong>Session expired.</strong> For your safety you were logged out. Log in again to continue where you left off.
          </span>
        </div>
      )}
      {location.state?.notice && (
        <div role="status" className="flex items-start gap-2 p-3 rounded-xl bg-primary/10 text-on-surface text-sm">
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0">check_circle</span>
          <span>{location.state.notice}</span>
        </div>
      )}

      <div role="tablist" aria-label="Log in method" className="flex gap-1 p-1 rounded-xl bg-surface-container">
        <TabButton active={mode === 'otp'} onClick={() => switchMode('otp')}>Mobile + OTP</TabButton>
        <TabButton active={mode === 'password'} onClick={() => switchMode('password')}>Password</TabButton>
      </div>

      <FormAlert message={formError} />

      {mode === 'otp' ? (
        <form onSubmit={sendCode} noValidate className="flex flex-col gap-4">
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
            autoFocus
            hint="We'll send a 6-digit code to this number."
          />
          <SubmitButton loading={loading} loadingText="Sending code...">
            Send code
          </SubmitButton>
        </form>
      ) : (
        <form onSubmit={loginWithPassword} noValidate className="flex flex-col gap-4">
          <FormField
            id="identifier"
            label="Email or mobile number"
            icon="person"
            value={form.identifier}
            onChange={setField('identifier')}
            error={errors.identifier}
            autoComplete="username"
            placeholder="Enter email or mobile number"
            autoFocus
          />
          <FormField
            id="password"
            label="Password"
            icon="lock"
            type="password"
            value={form.password}
            onChange={setField('password')}
            error={errors.password}
            autoComplete="current-password"
            placeholder="Enter your password"
            labelAction={
              <Link to={USER_PATHS.forgotPassword} className="text-[13px] font-semibold text-primary hover:underline">
                Forgot password?
              </Link>
            }
          />
          <SubmitButton loading={loading} loadingText="Logging in...">
            Log In
          </SubmitButton>
        </form>
      )}

      {API_ADAPTER === 'mock' && (
        <button
          type="button"
          onClick={fillDemo}
          className="w-full h-11 rounded-xl border border-[#d5dde3] bg-white text-sm font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
        >
          Fill in demo account
        </button>
      )}

      <p className="text-sm text-center text-on-surface-variant pt-2">
        Don&apos;t have an account?{' '}
        <Link to={USER_PATHS.register} state={location.state} className="font-semibold text-primary hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
};
