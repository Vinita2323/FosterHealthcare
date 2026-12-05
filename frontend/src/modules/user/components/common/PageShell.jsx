import React from 'react';
import { Link } from 'react-router';

/** Page wrapper used by the account pages: padding that matches other pages, plus a desktop heading. */
export const PageShell = ({ title, subtitle, back, children, wide = false }) => (
  <div className={`flex flex-col w-full px-4 pt-4 pb-28 lg:px-0 lg:pt-8 lg:pb-12 ${wide ? '' : 'lg:max-w-3xl'}`}>
    <div className="hidden lg:block mb-6">
      {back && (
        <Link to={back.to} className="text-[13px] font-semibold text-primary hover:underline flex items-center gap-1 mb-2">
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          {back.label}
        </Link>
      )}
      <h1 className="text-[30px] leading-tight font-bold text-on-surface">{title}</h1>
      {subtitle && <p className="text-[15px] text-on-surface-variant mt-1">{subtitle}</p>}
    </div>
    {children}
  </div>
);

export const Card = ({ title, children, action, className = '' }) => (
  <section className={`bg-surface-container-lowest rounded-2xl border border-surface-container p-4 ${className}`}>
    {(title || action) && (
      <div className="flex items-center justify-between gap-2 mb-3">
        {title && <h2 className="text-[15px] font-bold text-on-surface">{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </section>
);

export const TextButton = ({ children, onClick, danger = false, disabled = false, type = 'button', icon }) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={`text-[13px] font-semibold inline-flex items-center gap-1 hover:underline disabled:opacity-50 disabled:no-underline ${danger ? 'text-error' : 'text-primary'}`}
  >
    {icon && <span className="material-symbols-outlined text-[16px]">{icon}</span>}
    {children}
  </button>
);

export const PrimaryButton = ({ children, loading, loadingText = 'Saving...', type = 'button', onClick, disabled, variant = 'primary', className = '' }) => (
  <button
    type={type}
    onClick={onClick}
    disabled={loading || disabled}
    className={`h-11 px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-70 ${
      variant === 'primary'
        ? 'bg-primary text-on-primary hover:bg-[#005a54]'
        : variant === 'danger'
          ? 'bg-error text-white hover:opacity-90'
          : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
    } ${className}`}
  >
    {loading ? (
      <>
        <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
        {loadingText}
      </>
    ) : (
      children
    )}
  </button>
);
