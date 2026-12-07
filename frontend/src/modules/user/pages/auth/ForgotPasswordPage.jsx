import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { USER_PATHS } from '../../paths';
import { ApiError, authApi, errorMessage } from '../../services/api';
import { toChallenge } from '../../utils/otp';
import { FormAlert, FormField, SubmitButton } from '../../components/auth/FormField';
import { OtpPanel } from '../../components/auth/OtpPanel';

const passwordProblem = (password, confirm) => {
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Use at least 8 characters with a letter and a number.';
  }
  return password !== confirm ? 'Passwords do not match.' : '';
};

/** /user/forgot-password — a code to your registered mobile number, then a new password. */
export const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(null); // { phone, challenge }
  const [passwords, setPasswords] = useState({ next: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');

  const sendCode = async (e) => {
    e.preventDefault();
    const phone = phoneInput.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setPhoneError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setLoading(true);
    try {
      setSent({ phone, challenge: toChallenge(await authApi.requestOtp({ phone, purpose: 'reset' })) });
    } catch (err) {
      if (err?.field === 'phone') setPhoneError(err.message);
      else setFormError(errorMessage(err, 'Could not send the code. Please try again.'));
      setLoading(false);
    }
  };

  const reset = async (otp) => {
    const problem = passwordProblem(passwords.next, passwords.confirm);
    if (problem) {
      setPasswordError(problem);
      throw new ApiError(problem, { status: 422, code: 'validation_error', field: 'newPassword' });
    }
    await authApi.resetPassword({ phone: sent.phone, otp, newPassword: passwords.next });
    navigate(USER_PATHS.login, { replace: true, state: { notice: 'Password updated. Log in with your new password.' } });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-center text-[20px] lg:text-[26px] leading-tight font-bold tracking-tight text-on-surface">Reset your password</h1>
        <p className="text-center text-[13px] text-on-surface-variant mt-1">
          {sent ? 'Enter the code and choose a new password.' : "We'll send a code to your registered mobile number."}
        </p>
      </div>

      {sent ? (
        <OtpPanel
          phone={sent.phone}
          challenge={sent.challenge}
          onResend={() => authApi.requestOtp({ phone: sent.phone, purpose: 'reset' })}
          onSubmit={reset}
          submitLabel="Set new password"
          loadingText="Saving..."
        >
          <FormField id="newPassword" label="New password" icon="lock" type="password" value={passwords.next} onChange={(v) => { setPasswords((p) => ({ ...p, next: v })); setPasswordError(''); }} error={passwordError} autoComplete="new-password" placeholder="At least 8 characters, a letter and a number" />
          <FormField id="confirmNewPassword" label="Confirm new password" icon="lock_reset" type="password" value={passwords.confirm} onChange={(v) => { setPasswords((p) => ({ ...p, confirm: v })); setPasswordError(''); }} autoComplete="new-password" placeholder="Re-enter the new password" />
        </OtpPanel>
      ) : (
        <form onSubmit={sendCode} noValidate className="flex flex-col gap-4">
          <FormAlert message={formError} />
          <FormField
            id="phone"
            label="Mobile number"
            icon="call"
            type="tel"
            prefix="+91"
            value={phoneInput}
            onChange={(v) => { setPhoneInput(v.replace(/[^\d ]/g, '')); setPhoneError(''); setFormError(''); }}
            error={phoneError}
            autoComplete="tel-national"
            inputMode="numeric"
            placeholder="98765 43210"
            maxLength={11}
            autoFocus
          />
          <SubmitButton loading={loading} loadingText="Sending code...">
            Send code
          </SubmitButton>
        </form>
      )}

      <Link to={USER_PATHS.login} className="text-sm text-center font-semibold text-on-surface-variant hover:text-on-surface">
        Back to log in
      </Link>
    </div>
  );
};
