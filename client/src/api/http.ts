/**
 * Minimal fetch wrapper for the auth API.
 *
 * - Always sends cookies (`credentials: 'include'`) so the httpOnly
 *   refresh-token cookie set by the backend travels with every request.
 * - Adds `Authorization: Bearer <token>` when an access token is supplied.
 * - Turns non-2xx responses into an `ApiError` carrying the backend's `message`.
 */

export const API_BASE_URL = '/api/auth';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export const NETWORK_ERROR_MESSAGE = 'Unable to reach the server. Please check your connection and try again.';

export type HttpMethod = 'GET' | 'POST';

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  token?: string | null;
}

function hasMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof (value as { message: unknown }).message === 'string'
  );
}

async function parseBody(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    // Express's default error handler answers with HTML, not JSON.
    return null;
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0);
  }

  const data = await parseBody(response);

  if (!response.ok) {
    const message = hasMessage(data) ? data.message : `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

/** Human-readable message for anything thrown by the API layer. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback;
  return fallback;
}
