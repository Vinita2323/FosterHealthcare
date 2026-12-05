import React, { useState } from 'react';

/** Labelled input with icon, inline error and optional show/hide for passwords. */
export const FormField = ({
  id,
  label,
  icon,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  prefix,
  autoComplete,
  inputMode,
  placeholder,
  maxLength,
  autoFocus,
  labelAction
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold text-on-surface-variant">
          {label}
        </label>
        {labelAction}
      </div>
      <div
        className={`flex items-center h-12 rounded-xl bg-white border transition-all focus-within:ring-4 ${
          error
            ? 'border-error focus-within:ring-error/10'
            : 'border-[#d5dde3] hover:border-[#b9c5cc] focus-within:border-primary focus-within:ring-primary/10'
        }`}
      >
        <span className="material-symbols-outlined text-[19px] text-[#8a979c] pl-3.5 pr-2.5 shrink-0">{icon}</span>
        {prefix && (
          <span className="text-sm font-semibold text-on-surface-variant pr-2 mr-2 border-r border-outline-variant">
            {prefix}
          </span>
        )}
        <input
          id={id}
          name={id}
          type={isPassword && showPassword ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          inputMode={inputMode}
          placeholder={placeholder}
          maxLength={maxLength}
          autoFocus={autoFocus}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className="flex-1 min-w-0 h-full bg-transparent rounded-r-xl text-[15px] text-on-surface placeholder:text-[#9aa6ab] focus:outline-none pr-3"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="w-10 h-10 mr-1 rounded-full flex items-center justify-center text-outline hover:text-on-surface hover:bg-surface-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">
              {showPassword ? 'visibility_off' : 'visibility'}
            </span>
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-error flex items-center gap-1">
          <span className="material-symbols-outlined text-[14px]">error</span>
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export const SubmitButton = ({ loading, loadingText, children }) => (
  <button
    type="submit"
    disabled={loading}
    className="w-full h-12 rounded-xl bg-primary text-on-primary font-semibold text-[15px] flex items-center justify-center gap-2 shadow-sm hover:bg-[#005a54] active:scale-[0.99] transition-all disabled:opacity-80 disabled:cursor-wait"
  >
    {loading ? (
      <>
        <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
        <span>{loadingText}</span>
      </>
    ) : (
      children
    )}
  </button>
);

export const FormAlert = ({ message }) =>
  message ? (
    <div role="alert" className="flex items-start gap-2 p-3 rounded-xl bg-error-container text-on-error-container text-sm">
      <span className="material-symbols-outlined text-[18px] text-error shrink-0">error</span>
      <span>{message}</span>
    </div>
  ) : null;

/** Labelled drop-down with the same look as FormField. `options` are strings. */
export const SelectField = ({ id, label, icon, value, onChange, options, error, hint, placeholder = 'Select', disabled }) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="text-[13px] font-semibold text-on-surface-variant">
      {label}
    </label>
    <div
      className={`flex items-center h-12 rounded-xl bg-white border transition-all focus-within:ring-4 ${
        error ? 'border-error focus-within:ring-error/10' : 'border-[#d5dde3] hover:border-[#b9c5cc] focus-within:border-primary focus-within:ring-primary/10'
      }`}
    >
      <span className="material-symbols-outlined text-[19px] text-[#8a979c] pl-3.5 pr-2.5 shrink-0">{icon}</span>
      <select
        id={id}
        name={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className="flex-1 min-w-0 h-full bg-transparent rounded-r-xl text-[15px] text-on-surface focus:outline-none pr-3"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
    {error ? (
      <p className="text-xs font-medium text-error flex items-center gap-1">
        <span className="material-symbols-outlined text-[14px]">error</span>
        {error}
      </p>
    ) : hint ? (
      <p className="text-xs text-on-surface-variant">{hint}</p>
    ) : null}
  </div>
);

/** Checkbox with a label and an inline error. */
export const CheckField = ({ id, checked, onChange, error, children }) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={id} className="flex items-start gap-2.5 cursor-pointer">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-invalid={!!error}
        className="mt-0.5 w-4 h-4 accent-[#006861] shrink-0"
      />
      <span className="text-sm text-on-surface-variant">{children}</span>
    </label>
    {error && (
      <p className="text-xs font-medium text-error flex items-center gap-1">
        <span className="material-symbols-outlined text-[14px]">error</span>
        {error}
      </p>
    )}
  </div>
);
