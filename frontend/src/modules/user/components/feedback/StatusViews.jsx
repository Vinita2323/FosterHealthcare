import React from 'react';
import { errorMessage } from '../../services/api';

/** Spinner + text shown while data loads. */
export const LoadingState = ({ label = 'Loading…', className = '' }) => (
  <div role="status" aria-live="polite" className={`py-12 flex flex-col items-center justify-center gap-2 text-center ${className}`}>
    <span className="material-symbols-outlined animate-spin text-[28px] text-primary" aria-hidden="true">
      progress_activity
    </span>
    <p className="text-[13px] text-on-surface-variant">{label}</p>
  </div>
);

/** Message + retry button shown when data could not be loaded. */
export const ErrorState = ({ error, onRetry, title = "Couldn't load this", className = '' }) => (
  <div
    role="alert"
    className={`py-10 px-6 flex flex-col items-center justify-center gap-1 text-center bg-surface-container-lowest rounded-2xl border border-surface-container ${className}`}
  >
    <span className="material-symbols-outlined text-[32px] text-error" aria-hidden="true">
      cloud_off
    </span>
    <p className="text-[15px] font-semibold text-on-surface mt-1">{title}</p>
    <p className="text-[13px] text-on-surface-variant">{errorMessage(error)}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 h-10 px-5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-[#005a54] transition-colors"
      >
        Try again
      </button>
    )}
  </div>
);

/** Full-screen loader used while the session or profile is being restored. */
export const FullPageLoader = ({ label = 'Loading your account…' }) => (
  <div className="min-h-screen flex items-center justify-center bg-surface">
    <LoadingState label={label} />
  </div>
);

/** Full-screen error with retry, for when the account data cannot be loaded. */
export const FullPageError = ({ error, onRetry, onLogout }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-surface px-6">
    <ErrorState error={error} onRetry={onRetry} title="We couldn't load your account" className="max-w-md w-full" />
    {onLogout && (
      <button type="button" onClick={onLogout} className="text-[13px] font-semibold text-primary hover:underline">
        Log out
      </button>
    )}
  </div>
);
