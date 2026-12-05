import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { usePatient, useUi } from '../../context/contexts';
import { USER_PATHS } from '../../paths';
import { getInitials } from '../../../../utils/initials';
import { isViewOnly, memberLabel, shortName } from '../../utils/family';

/**
 * Shows who the app is acting for ("Booking for: Aarav") and lets the user switch.
 * variant 'bar' = full-width strip (mobile), 'chip' = compact button (desktop).
 */
export const MemberSwitcher = ({ variant = 'chip' }) => {
  const { family, selectedPatient, setSelectedPatient, profile } = usePatient();
  const { showToast } = useUi();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!selectedPatient) return null;
  const name = shortName(selectedPatient, profile.name);

  const trigger =
    variant === 'bar' ? (
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="w-full h-9 px-4 flex items-center gap-2 text-[13px] text-on-surface-variant bg-surface-container-low/70"
      >
        <span className="material-symbols-outlined text-[16px] text-primary">person</span>
        <span>Booking for:</span>
        <span className="font-semibold text-on-surface truncate">{name}</span>
        <span className="material-symbols-outlined text-[16px] ml-auto">expand_more</span>
      </button>
    ) : (
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Booking for ${name}. Change`}
        onClick={() => setOpen(!open)}
        className="h-10 pl-1.5 pr-3 mr-1 rounded-full bg-surface-container-low hover:bg-surface-container flex items-center gap-2 text-sm transition-colors"
      >
        <span className="w-7 h-7 rounded-full bg-primary/15 text-primary text-[11px] font-bold flex items-center justify-center">
          {getInitials(selectedPatient.relation === 'Self' ? profile.name : selectedPatient.name)}
        </span>
        <span className="font-medium text-on-surface max-w-[70px] xl:max-w-[110px] truncate">{name}</span>
        <span className="material-symbols-outlined text-[16px] text-on-surface-variant">expand_more</span>
      </button>
    );

  return (
    <div ref={ref} className={variant === 'bar' ? 'relative' : 'relative shrink-0'}>
      {trigger}
      {open && (
        <div
          role="listbox"
          aria-label="Choose family member"
          className={`absolute z-50 mt-1 w-72 max-w-[calc(100vw-1rem)] bg-surface-container-lowest rounded-xl shadow-xl border border-surface-container py-1 ${
            variant === 'bar' ? 'left-2' : 'right-0'
          }`}
        >
          <p className="px-3 py-1.5 text-[11px] uppercase tracking-wider text-secondary font-bold border-b border-surface-container">
            Who is this for?
          </p>
          {family.map((m) => {
            const active = m.id === selectedPatient.id;
            return (
              <button
                key={m.id}
                role="option"
                aria-selected={active}
                type="button"
                onClick={() => {
                  setSelectedPatient(m);
                  setOpen(false);
                  showToast(isViewOnly(m) ? `Viewing ${m.name} (view only)` : `Booking for ${shortName(m, profile.name)}`, 'info');
                }}
                className={`w-full px-3 py-2 flex items-center gap-2.5 text-left text-sm transition-colors ${
                  active ? 'bg-primary/10' : 'hover:bg-surface-container'
                }`}
              >
                <span className="flex-1 min-w-0">
                  <span className={`block truncate ${active ? 'font-bold text-primary' : 'font-medium text-on-surface'}`}>
                    {memberLabel(m, profile.name)}
                  </span>
                  <span className="block text-[11px] text-on-surface-variant">
                    {m.relation}
                    {isViewOnly(m) ? ' · View only' : ''}
                  </span>
                </span>
                {active && <span className="material-symbols-outlined text-[18px] text-primary">check</span>}
              </button>
            );
          })}
          <Link
            to={USER_PATHS.family}
            onClick={() => setOpen(false)}
            className="block px-3 py-2 text-[13px] font-semibold text-primary border-t border-surface-container hover:bg-surface-container"
          >
            Manage family members
          </Link>
        </div>
      )}
    </div>
  );
};

/** Chips to filter a list by member: "Everyone" plus each family member. value is a member id or 'all'. */
export const MemberFilter = ({ value, onChange }) => {
  const { family, profile } = usePatient();
  if (family.length < 2) return null;
  const chips = [{ id: 'all', label: 'Everyone' }, ...family.map((m) => ({ id: m.id, label: shortName(m, profile.name) }))];
  return (
    <div role="group" aria-label="Filter by family member" className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
      {chips.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={value === c.id}
          onClick={() => onChange(c.id)}
          className={`h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap border transition-colors ${
            value === c.id ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-lowest text-on-surface-variant border-surface-container hover:bg-surface-container'
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
};
