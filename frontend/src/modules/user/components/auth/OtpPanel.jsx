import React, { useEffect, useState } from 'react';
import { errorMessage } from '../../services/api';
import { OTP } from '../../constants/config';
import { maskedPhone, toChallenge } from '../../utils/otp';
import { FormAlert, FormField, SubmitButton } from './FormField';

/**
 * Enter a one-time code: 6 digits, a resend timer, an expiry notice and wrong-attempt messages.
 *
 * challenge – result of toChallenge() for the code already sent
 * onResend  – async () => server response for a new code
 * onSubmit  – async (code) => void; throw an ApiError to show a message
 * children  – extra fields shown above the button (e.g. a new password)
 */
export const OtpPanel = ({ phone, challenge: first, onResend, onSubmit, submitLabel = 'Verify', loadingText = 'Verifying...', children }) => {
  const [challenge, setChallenge] = useState(first);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const secondsToResend = Math.max(0, Math.ceil((challenge.resendAt - now) / 1000));
  const expired = now >= challenge.expiresAt;
  const minutesLeft = Math.max(0, Math.ceil((challenge.expiresAt - now) / 60000));

  const resend = async () => {
    setResending(true);
    setError('');
    setFieldError('');
    try {
      setChallenge(toChallenge(await onResend()));
      setCode('');
    } catch (err) {
      if (err?.retryAfter) setChallenge((c) => ({ ...c, resendAt: Date.now() + err.retryAfter * 1000 }));
      setError(errorMessage(err, 'Could not send a new code. Please try again.'));
    } finally {
      setResending(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (code.length !== OTP.LENGTH) {
      setFieldError(`Enter the ${OTP.LENGTH}-digit code.`);
      return;
    }
    setLoading(true);
    setError('');
    setFieldError('');
    try {
      await onSubmit(code);
    } catch (err) {
      const message = errorMessage(err, 'Could not verify the code. Please try again.');
      if (err?.field === 'otp') setFieldError(message);
      else setError(message);
      if (err?.code === 'otp_locked' || err?.code === 'otp_expired') setCode('');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <p className="text-[15px] text-on-surface-variant">
        Enter the {OTP.LENGTH}-digit code for <span className="font-semibold text-on-surface">{maskedPhone(phone)}</span>.
      </p>

      {challenge.testCode && (
        <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 px-3 py-2.5 text-[13px] text-on-surface-variant flex items-center justify-between gap-2">
          <span>
            <span className="font-semibold text-primary">{challenge.testCodeLabel}:</span>{' '}
            <span className="font-mono font-bold tracking-widest text-on-surface">{challenge.testCode}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setCode(challenge.testCode);
              setFieldError('');
            }}
            className="font-semibold text-primary hover:underline shrink-0"
          >
            Fill in
          </button>
        </div>
      )}

      <FormAlert message={error} />

      <FormField
        id="otp"
        label="One-time code"
        icon="pin"
        value={code}
        onChange={(v) => {
          setCode(v.replace(/\D/g, '').slice(0, OTP.LENGTH));
          setFieldError('');
        }}
        error={fieldError}
        autoComplete="one-time-code"
        inputMode="numeric"
        placeholder="6-digit code"
        maxLength={OTP.LENGTH}
        autoFocus
        hint={expired ? undefined : `The code is valid for about ${minutesLeft} ${minutesLeft === 1 ? 'minute' : 'minutes'}.`}
      />

      {expired && (
        <p role="alert" className="text-sm font-medium text-error">
          This code has expired. Request a new one.
        </p>
      )}

      {children}

      <SubmitButton loading={loading} loadingText={loadingText}>
        {submitLabel}
      </SubmitButton>

      <button
        type="button"
        onClick={resend}
        disabled={secondsToResend > 0 || resending}
        className="text-sm font-semibold text-primary hover:underline disabled:text-on-surface-variant disabled:no-underline disabled:cursor-not-allowed"
      >
        {resending ? 'Sending…' : secondsToResend > 0 ? `Resend code in ${secondsToResend}s` : 'Resend code'}
      </button>
    </form>
  );
};
