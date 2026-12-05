import React from 'react';
import { useUi } from '../../context/contexts';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';

/**
 * Prescription upload is not built yet (planned with medical records).
 * This modal says so honestly instead of pretending to upload.
 */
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
              Upload Prescription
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

        <div className="py-4 flex flex-col items-center gap-2 text-center">
          <span className="material-symbols-outlined text-outline text-[40px]" aria-hidden="true">
            upload_file
          </span>
          <p className="text-[15px] font-semibold text-on-surface">Prescription upload is coming soon</p>
          <p className="text-[13px] text-on-surface-variant leading-snug">
            You can&apos;t upload a prescription in this version yet. Nothing has been uploaded or sent to a pharmacist.
          </p>
        </div>

        <button
          type="button"
          onClick={close}
          className="h-11 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors"
        >
          OK
        </button>
      </div>
    </div>
  );
};
