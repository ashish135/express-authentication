import type { ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './Spinner';

/** Renders children only for signed-in users; otherwise redirects to /login. */
export function ProtectedRoute({ children }: { children: ReactElement }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Checking your session…" />;
  if (status === 'unauthenticated') return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

/** Keeps signed-in users away from login/register pages. */
export function PublicOnlyRoute({ children }: { children: ReactElement }) {
  const { status } = useAuth();

  if (status === 'loading') return <Spinner label="Checking your session…" />;
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;
  return children;
}
