import React from 'react';
import { Link } from 'react-router';

/** Self-contained CuraHealth logo (icon mark + wordmark). Pass `to` to make it a link. */
export const BrandLogo = ({ dark = false, compact = false, to, onClick }) => {
  const Wrapper = to ? Link : 'button';
  const wrapperProps = to ? { to } : { type: 'button', onClick };
  return (
  <Wrapper
    {...wrapperProps}
    aria-label="CuraHealth home"
    className="flex items-center gap-2 shrink-0"
  >
    <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center shadow-sm">
      <span
        className="material-symbols-outlined text-white text-[22px]"
        style={{ fontVariationSettings: "'FILL' 1" }}
      >
        ecg_heart
      </span>
    </span>
    {!compact && (
      <span className={`text-[20px] font-extrabold tracking-tight ${dark ? 'text-white' : 'text-primary'}`}>
        Cura<span className={dark ? 'text-primary-fixed-dim' : 'text-on-surface'}>Health</span>
      </span>
    )}
  </Wrapper>
  );
};
