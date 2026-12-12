import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from '../pages/LoginPage';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/http';
import { LocationProbe, buildAuth, renderWithRouter } from './testUtils';
import type { RouteEntry } from './testUtils';

jest.mock('../context/AuthContext', () => ({ useAuth: jest.fn() }));
const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const loginResponse = {
  message: 'Logged in successfully!',
  user: { username: 'alice', email: 'alice@example.com' },
  accessToken: 'token',
};

function renderLogin(route: RouteEntry = '/login') {
  return renderWithRouter(<LoginPage />, {
    route,
    path: '/login',
    extraRoutes: [
      { path: '/dashboard', element: <LocationProbe label="Dashboard page" /> },
      { path: '/settings', element: <LocationProbe label="Settings page" /> },
      { path: '/verify-email', element: <LocationProbe label="Verify page" /> },
    ],
  });
}

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  return user;
}

describe('LoginPage', () => {
  it('shows validation errors and does not call the API for an empty form', async () => {
    const auth = buildAuth();
    mockedUseAuth.mockReturnValue(auth);
    renderLogin();

    await fillAndSubmit('', '');

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('logs in and redirects to the dashboard', async () => {
    const auth = buildAuth({ login: jest.fn().mockResolvedValue(loginResponse) });
    mockedUseAuth.mockReturnValue(auth);
    renderLogin();

    await fillAndSubmit('  alice@example.com ', 'secret123');

    expect(await screen.findByRole('heading', { name: 'Dashboard page' })).toBeInTheDocument();
    expect(auth.login).toHaveBeenCalledWith({ email: 'alice@example.com', password: 'secret123' });
  });

  it('returns the user to the page they originally requested', async () => {
    mockedUseAuth.mockReturnValue(buildAuth({ login: jest.fn().mockResolvedValue(loginResponse) }));
    renderLogin({ pathname: '/login', state: { from: { pathname: '/settings' } } });

    await fillAndSubmit('alice@example.com', 'secret123');

    expect(await screen.findByRole('heading', { name: 'Settings page' })).toBeInTheDocument();
  });

  it('shows the server error message', async () => {
    mockedUseAuth.mockReturnValue(
      buildAuth({ login: jest.fn().mockRejectedValue(new ApiError('Invalid password!', 401)) }),
    );
    renderLogin();

    await fillAndSubmit('alice@example.com', 'wrong-pass');

    expect(await screen.findByText('Invalid password!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('offers a link to verify the email when the account is not verified', async () => {
    mockedUseAuth.mockReturnValue(
      buildAuth({ login: jest.fn().mockRejectedValue(new ApiError('Email not verified!', 401)) }),
    );
    renderLogin();

    const user = await fillAndSubmit('alice@example.com', 'secret123');
    const link = await screen.findByRole('link', { name: 'Verify your email' });
    expect(link).toHaveAttribute('href', '/verify-email?email=alice%40example.com');

    await user.click(link);
    await waitFor(() => expect(screen.getByTestId('location-search')).toHaveTextContent('?email=alice%40example.com'));
  });

  it('shows a success message passed through navigation state', () => {
    mockedUseAuth.mockReturnValue(buildAuth());
    renderLogin({ pathname: '/login', state: { message: 'Email verified! You can now sign in.' } });

    expect(screen.getByText('Email verified! You can now sign in.')).toBeInTheDocument();
  });
});
