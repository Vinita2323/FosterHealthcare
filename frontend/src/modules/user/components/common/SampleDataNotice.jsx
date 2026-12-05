import React from 'react';

/**
 * Tells the user that what they are looking at is sample data, not real
 * providers or products. Required until the catalogue comes from verified partners.
 */
export const SampleDataNotice = ({ children = 'Sample data for demonstration — not real providers or products.', className = '' }) => (
  <p
    className={`flex items-start gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[12px] leading-snug text-amber-900 ${className}`}
  >
    <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
      info
    </span>
    <span>{children}</span>
  </p>
);

/** Small inline "Sample" tag for a single item. */
export const SampleTag = ({ className = '' }) => (
  <span
    className={`inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-semibold uppercase tracking-wide text-amber-900 ${className}`}
  >
    Sample
  </span>
);
