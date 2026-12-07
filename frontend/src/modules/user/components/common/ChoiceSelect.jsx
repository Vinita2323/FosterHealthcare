import React from 'react';

/** Labelled dropdown whose options are { value, label }. Looks like the other form fields. */
export const ChoiceSelect = ({ id, label, icon, value, onChange, options, error, hint, placeholder, disabled }) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="text-[13px] font-semibold text-on-surface-variant">{label}</label>
    <div className={`flex items-center h-12 rounded-xl bg-white border transition-all focus-within:ring-4 ${error ? 'border-error focus-within:ring-error/10' : 'border-[#d5dde3] hover:border-[#b9c5cc] focus-within:border-primary focus-within:ring-primary/10'}`}>
      {icon && <span className="material-symbols-outlined text-[19px] text-[#8a979c] pl-3.5 pr-2.5 shrink-0">{icon}</span>}
      <select id={id} name={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error}
        className="flex-1 min-w-0 h-full bg-transparent rounded-r-xl text-[15px] text-on-surface focus:outline-none px-3">
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
      </select>
    </div>
    {error ? (
      <p role="alert" className="text-xs font-medium text-error flex items-center gap-1"><span className="material-symbols-outlined text-[14px]">error</span>{error}</p>
    ) : hint ? <p className="text-xs text-on-surface-variant">{hint}</p> : null}
  </div>
);
