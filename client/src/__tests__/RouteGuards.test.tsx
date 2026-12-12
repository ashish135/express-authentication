import { screen } from '@testing-library/react';
import { ProtectedRoute, PublicOnlyRoute } from '../components/RouteGuards';
import { useAuth } from '../context/AuthContext';
import { LocationProbe, buildAuth, renderWithRouter } from './testUtils';

jest.mock('../context/AuthContext', () => ({ useAuth: jest.fn() }));
const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const alice = { username: 'alice', email: 'alice@example.com' };

describe('ProtectedRoute', () => {
  const renderProtected = () =>
    renderWithRouter(
      <ProtectedRoute>
        <p>Secret content</p>
      </ProtectedRoute>,
      {
        route: '/dashboard',
        path: '/dashboard',
        extraRoutes: [{ path: '/login', element: <LocationProbe label="Login page" /> }],
      },
    );

  it('shows a loading state while the session is being restored', () => {
    mockedUseAuth.mockReturnValue(buildAuth({ status: 'loading' }));
    renderProtected();
    expect(screen.getByText('Checking your session…')).toBeInTheDocument();
  });

  it('redirects anonymous users to /login', () => {
    mockedUseAuth.mockReturnValue(buildAuth({ status: 'unauthenticated' }));
    renderProtected();
    expect(screen.getByRole('heading', { name: 'Login page' })).toBeInTheDocument();
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });

  it('renders the page for signed-in users', () => {
    mockedUseAuth.mockReturnValue(buildAuth({ status: 'authenticated', user: alice }));
    renderProtected();
    expect(screen.getByText('Secret content')).toBeInTheDocument();
  });
});

describe('PublicOnlyRoute', () => {
  const renderPublic = () =>
    renderWithRouter(
      <PublicOnlyRoute>
        <p>Login form</p>
      </PublicOnlyRoute>,
      {
        route: '/login',
        path: '/login',
        extraRoutes: [{ path: '/dashboard', element: <LocationProbe label="Dashboard page" /> }],
      },
    );

  it('redirects signed-in users to the dashboard', () => {
    mockedUseAuth.mockReturnValue(buildAuth({ status: 'authenticated', user: alice }));
    renderPublic();
    expect(screen.getByRole('heading', { name: 'Dashboard page' })).toBeInTheDocument();
  });

  it('renders the page for anonymous users', () => {
    mockedUseAuth.mockReturnValue(buildAuth({ status: 'unauthenticated' }));
    renderPublic();
    expect(screen.getByText('Login form')).toBeInTheDocument();
  });
});
