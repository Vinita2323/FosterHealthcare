import { ApiError } from './errors';

/**
 * Sends requests to a real backend. Used when VITE_API_ADAPTER=http.
 * The backend must implement the endpoints in CONTRACT.md and return errors as
 * JSON: { "code": "...", "message": "...", "field": "..." }.
 */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export const httpTransport = async ({ method, path, body, token }) => {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', {
      status: 0,
      code: 'network_error'
    });
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.message || 'Something went wrong. Please try again.', {
      status: response.status,
      code: data?.code || 'http_error',
      field: data?.field || null,
      retryAfter: data?.retryAfter ?? null
    });
  }
  return data;
};
