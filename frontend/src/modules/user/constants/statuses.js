/**
 * Status values shared by the patient app and the API.
 * Always store and compare these values; show users the matching label.
 */

export const APPOINTMENT_STATUS = {
  PENDING_PAYMENT: 'pending_payment',
  CONFIRMED: 'confirmed',
  RESCHEDULED: 'rescheduled',
  CANCELLED_BY_PATIENT: 'cancelled_by_patient',
  CANCELLED_BY_DOCTOR: 'cancelled_by_doctor',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  NO_SHOW: 'no_show',
  FAILED: 'failed'
};

export const CONSULTATION_STATUS = {
  WAITING: 'waiting',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  COMPLETED: 'completed',
  FAILED: 'failed'
};

export const LAB_BOOKING_STATUS = {
  BOOKED: 'booked',
  COLLECTOR_ASSIGNED: 'collector_assigned',
  SAMPLE_COLLECTED: 'sample_collected',
  RECEIVED_AT_LAB: 'received_at_lab',
  PROCESSING: 'processing',
  QUALITY_REVIEW: 'quality_review',
  REPORT_READY: 'report_ready',
  CANCELLED: 'cancelled'
};

export const ORDER_STATUS = {
  PLACED: 'placed',
  AWAITING_PRESCRIPTION_REVIEW: 'awaiting_prescription_review',
  PRESCRIPTION_REJECTED: 'prescription_rejected',
  ACCEPTED_BY_PHARMACY: 'accepted_by_pharmacy',
  PACKED: 'packed',
  DISPATCHED: 'dispatched',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  RETURN_REQUESTED: 'return_requested',
  REFUNDED: 'refunded'
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed',
  REFUND_INITIATED: 'refund_initiated',
  REFUNDED: 'refunded'
};

export const SEVA_CASE_STATUS = {
  RECEIVED: 'received',
  DOCUMENTS_NEEDED: 'documents_needed',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  DECLINED: 'declined',
  FUNDED: 'funded',
  COMPLETED: 'completed'
};

export const EMERGENCY_REQUEST_STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  ACKNOWLEDGED_BY_PROVIDER: 'acknowledged_by_provider',
  ASSIGNED: 'assigned',
  EN_ROUTE: 'en_route',
  ARRIVED: 'arrived',
  CLOSED: 'closed',
  FAILED: 'failed'
};

/** What the user sees for each status. */
export const STATUS_LABELS = {
  appointment: {
    pending_payment: 'Awaiting payment',
    confirmed: 'Confirmed',
    rescheduled: 'Rescheduled',
    cancelled_by_patient: 'Cancelled by you',
    cancelled_by_doctor: 'Cancelled by doctor',
    in_progress: 'In progress',
    completed: 'Completed',
    no_show: 'Missed',
    failed: 'Failed'
  },
  consultation: {
    waiting: 'Waiting for the doctor',
    connecting: 'Connecting',
    connected: 'Connected',
    reconnecting: 'Reconnecting',
    completed: 'Completed',
    failed: 'Call failed'
  },
  lab: {
    booked: 'Booked',
    collector_assigned: 'Collector assigned',
    sample_collected: 'Sample collected',
    received_at_lab: 'Received at lab',
    processing: 'Processing',
    quality_review: 'Quality review',
    report_ready: 'Report ready',
    cancelled: 'Cancelled'
  },
  order: {
    placed: 'Order placed',
    awaiting_prescription_review: 'Awaiting prescription review',
    prescription_rejected: 'Prescription rejected',
    accepted_by_pharmacy: 'Accepted by pharmacy',
    packed: 'Packed',
    dispatched: 'Dispatched',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    return_requested: 'Return requested',
    refunded: 'Refunded'
  },
  payment: {
    pending: 'Payment pending',
    success: 'Paid',
    failed: 'Payment failed',
    refund_initiated: 'Refund initiated',
    refunded: 'Refunded'
  },
  seva: {
    received: 'Application received',
    documents_needed: 'Documents needed',
    under_review: 'Under review',
    approved: 'Approved',
    declined: 'Declined',
    funded: 'Funded',
    completed: 'Completed'
  },
  emergency: {
    draft: 'Not sent',
    sent: 'Sent – awaiting provider confirmation',
    acknowledged_by_provider: 'Acknowledged by provider',
    assigned: 'Ambulance assigned',
    en_route: 'On the way',
    arrived: 'Arrived',
    closed: 'Closed',
    failed: 'Could not be completed'
  }
};

/** statusLabel('order', 'delivered') -> 'Delivered' */
export const statusLabel = (domain, status) => STATUS_LABELS[domain]?.[status] ?? status;
