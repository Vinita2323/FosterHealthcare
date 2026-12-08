import React, { useEffect, useId } from 'react';

export const Icon = ({ name, className = '', fill = false }) => (
  <span className={`material-symbols-outlined leading-none ${className}`} style={fill ? { fontVariationSettings: "'FILL' 1" } : undefined} aria-hidden="true">{name}</span>
);

export const Card = ({ title, action, children, className = '', pad = true }) => (
  <section className={`rounded-lg bg-white border border-[#cfd8e3] min-w-0 ${pad ? 'p-4' : ''} ${className}`}>
    {(title || action) && (
      <header className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100">
        {title && <h2 className="text-[14px] font-semibold text-slate-900">{title}</h2>}
        {action}
      </header>
    )}
    {children}
  </section>
);

const BTN = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:!bg-slate-200 disabled:!text-slate-400 disabled:!opacity-100',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  ghost: 'bg-white text-slate-700 border border-[#cfd8e3] hover:bg-slate-50',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  dangerSoft: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
  success: 'bg-leaf-600 text-white hover:bg-leaf-700 disabled:!bg-slate-200 disabled:!text-slate-400 disabled:!opacity-100'
};
export const Btn = ({ variant = 'primary', icon, children, className = '', as: As = 'button', size = 'md', ...rest }) => (
  <As {...(As === 'button' ? { type: 'button' } : {})} {...rest}
    className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none  ${size === 'sm' ? 'h-8 px-3 text-[12px]' : 'h-10 px-4 text-[13px]'} ${BTN[variant]} ${className}`}>
    {icon && <Icon name={icon} className={size === 'sm' ? 'text-[16px]' : 'text-[18px]'} />}{children}
  </As>
);

const TONES = {
  slate: 'bg-slate-100 text-slate-600', indigo: 'bg-brand-50 text-brand-700', green: 'bg-leaf-50 text-leaf-700',
  amber: 'bg-amber-50 text-amber-800', rose: 'bg-rose-50 text-rose-700', violet: 'bg-brand-50 text-brand-700'
};
export const Badge = ({ tone = 'slate', icon, children }) => (
  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONES[tone]}`}>{icon && <Icon name={icon} className="text-[13px]" fill />}{children}</span>
);

export const Avatar = ({ name = '?', size = 40 }) => {
  const initials = name.replace(/^(Dr\.?|Free OPD ·)\s*/i, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return <span style={{ width: size, height: size, fontSize: size * 0.36 }} className="rounded-full bg-brand-50 text-brand-700 border border-brand-100 font-semibold flex items-center justify-center shrink-0">{initials}</span>;
};

export const PageHead = ({ title, sub, action, back }) => (
  <div className="mb-4 flex items-start justify-between gap-3">
    <div className="min-w-0">
      {back}
      <h1 className="max-lg:sr-only text-[22px] font-bold text-slate-900 leading-tight">{title}</h1>
      {sub && <p className="text-[13px] text-slate-500 mt-0.5">{sub}</p>}
    </div>
    {action}
  </div>
);

export const Empty = ({ icon = 'inbox', title, hint, action }) => (
  <div className="text-center py-10 px-4">
    <Icon name={icon} className="text-[34px] text-slate-300" />
    <p className="mt-2 text-[14px] font-semibold text-slate-800">{title}</p>
    {hint && <p className="text-[12.5px] text-slate-500 mt-1 max-w-xs mx-auto">{hint}</p>}
    {action && <div className="mt-3">{action}</div>}
  </div>
);

export const Notice = ({ tone = 'amber', icon = 'info', title, children, action }) => {
  const t = { amber: 'bg-amber-50 ring-amber-200 text-amber-900', rose: 'bg-rose-50 ring-rose-200 text-rose-900', indigo: 'bg-brand-50 ring-brand-200 text-brand-900', green: 'bg-leaf-50 ring-leaf-200 text-leaf-900' }[tone];
  return (
    <div role={tone === 'rose' ? 'alert' : 'status'} className={`rounded-lg ring-1 p-3.5 flex gap-3 ${t}`}>
      <Icon name={icon} className="text-[22px] shrink-0 mt-0.5" fill />
      <div className="min-w-0 flex-1">
        {title && <p className="text-[13.5px] font-bold">{title}</p>}
        <div className="text-[12.5px] leading-relaxed opacity-90 break-words">{children}</div>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
};

export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />;

export const Tabs = ({ value, onChange, items, label }) => (
  <div role="tablist" aria-label={label} className="flex gap-1 p-1 rounded-lg bg-slate-100 overflow-x-auto no-scrollbar">
    {items.map(([id, text, count]) => (
      <button key={id} type="button" role="tab" aria-selected={value === id} onClick={() => onChange(id)}
        className={`flex-1 min-w-fit h-9 px-3 rounded-lg text-[12.5px] font-semibold whitespace-nowrap transition ${value === id ? 'bg-white text-brand-700' : 'text-slate-500 hover:text-slate-800'}`}>
        {text}{count !== undefined && <span className={`ml-1.5 text-[11px] ${value === id ? 'text-brand-500' : 'text-slate-400'}`}>{count}</span>}
      </button>
    ))}
  </div>
);

const fieldCls = 'w-full rounded-lg bg-white border border-[#cfd8e3] px-3 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 disabled:bg-slate-50 disabled:text-slate-400';
export const Field = ({ label, hint, error, children }) => {
  const id = useId();
  const child = React.isValidElement(children) ? React.cloneElement(children, { id, 'aria-invalid': !!error || undefined }) : children;
  return (
    <div className="min-w-0">
      {label && <label htmlFor={id} className="block text-[12px] font-semibold text-slate-600 mb-1">{label}</label>}
      {child}
      {error ? <p className="text-[11.5px] text-rose-600 mt-1">{error}</p> : hint && <p className="text-[11.5px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );
};
export const Input = (p) => <input {...p} className={`${fieldCls} h-10 ${p.className || ''}`} />;
export const Select = ({ children, ...p }) => <select {...p} className={`${fieldCls} h-10 ${p.className || ''}`}>{children}</select>;
export const Textarea = (p) => <textarea rows={3} {...p} className={`${fieldCls} py-2.5 ${p.className || ''}`} />;

export const Chip = ({ on, children, ...r }) => (
  <button type="button" aria-pressed={on} {...r} className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition ${on ? 'bg-brand-600 text-white shadow' : 'bg-white border border-[#cfd8e3] text-slate-600 hover:bg-slate-50'}`}>{children}</button>
);

/** Confirm dialog for destructive actions. `fields` renders extra content (e.g. a reason box). */
export const Modal = ({ open, title, children, onClose, onConfirm, confirmText = 'Confirm', danger, disabled }) => {
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-3 bg-slate-950/50 " onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-xl bg-white p-5">
        <h3 className="text-[16px] font-bold text-slate-900">{title}</h3>
        <div className="mt-2 text-[13px] text-slate-600">{children}</div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Btn variant="ghost" onClick={onClose}>Back</Btn>
          <Btn variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={disabled}>{confirmText}</Btn>
        </div>
      </div>
    </div>
  );
};

export const Toast = ({ toast }) => toast ? (
  <div role="status" key={toast.k} className={`fixed z-[90] left-1/2 -translate-x-1/2 bottom-24 lg:bottom-8 max-w-[92vw] rounded-lg px-4 py-2.5 text-[13px] font-semibold text-white ${toast.tone === 'err' ? 'bg-rose-600' : 'bg-slate-900'}`}>{toast.msg}</div>
) : null;

export const STATUS = {
  draft: { label: 'Draft', tone: 'slate', icon: 'edit_note' },
  submitted: { label: 'Submitted', tone: 'indigo', icon: 'upload_file' },
  under_review: { label: 'Under review', tone: 'amber', icon: 'manage_search' },
  approved: { label: 'Approved', tone: 'green', icon: 'verified' },
  rejected: { label: 'Rejected', tone: 'rose', icon: 'cancel' },
  more_info: { label: 'More information needed', tone: 'amber', icon: 'help' }
};
export const MODES = { video: ['Video', 'videocam'], audio: ['Audio', 'call'], chat: ['Chat', 'chat'] };
