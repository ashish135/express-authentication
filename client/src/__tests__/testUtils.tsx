import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { AuthContextValue } from '../context/AuthContext';

export type RouteEntry =string | { pathname: string; search?: string; state?: unknown };

interface RenderOptions {
  /** URL the router starts at. */
  route?: RouteEntry;
  /** Route pattern the element under test is mounted on. */
  path?: string;
  /** Additional routes, e.g. redirect targets. */
  extraRoutes?: Array<{ path: string; element: ReactElement }>;
}

export function renderWithRouter(element: ReactElement, options: RenderOptions = {}) {
  const { route = '/', path = '/', extraRoutes = [] } = options;
  return render(
    <MemoryRouter initialEntries={[route]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path={path} element={element} />
        {extraRoutes.map((r) => (
          <Route key={r.path} path={r.path} element={r.element} />
        ))}
      </Routes>
    </MemoryRouter>,
  );
}

/** Renders where the router landed, so tests can assert on redirects. */
export function LocationProbe({ label }: { label: string }) {
  const location = useLocation();
  const message = (location.state as { message?: string } | null)?.message;
  return (
    <div>
      <h1>{label}</h1>
      <p data-testid="location-search">{location.search}</p>
      {message && <p data-testid="location-message">{message}</p>}
    </div>
  );
}

export function buildAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    status: 'unauthenticated',
    user: null,
    accessToken: null,
    login: jest.fn(),
    logout: jest.fn().mockResolvedValue(undefined),
    logoutAll: jest.fn().mockResolvedValue(undefined),
    fetchProfile: jest.fn(),
    ...overrides,
  };
}

function base64Url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

/** Unsigned JWT-shaped string for display-only tests. */
export function fakeJwt(payload: object): string {
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url(payload)}.signature`;
}

export function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

export function htmlResponse(status: number): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      throw new SyntaxError('Unexpected token <');
    },
  } as unknown as Response;
}
