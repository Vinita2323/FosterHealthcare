import React from 'react';
import { Link } from 'react-router';

/** Foster Healthcare logo (emblem + wordmark). Pass `to` to make it a link. */
export const BrandLogo = ({ dark = false, compact = false, to, onClick }) => {
  const Wrapper = to ? Link : 'button';
  const wrapperProps = to ? { to } : { type: 'button', onClick };
  return (
    <Wrapper
      {...wrapperProps}
      aria-label="Foster Healthcare home"
      className="flex items-center gap-2 shrink-0"
    >
      <img
        src="/foster-mark.png"
        alt=""
        width="28"
        height="28"
        className="w-7 h-7 rounded-md object-cover bg-white"
      />
      {!compact && (
        <span className={`text-[20px] font-extrabold tracking-tight ${dark ? 'text-white' : 'text-primary'}`}>
          Foster <span className={dark ? 'text-primary-fixed-dim' : 'text-on-surface'}>Healthcare</span>
        </span>
      )}
    </Wrapper>
  );
};
