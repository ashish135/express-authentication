import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardPage } from '../pages/DashboardPage';
import { useAuth } from '../context/AuthContext';
import type { AuthContextValue } from '../context/AuthContext';
import { ApiError } from '../api/http';
import { LocationProbe, buildAuth, fakeJwt, renderWithRouter } from './testUtils';

jest.mock('../context/AuthContext', () => ({ useAuth: jest.fn() }));
const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const alice = { username: 'alice', email: 'alice@example.com' };
const token = fakeJwt({ id: 'user-1', sessionId: 'session-1', exp: Math.floor(Date.now() / 1000) + 900 });

function renderDashboard(overrides: Partial<AuthContextValue> = {}) {
  const auth = buildAuth({ status: 'authenticated', user: alice, accessToken: token, ...overrides });
  mockedUseAuth.mockReturnValue(auth);
  renderWithRouter(<DashboardPage />, {
    route: '/dashboard',
    path: '/dashboard',
    extraRoutes: [{ path: '/login', element: <LocationProbe label="Login page" /> }],
  });
  return auth;
}

describe('DashboardPage', () => {
  it('shows the signed-in user and token expiry', () => {
    renderDashboard();

    expect(screen.getByRole('heading', { name: 'Hello, alice' })).toBeInTheDocument();
    expect(screen.getByText('alice@example.com')).toBeInTheDocument();
    expect(screen.queryByText('Unknown')).not.toBeInTheDocument();
  });

  it('reloads the profile from /me', async () => {
    const auth = renderDashboard({ fetchProfile: jest.fn().mockResolvedValue(alice) });

    await userEvent.click(screen.getByRole('button', { name: 'Reload profile' }));

    expect(auth.fetchProfile).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Profile reloaded from the server.')).toBeInTheDocument();
  });

  it('shows an error when reloading the profile fails', async () => {
    renderDashboard({ fetchProfile: jest.fn().mockRejectedValue(new ApiError('User not found!', 404)) });

    await userEvent.click(screen.getByRole('button', { name: 'Reload profile' }));

    expect(await screen.findByText('User not found!')).toBeInTheDocument();
  });

  it('signs out and returns to the login page', async () => {
    const auth = renderDashboard();

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { name: 'Login page' })).toBeInTheDocument();
    expect(screen.getByTestId('location-message')).toHaveTextContent('You have been signed out.');
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(auth.logoutAll).not.toHaveBeenCalled();
  });

  it('signs out of all devices', async () => {
    const auth = renderDashboard();

    await userEvent.click(screen.getByRole('button', { name: 'Sign out of all devices' }));

    expect(await screen.findByTestId('location-message')).toHaveTextContent('Signed out from all devices.');
    expect(auth.logoutAll).toHaveBeenCalledTimes(1);
  });

  it('still navigates to login when the sign-out request fails', async () => {
    renderDashboard({ logout: jest.fn().mockRejectedValue(new ApiError('Invalid refresh token!', 400)) });

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { name: 'Login page' })).toBeInTheDocument();
  });
});
