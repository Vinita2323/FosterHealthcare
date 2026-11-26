import React, { useState } from 'react';
import { useHealth } from '../../context/HealthContext';
import { useBodyScrollLock } from '../../../../hooks/useBodyScrollLock';

export const VideoRoomModal = () => {
  const { isVideoModalOpen, setIsVideoModalOpen, activeVideoAppointment, showToast } = useHealth();
  const [micMuted, setMicMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);

  useBodyScrollLock(isVideoModalOpen);

  if (!isVideoModalOpen) return null;

  const doctor = activeVideoAppointment?.doctor || {
    name: 'Dr. Ananya Sharma',
    specialty: 'Cardiologist',
    hospital: 'Max Super Specialty Hospital',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBa6i-Rhy5o_xfBU6gFlidGNV58OVKe0A3eB228024l6qZlugdjn6aYW13IMKRtBFh3nQQUrJNoujUD1Zcf1gDkokLIJmHvqSB94NJtj8A9Y0ho4wzqzdnDF6EpxRPs2jN6CTQ8E-cvi7TRWgemoXt-V0XDNjSSDFVEgJb7cXJy5SgY9r9j-2cVSCaqTwajqV-2_brcjjI4i7XZY55zPNN3MpNGT3tifrB3Ow-2MZk'
  };

  const endCall = () => {
    setIsVideoModalOpen(false);
    showToast('Consultation session ended. Prescription will appear shortly.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between p-4 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex items-center justify-between text-white z-10 pt-safe">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-emerald-400">
            <img src={doctor.avatar} alt={doctor.name} className="w-full h-full object-cover" />
          </div>
          <div>
            <h3 className="font-bold text-sm leading-tight">{doctor.name}</h3>
            <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Encrypted HD Teleconsult • 04:18
            </span>
          </div>
        </div>

        <button
          onClick={endCall}
          className="w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      {/* Main Video Stream Simulation */}
      <div className="relative flex-1 rounded-3xl overflow-hidden my-4 bg-gray-900 border border-white/10 flex items-center justify-center">
        <img
          src={doctor.avatar}
          alt={doctor.name}
          className="w-full h-full object-cover opacity-90 scale-105 filter contrast-105"
        />
        
        {/* Patient Pip Camera */}
        <div className="absolute top-4 right-4 w-28 h-40 rounded-2xl bg-black/60 border-2 border-white/30 overflow-hidden shadow-2xl flex flex-col items-center justify-center">
          {videoOff ? (
            <div className="flex flex-col items-center text-white/60">
              <span className="material-symbols-outlined text-[28px]">videocam_off</span>
              <span className="text-[10px] mt-1">Camera Off</span>
            </div>
          ) : (
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDlASou4tqegKsxoihE_CAj1EP3hVs3eh0h4xnBq0QR2pImVkIpeq-p39lVJb6XXYYmbvPH8Cvdd-WGA6H9gI5IQlJdmdpWf_fshz6owzHeJ2hKzJb_l5RyPdPNw73wy8eTJ6ew2PNfZrQVxWKb5fo1aAycsfALFZVA9ef5Ih85jfUlSH3oUZnAd7lGQ-gt5fGgrr6JRC6_TTNAjZl-SC9wB60KiCWKxMyZAsl_hqk"
              alt="Priya Sharma"
              className="w-full h-full object-cover"
            />
          )}
          <span className="absolute bottom-1 left-2 text-[9px] text-white/90 font-bold bg-black/40 px-1 rounded">You</span>
        </div>

        {/* Live Vitals HUD */}
        <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md rounded-xl p-2.5 text-white/90 text-xs flex items-center gap-3 border border-white/10">
          <div className="flex items-center gap-1.5 text-red-400">
            <span className="material-symbols-outlined text-[16px]">favorite</span>
            <span className="font-bold">72 bpm</span>
          </div>
          <span className="text-white/30">|</span>
          <div className="flex items-center gap-1.5 text-sky-400">
            <span className="material-symbols-outlined text-[16px]">blood_pressure</span>
            <span className="font-bold">118/76</span>
          </div>
          <span className="text-white/30">|</span>
          <div className="flex items-center gap-1.5 text-emerald-400">
            <span className="material-symbols-outlined text-[16px]">ecg</span>
            <span className="font-bold">SpO2 99%</span>
          </div>
        </div>
      </div>

      {/* Call Controls */}
      <div className="flex items-center justify-center gap-4 pb-safe z-10">
        <button
          onClick={() => setMicMuted(!micMuted)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            micMuted ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/30'
          }`}
        >
          <span className="material-symbols-outlined text-[24px]">
            {micMuted ? 'mic_off' : 'mic'}
          </span>
        </button>

        <button
          onClick={endCall}
          className="w-16 h-14 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg hover:bg-red-700 active:scale-95 transition-all"
        >
          <span className="material-symbols-outlined text-[28px]">call_end</span>
        </button>

        <button
          onClick={() => setVideoOff(!videoOff)}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
            videoOff ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/30'
          }`}
        >
          <span className="material-symbols-outlined text-[24px]">
            {videoOff ? 'videocam_off' : 'videocam'}
          </span>
        </button>
      </div>
    </div>
  );
};
