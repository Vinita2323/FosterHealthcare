export const AVAILABILITY = {
  available: { label: 'Available now', cls: 'bg-emerald-50 text-emerald-700', act: true },
  limited: { label: 'Limited quota', cls: 'bg-amber-100 text-amber-800', act: true },
  coming_soon: { label: 'Coming soon / not yet available', cls: 'bg-surface-container text-on-surface-variant', act: false },
  closed: { label: 'Closed', cls: 'bg-error-container text-on-error-container', act: false }
};

export const availabilityText = (p) => (p.availability === 'limited' ? `Limited quota (${p.quotaLeft} left)` : AVAILABILITY[p.availability].label);
