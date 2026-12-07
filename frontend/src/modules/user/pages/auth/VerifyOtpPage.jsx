import React from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { USER_PATHS, fromPath } from '../../paths';
import { useAuth } from '../../context/contexts';
import { authApi } from '../../services/api';
import { OtpPanel } from '../../components/auth/OtpPanel';

/** /user/verify-otp — second step of OTP login and of registration. Needs the state set by those pages. */
export const VerifyOtpPage = () => {
  const { loginWithOtp, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { purpose, phone, challenge, payload } = location.state || {};

  if (!phone || !challenge || !['login', 'register'].includes(purpose)) {
    return <Navigate to={USER_PATHS.login} replace />;
  }

  const isRegister = purpose === 'register';
  const submit = async (otp) => {
    if (isRegister) await register({ ...payload, otp });
    else await loginWithOtp({ phone, otp });
    navigate(fromPath(location), { replace: true });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-2">
        <h1 className="text-center text-[20px] lg:text-[26px] leading-tight font-bold tracking-tight text-on-surface">Verify your mobile number</h1>
      </div>
      <OtpPanel
        phone={phone}
        challenge={challenge}
        onResend={() => authApi.requestOtp({ phone, purpose })}
        onSubmit={submit}
        submitLabel={isRegister ? 'Verify and create account' : 'Verify and log in'}
        loadingText={isRegister ? 'Creating account...' : 'Logging in...'}
      />
      <Link
        to={isRegister ? USER_PATHS.register : USER_PATHS.login}
        state={{ from: location.state?.from }}
        className="text-sm text-center font-semibold text-on-surface-variant hover:text-on-surface"
      >
        Use a different number
      </Link>
    </div>
  );
};
