/** Shared formatting helpers for pharmacy orders. */

export const inr = (value) =>
  `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2
  })}`;

/** "26 Nov" */
export const formatOrderDay = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** "26 Nov 2026, 2:45 pm" */
export const formatOrderDateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

export const ORDER_STATUS_STYLE = {
  Confirmed: 'bg-primary-fixed/70 text-on-primary-fixed',
  'On the way': 'bg-amber-100 text-amber-800',
  Delivered: 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-error-container text-on-error-container'
};

export const orderStatusClass = (status) => ORDER_STATUS_STYLE[status] || 'bg-surface-container text-on-surface-variant';

export const orderItemCount = (order) => order.items.reduce((sum, i) => sum + i.qty, 0);

/** "Shelcal 500mg Tablet ×2 +1 more" */
export const orderSummary = (order) => {
  const [first, ...rest] = order.items;
  const firstLabel = first.qty > 1 ? `${first.name} ×${first.qty}` : first.name;
  return rest.length ? `${firstLabel} +${rest.length} more` : firstLabel;
};
