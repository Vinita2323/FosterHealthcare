import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { USER_PATHS } from '../../paths';
import { useAuth } from '../../context/contexts';
import { DEMO_ACCOUNT } from '../../services/authService';
import { API_ADAPTER, authApi, errorMessage } from '../../services/api';
import { toChallenge } from '../../utils/otp';
import { FormField, SubmitButton, FormAlert } from '../../components/auth/FormField';

export const LoginPage = () => {
  const { sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  // Demo helper (mock mode only): open /user/login?demo=1 to have the demo account's number filled in.
  const [form, setForm] = useState({ phone: API_ADAPTER === 'mock' && params.get('demo') === '1' ? DEMO_ACCOUNT.phone : '' });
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

  return (
    <div className="flex flex-col gap-3">
      <div className="text-center">
        <h1 className="text-[20px] lg:text-[26px] leading-tight font-bold tracking-tight text-on-surface">Log in to your account</h1>
        <p className="text-[13px] text-on-surface-variant mt-1">Welcome back! Please enter your details.</p>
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

      <FormAlert message={formError} />

      <form onSubmit={sendCode} noValidate className="flex flex-col gap-3">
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

      <p className="text-[13px] text-center text-on-surface-variant">
        Don&apos;t have an account?{' '}
        <Link to={USER_PATHS.register} state={location.state} className="font-semibold text-primary hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
};
