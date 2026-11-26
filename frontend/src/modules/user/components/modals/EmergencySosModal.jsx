import React, { useState, useEffect } from 'react';
import { useHealth } from '../../context/HealthContext';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';

export const EmergencySosModal = () => {
  const { isSosModalOpen, setIsSosModalOpen, activeLocation, user, showToast } = useHealth();
  const [countdown, setCountdown] = useState(5);
  const [calling, setCalling] = useState(false);

  useEffect(() => {
    let timer;
    if (isSosModalOpen && !calling && countdown > 0) {
      timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            setCalling(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isSosModalOpen, calling, countdown]);

  useBodyScrollLock(isSosModalOpen);

  if (!isSosModalOpen) return null;

  const cancelSos = () => {
    setIsSosModalOpen(false);
    setCountdown(5);
    setCalling(false);
    showToast('Emergency SOS cancelled');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl flex flex-col gap-4 border border-error/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-error animate-ping"></span>
            <span className="font-headline-sm text-headline-sm font-bold text-error">
              {calling ? 'Connecting to 112 / 108...' : `SOS Auto-Dial in ${countdown}s`}
            </span>
          </div>
          <button
            onClick={cancelSos}
            className="w-8 h-8 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-error-container/40 text-on-error-container flex flex-col gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <span className="material-symbols-outlined text-error text-[20px]">e911_emergency</span>
            <span>Emergency Medical Response</span>
          </div>
          <p className="text-xs text-on-surface-variant">
            Live GPS location and vital signs will be broadcasted to nearest ambulance dispatch unit.
          </p>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-2 rounded-xl bg-surface-container-low">
            <span className="text-secondary font-medium">Dispatch Coordinates</span>
            <span className="font-bold text-on-surface">{activeLocation}</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded-xl bg-surface-container-low">
            <span className="text-secondary font-medium">Patient</span>
            <span className="font-bold text-on-surface">{user.name} ({user.abhaId})</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded-xl bg-surface-container-low">
            <span className="text-secondary font-medium">Emergency Contact</span>
            <span className="font-bold text-on-surface">Rahul Kapoor (Spouse)</span>
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            onClick={cancelSos}
            className="flex-1 h-12 rounded-full bg-surface-container text-on-surface font-label-md text-label-md font-semibold active:scale-95 transition-all"
          >
            Cancel
          </button>
          <a
            href="tel:112"
            onClick={() => {
              showToast('Calling Ambulance Dispatch 112...');
              setIsSosModalOpen(false);
            }}
            className="flex-1 h-12 rounded-full bg-error text-white font-label-md text-label-md font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">call</span>
            <span>Dial 112 Now</span>
          </a>
        </div>
      </div>
    </div>
  );
};
