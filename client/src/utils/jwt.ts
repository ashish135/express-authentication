export interface AccessTokenPayload {
  id?: string;
  sessionId?: string;
  iat?: number;
  exp?: number;
}

function base64UrlDecode(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  return atob(padded);
}

/**
 * Reads (does not verify) a JWT payload. Used only for display purposes such
 * as showing when the access token expires — the server is the source of truth.
 */
export function decodeJwt(token: string): AccessTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload: unknown = JSON.parse(base64UrlDecode(parts[1]));
    return typeof payload === 'object' && payload !== null ? (payload as AccessTokenPayload) : null;
  } catch {
    return null;
  }
}

/** Expiry as a Date, or null when the token has no readable `exp`. */
export function getTokenExpiry(token: string): Date | null {
  const payload = decodeJwt(token);
  return payload?.exp ? new Date(payload.exp * 1000) : null;
}
