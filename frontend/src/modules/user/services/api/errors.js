/**
 * The one error type every API call throws.
 * status – HTTP-style status (0 = could not reach the server)
 * code   – stable machine-readable reason, e.g. 'slot_taken'
 * field  – form field the error belongs to, when there is one
 * retryAfter – seconds until the request may be repeated (e.g. resending a code)
 */
export class ApiError extends Error {
  constructor(message, { status = 500, code = 'error', field = null, retryAfter = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = field;
    this.retryAfter = retryAfter; // seconds to wait before retrying, when the server says so
  }
}

/** A message that is safe to show the user for any thrown value. */
export const errorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err instanceof ApiError ? err.message : fallback;
