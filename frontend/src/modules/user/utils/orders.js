/** Shared formatting helpers for pharmacy orders. */
import { ORDER_STATUS, statusLabel } from '../constants/statuses';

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
  [ORDER_STATUS.PLACED]: 'bg-primary-fixed/70 text-on-primary-fixed',
  [ORDER_STATUS.ACCEPTED_BY_PHARMACY]: 'bg-primary-fixed/70 text-on-primary-fixed',
  [ORDER_STATUS.AWAITING_PRESCRIPTION_REVIEW]: 'bg-amber-100 text-amber-800',
  [ORDER_STATUS.PACKED]: 'bg-amber-100 text-amber-800',
  [ORDER_STATUS.DISPATCHED]: 'bg-amber-100 text-amber-800',
  [ORDER_STATUS.OUT_FOR_DELIVERY]: 'bg-amber-100 text-amber-800',
  [ORDER_STATUS.DELIVERED]: 'bg-emerald-50 text-emerald-700',
  [ORDER_STATUS.REFUNDED]: 'bg-emerald-50 text-emerald-700',
  [ORDER_STATUS.CANCELLED]: 'bg-error-container text-on-error-container',
  [ORDER_STATUS.PRESCRIPTION_REJECTED]: 'bg-error-container text-on-error-container'
};

export const orderStatusClass = (status) => ORDER_STATUS_STYLE[status] || 'bg-surface-container text-on-surface-variant';

export const orderStatusLabel = (status) => statusLabel('order', status);

/** True while an order can still change (not delivered, cancelled or refunded). */
export const isOrderActive = (order) =>
  ![ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED, ORDER_STATUS.REFUNDED, ORDER_STATUS.PRESCRIPTION_REJECTED].includes(order.status);

export const orderItemCount = (order) => order.items.reduce((sum, i) => sum + i.qty, 0);

/** "Shelcal 500mg Tablet ×2 +1 more" */
export const orderSummary = (order) => {
  const [first, ...rest] = order.items;
  const firstLabel = first.qty > 1 ? `${first.name} ×${first.qty}` : first.name;
  return rest.length ? `${firstLabel} +${rest.length} more` : firstLabel;
};
