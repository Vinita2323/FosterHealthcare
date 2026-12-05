import React from 'react';
import { usePatient, useUi } from '../../context/contexts';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';

/**
 * Official emergency numbers. Calls go through the phone's dialler (tel: links),
 * so they work even when the app's servers or the internet are down.
 */
const EMERGENCY_NUMBERS = [
  { number: '112', label: 'National emergency', detail: 'Police, fire, ambulance', primary: true },
  { number: '108', label: 'Ambulance', detail: 'Medical emergencies (most states)' }
];

export const EmergencySosModal = () => {
  const { isSosModalOpen, setIsSosModalOpen } = useUi();
  const { profile } = usePatient();

  useBodyScrollLock(isSosModalOpen);

  if (!isSosModalOpen) return null;

  const close = () => setIsSosModalOpen(false);
  const contacts = profile?.emergencyContacts ?? [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sos-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl flex flex-col gap-4 border border-error/20 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-error text-[22px]" aria-hidden="true">
              e911_emergency
            </span>
            <h2 id="sos-title" className="font-headline-sm text-headline-sm font-bold text-error">
              Emergency help
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close emergency help"
            className="w-8 h-8 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <p className="text-[13px] text-on-surface-variant leading-snug">
          Tap a number to call from your phone. This app does not call for you, send an ambulance, or share your location.
        </p>

        {/* Official numbers */}
        <div className="flex flex-col gap-2">
          {EMERGENCY_NUMBERS.map((item) => (
            <a
              key={item.number}
              href={`tel:${item.number}`}
              className={`h-14 px-4 rounded-2xl flex items-center gap-3 active:scale-[0.98] transition-all ${
                item.primary ? 'bg-error text-white shadow-md' : 'bg-error-container/50 text-on-error-container'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                call
              </span>
              <span className="flex-1 min-w-0 text-left">
                <span className="block text-[15px] font-bold">
                  Call {item.number} · {item.label}
                </span>
                <span className={`block text-[12px] ${item.primary ? 'text-white/85' : 'text-on-surface-variant'}`}>
                  {item.detail}
                </span>
              </span>
            </a>
          ))}
        </div>

        {/* Emergency contacts */}
        <div className="flex flex-col gap-1.5">
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-on-surface-variant">Your emergency contacts</h3>
          {contacts.length === 0 ? (
            <p className="text-[13px] text-on-surface-variant p-2.5 rounded-xl bg-surface-container-low">
              No emergency contacts saved yet. You&apos;ll be able to add them in your profile.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {contacts.map((contact) => (
                <li key={contact.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-container-low text-[13px]">
                  <span className="min-w-0 truncate">
                    <span className="font-semibold text-on-surface">{contact.name}</span>
                    <span className="text-on-surface-variant"> · {contact.relation}</span>
                  </span>
                  {contact.phone ? (
                    <a href={`tel:${contact.phone}`} className="shrink-0 font-semibold text-primary hover:underline">
                      Call
                    </a>
                  ) : (
                    <span className="shrink-0 text-[12px] text-on-surface-variant">No number saved</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Basic guidance that needs no network */}
        <div className="p-3 rounded-2xl bg-surface-container-low text-[12px] text-on-surface-variant leading-snug">
          <p className="font-semibold text-on-surface mb-1">While you wait for help</p>
          <ul className="list-disc pl-4 flex flex-col gap-0.5">
            <li>Stay with the person and keep them calm.</li>
            <li>Tell the operator your exact location and a landmark.</li>
            <li>Do not give food or water to someone who is unconscious or badly hurt.</li>
          </ul>
        </div>

        <button
          type="button"
          onClick={close}
          className="h-11 rounded-full bg-surface-container text-on-surface font-label-md text-label-md font-semibold active:scale-95 transition-all"
        >
          Close
        </button>
      </div>
    </div>
  );
};
