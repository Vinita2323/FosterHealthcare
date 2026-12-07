import React, { useState } from 'react';
import { getInitials } from '../../../../utils/initials';
import { inr } from '../../utils/orders';
import { formatSlot } from '../../utils/slots';

/** Doctor photo, or initials when there is no photo (sample doctors have none). */
export const DoctorAvatar = ({ doctor, size = 56, className = '' }) => {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size };
  if (doctor.avatar && !broken) {
    return <img src={doctor.avatar} alt="" style={style} className={`rounded-xl object-cover shrink-0 ${className}`} onError={() => setBroken(true)} />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ ...style, fontSize: Math.round(size / 3) }}
      className={`rounded-xl bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 ${className}`}
    >
      {getInitials(doctor.name.replace(/^Dr\.?\s*/i, ''))}
    </span>
  );
};

/**
 * The verified badge is shown ONLY when the doctor's registration has actually been verified.
 * Free (sponsored by a programme) and paid promoted placement look clearly different.
 */
export const DoctorBadges = ({ doctor }) => (
  <div className="flex flex-wrap gap-1.5">
    {doctor.verificationStatus === 'verified' && (
      <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-full bg-[#eaf2fd] text-[#0a5fc0] text-[10px] font-semibold">
        <span className="material-symbols-outlined text-[13px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
        Verified
      </span>
    )}
    {doctor.sponsored && (
      <span className="inline-flex items-center gap-1 px-1.5 py-0 rounded-full bg-[#eaf6e8] text-[#2f8f2a] text-[10px] font-semibold">
        <span className="material-symbols-outlined text-[13px]">volunteer_activism</span>
        Free – sponsored by {doctor.sponsored.programme}
      </span>
    )}
    {doctor.promoted && !doctor.sponsored && (
      <span className="inline-flex items-center px-1.5 py-0 rounded-full border border-[#cfd8e3] text-on-surface-variant text-[10px] font-medium">
        Sponsored listing
      </span>
    )}
  </div>
);

export const FeeText = ({ doctor, className = '' }) =>
  doctor.fee === 0 ? (
    <span className={`font-bold text-[#2f8f2a] ${className}`}>Free</span>
  ) : (
    <span className={`font-bold text-on-surface ${className}`}>{inr(doctor.fee)}</span>
  );

/** "Today, 05:30 PM" style text for the next free slot. */
export const NextSlot = ({ slot }) => {
  if (!slot) return <span className="text-on-surface-variant">No slots in the next 30 days</span>;
  return <span>{formatSlot(slot.date, slot.time)}</span>;
};
