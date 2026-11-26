import React, { useState } from 'react';
import { useHealth } from '../../context/HealthContext';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';

export const PrescriptionModal = () => {
  const { isPrescriptionModalOpen, setIsPrescriptionModalOpen, showToast } = useHealth();
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  useBodyScrollLock(isPrescriptionModalOpen);

  if (!isPrescriptionModalOpen) return null;

  const handleSimulateUpload = (source) => {
    setUploading(true);
    setTimeout(() => {
      setUploading(false);
      setUploaded(true);
      setTimeout(() => {
        setIsPrescriptionModalOpen(false);
        setUploaded(false);
        showToast(`Rx uploaded via ${source}! Pharmacist assigned.`);
      }, 1200);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-surface-container pb-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]">receipt_long</span>
            <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Upload Prescription</h3>
          </div>
          <button
            onClick={() => setIsPrescriptionModalOpen(false)}
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {uploading ? (
          <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
            <span className="material-symbols-outlined text-primary text-[42px] animate-spin">progress_activity</span>
            <p className="font-label-md text-on-surface font-semibold">Encrypting & Transmitting Prescription...</p>
            <span className="text-xs text-secondary">256-bit HIPAA compliant upload</span>
          </div>
        ) : uploaded ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2 text-center text-primary">
            <span className="material-symbols-outlined text-[48px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
            <p className="font-headline-sm font-bold text-on-surface">Rx Uploaded Successfully!</p>
            <span className="text-xs text-secondary">Assigning registered pharmacist</span>
          </div>
        ) : (
          <>
            <p className="text-xs text-secondary leading-relaxed">
              Upload a clear photo or PDF of your doctor's valid prescription. Our registered pharmacist will verify dosage, brand availability, and apply maximum discounts.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSimulateUpload('Camera')}
                className="h-24 rounded-2xl bg-surface-container flex flex-col items-center justify-center gap-2 border-2 border-dashed border-primary/30 hover:border-primary active:scale-95 transition-all text-primary"
              >
                <span className="material-symbols-outlined text-[28px]">photo_camera</span>
                <span className="font-label-md font-semibold text-on-surface">Take Photo</span>
              </button>

              <button
                type="button"
                onClick={() => handleSimulateUpload('Gallery/PDF')}
                className="h-24 rounded-2xl bg-surface-container flex flex-col items-center justify-center gap-2 border-2 border-dashed border-primary/30 hover:border-primary active:scale-95 transition-all text-primary"
              >
                <span className="material-symbols-outlined text-[28px]">upload_file</span>
                <span className="font-label-md font-semibold text-on-surface">Upload PDF</span>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-surface-container-low flex items-center gap-2 text-xs text-secondary">
              <span className="material-symbols-outlined text-primary text-[16px] shrink-0">verified_user</span>
              <span>Only authentic prescriptions with doctor registration number will be accepted.</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
