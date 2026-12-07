import React from 'react';
import { formatDate } from './hospitalConfig';

/** Verification is shown as it is in the data. An unverified sample hospital never looks verified. */
export const VerificationLine = ({ h }) => (
  <p className={`text-[12px] mt-1 font-semibold ${h.verificationStatus === 'verified' ? 'text-primary' : 'text-on-surface-variant'}`}>
    {h.verificationStatus === 'verified' ? `Verified · last checked ${h.lastVerified ? formatDate(h.lastVerified) : 'date not recorded'}` : 'Not verified (sample data) · never checked'}
  </p>
);
