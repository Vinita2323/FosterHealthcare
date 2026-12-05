import React, { useState } from 'react';
import { usePatient, useUi } from '../../context/contexts';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';
import { UserAvatar } from '../../../../components/common/UserAvatar';

/**
 * Preview of the consultation screen. Real audio/video calls are not connected
 * yet (planned in a later phase), and the screen says so.
 */
export const VideoRoomModal = () => {
  const { isVideoModalOpen, setIsVideoModalOpen, activeVideoAppointment, showToast } = useUi();
  const { profile } = usePatient();
  const [micMuted, setMicMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);

  useBodyScrollLock(isVideoModalOpen);

  if (!isVideoModalOpen || !activeVideoAppointment) return null;

  const doctor = activeVideoAppointment.doctor;

  const close = () => {
    setIsVideoModalOpen(false);
    showToast('Call preview closed', 'info');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-title"
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between p-4 animate-in fade-in duration-200"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between text-white z-10 pt-safe">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/40">
            <img src={doctor.avatar} alt="" className="w-full h-full object-cover" />
          </div>
          <div>
            <h3 id="video-title" className="font-bold text-sm leading-tight">
              {doctor.name}
            </h3>
            <span className="text-[11px] text-amber-300 font-semibold">Preview only — not connected</span>
          </div>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label="Close call preview"
          className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {/* Doctor area */}
      <div className="relative flex-1 rounded-3xl overflow-hidden my-4 bg-gray-900 border border-white/10 flex items-center justify-center">
        <img src={doctor.avatar} alt="" className="w-full h-full object-cover opacity-40" />

        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-white">
          <span className="material-symbols-outlined text-[40px] text-white/80" aria-hidden="true">
            videocam_off
          </span>
          <p className="text-[16px] font-semibold">Video consultations are not connected yet</p>
          <p className="text-[13px] text-white/75 max-w-xs">
            This is a preview of the call screen. No call has started and the doctor cannot see or hear you.
          </p>
        </div>

        {/* Your tile */}
        <div className="absolute top-4 right-4 w-28 h-40 rounded-2xl bg-black/60 border-2 border-white/30 overflow-hidden shadow-2xl flex flex-col items-center justify-center">
          {videoOff || !profile ? (
            <div className="flex flex-col items-center text-white/60">
              <span className="material-symbols-outlined text-[28px]">videocam_off</span>
              <span className="text-[10px] mt-1">Camera Off</span>
            </div>
          ) : (
            <UserAvatar user={profile} className="w-14 h-14 text-base" />
          )}
          <span className="absolute bottom-1 left-2 text-[9px] text-white/90 font-bold bg-black/40 px-1 rounded">You</span>
        </div>
      </div>

      {/* Call Controls */}
      <div className="flex items-center justify-center gap-4 pb-safe z-10">
        <button
          type="button"
          aria-pressed={micMuted}
          aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
          onClick={() => setMicMuted(!micMuted)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            micMuted ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/30'
          }`}
        >
          <span className="material-symbols-outlined text-[24px]">{micMuted ? 'mic_off' : 'mic'}</span>
        </button>

        <button
          type="button"
          aria-label="Leave"
          onClick={close}
          className="w-16 h-14 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg hover:bg-red-700 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[28px]">call_end</span>
        </button>

        <button
          type="button"
          aria-pressed={videoOff}
          aria-label={videoOff ? 'Turn camera on' : 'Turn camera off'}
          onClick={() => setVideoOff(!videoOff)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            videoOff ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/30'
          }`}
        >
          <span className="material-symbols-outlined text-[24px]">{videoOff ? 'videocam_off' : 'videocam'}</span>
        </button>
      </div>
    </div>
  );
};
