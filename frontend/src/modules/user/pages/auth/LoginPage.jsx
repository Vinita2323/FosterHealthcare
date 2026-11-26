import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { USER_PATHS } from '../../paths';
import { useHealth } from '../../context/HealthContext';
import { authService, DEMO_ACCOUNT } from '../../services/authService';
import { FormField, SubmitButton, FormAlert } from '../../components/auth/FormField';

const validate = ({ identifier, password }) => {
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

export const LoginPage = () => {
  const { startSession } = useHealth();
  const navigate = useNavigate();
  const location = useLocation();
  // Page the user tried to open before being sent to login (set by RequireAuth).
  const from = location.state?.from?.pathname || USER_PATHS.home;
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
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
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      const session = await authService.login(form);
      startSession(session);
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(err.message || 'Could not log in. Please try again.');
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setForm({ identifier: DEMO_ACCOUNT.phone, password: DEMO_ACCOUNT.password });
    setErrors({});
    setFormError('');
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-2xl lg:text-[28px] leading-tight font-bold tracking-tight text-on-surface">Log in to your account</h1>
        <p className="text-[15px] text-on-surface-variant mt-1.5">Welcome back! Please enter your details.</p>
      </div>

      <FormAlert message={formError} />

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

      <div className="flex flex-col gap-1.5">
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
            <button
              type="button"
              onClick={() => setNotice('Password reset needs a backend email service — not available in this demo yet.')}
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              Forgot password?
            </button>
          }
        />
        {notice && <p className="text-xs text-on-surface-variant">{notice}</p>}
      </div>

      <SubmitButton loading={loading} loadingText="Logging in...">
        Log In
      </SubmitButton>

      <button
        type="button"
        onClick={fillDemo}
        className="w-full h-11 rounded-xl border border-[#d5dde3] bg-white text-sm font-medium text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
      >
        Fill in demo account
      </button>

      <p className="text-sm text-center text-on-surface-variant pt-4">
        Don&apos;t have an account?{' '}
        <Link to={USER_PATHS.register} state={location.state} className="font-semibold text-primary hover:underline">
          Sign up
        </Link>
      </p>
    </form>
  );
};
