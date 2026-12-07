import React from 'react';
import { Link } from 'react-router';
import { USER_PATHS } from '../../paths';
import { useUi } from '../../context/contexts';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';

/** Where to add a prescription: upload to Records, then attach it at checkout. */
export const PrescriptionModal = () => {
  const { isPrescriptionModalOpen, setIsPrescriptionModalOpen } = useUi();

  useBodyScrollLock(isPrescriptionModalOpen);

  if (!isPrescriptionModalOpen) return null;

  const close = () => setIsPrescriptionModalOpen(false);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rx-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
      >
        <div className="flex items-center justify-between border-b border-surface-container pb-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]" aria-hidden="true">
              receipt_long
            </span>
            <h3 id="rx-title" className="font-headline-sm text-headline-sm font-bold text-on-surface">
              Add a prescription
            </h3>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <p className="text-[13px] text-on-surface-variant leading-snug">
          Upload your prescription to your health records (PDF, JPG or PNG, up to 10 MB). At checkout you attach it to the order and a pharmacist reviews it.
        </p>
        <div className="flex flex-col gap-2">
          <Link to={`${USER_PATHS.recordUpload}?category=prescription`} onClick={close} className="h-11 rounded-full bg-primary text-on-primary text-sm font-semibold flex items-center justify-center">Upload a prescription</Link>
          <Link to={USER_PATHS.records} onClick={close} className="h-11 rounded-full bg-surface-container text-on-surface text-sm font-semibold flex items-center justify-center">Use one from my records</Link>
        </div>
      </div>
    </div>
  );
};
