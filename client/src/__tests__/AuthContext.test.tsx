import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';
import { ApiError } from '../api/http';

jest.mock('../api/authApi', () => ({
  authApi: {
    register: jest.fn(),
    verifyEmail: jest.fn(),
    login: jest.fn(),
    me: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
    logoutAll: jest.fn(),
  },
}));

const api = authApi as jest.Mocked<typeof authApi>;
const alice = { username: 'alice', email: 'alice@example.com' };

function Probe() {
  const auth = useAuth();
  return (
    <div>
      <span data-testid="status">{auth.status}</span>
      <span data-testid="user">{auth.user?.username ?? ''}</span>
      <span data-testid="token">{auth.accessToken ?? ''}</span>
      <button onClick={() => auth.login({ email: alice.email, password: 'secret123' }).catch(() => undefined)}>
        login
      </button>
      <button onClick={() => auth.logout().catch(() => undefined)}>logout</button>
      <button onClick={() => auth.logoutAll().catch(() => undefined)}>logout all</button>
      <button onClick={() => auth.fetchProfile().catch(() => undefined)}>profile</button>
    </div>
  );
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

const status = () => screen.getByTestId('status');

beforeEach(() => {
  // Drop queued mockResolvedValueOnce values so tests stay independent.
  jest.resetAllMocks();
});

describe('AuthProvider', () => {
  it('restores the session from the refresh cookie on mount', async () => {
    api.refreshToken.mockResolvedValue({ message: 'ok', accessToken: 'token-1' });
    api.me.mockResolvedValue({ message: 'ok', user: alice });

    renderProvider();

    expect(status()).toHaveTextContent(/^loading$/);
    await waitFor(() => expect(status()).toHaveTextContent(/^authenticated$/));
    expect(screen.getByTestId('user')).toHaveTextContent('alice');
    expect(api.me).toHaveBeenCalledWith('token-1');
  });

  it('becomes unauthenticated when there is no valid refresh cookie', async () => {
    api.refreshToken.mockRejectedValue(new ApiError('Refresh token not found!', 401));

    renderProvider();

    await waitFor(() => expect(status()).toHaveTextContent(/^unauthenticated$/));
    expect(api.me).not.toHaveBeenCalled();
  });

  it('stores the user and access token after login', async () => {
    api.refreshToken.mockRejectedValue(new ApiError('Refresh token not found!', 401));
    api.login.mockResolvedValue({ message: 'Logged in successfully!', user: alice, accessToken: 'token-2' });

    renderProvider();
    await waitFor(() => expect(status()).toHaveTextContent(/^unauthenticated$/));

    await userEvent.click(screen.getByRole('button', { name: 'login' }));

    await waitFor(() => expect(status()).toHaveTextContent(/^authenticated$/));
    expect(screen.getByTestId('token')).toHaveTextContent('token-2');
    expect(api.login).toHaveBeenCalledWith({ email: alice.email, password: 'secret123' });
  });

  it('clears the local session on logout even if the server call fails', async () => {
    api.refreshToken.mockResolvedValue({ message: 'ok', accessToken: 'token-1' });
    api.me.mockResolvedValue({ message: 'ok', user: alice });
    api.logout.mockRejectedValue(new ApiError('Invalid refresh token!', 400));

    renderProvider();
    await waitFor(() => expect(status()).toHaveTextContent(/^authenticated$/));

    await userEvent.click(screen.getByRole('button', { name: 'logout' }));

    await waitFor(() => expect(status()).toHaveTextContent(/^unauthenticated$/));
    expect(screen.getByTestId('user')).toHaveTextContent('');
  });

  it('calls logout-all and clears the session', async () => {
    api.refreshToken.mockResolvedValue({ message: 'ok', accessToken: 'token-1' });
    api.me.mockResolvedValue({ message: 'ok', user: alice });
    api.logoutAll.mockResolvedValue({ message: 'Logged out from all devices successfully!' });

    renderProvider();
    await waitFor(() => expect(status()).toHaveTextContent(/^authenticated$/));

    await userEvent.click(screen.getByRole('button', { name: 'logout all' }));

    await waitFor(() => expect(status()).toHaveTextContent(/^unauthenticated$/));
    expect(api.logoutAll).toHaveBeenCalledTimes(1);
  });

  it('refreshes the access token once when /me returns 401', async () => {
    api.refreshToken
      .mockResolvedValueOnce({ message: 'ok', accessToken: 'token-1' })
      .mockResolvedValueOnce({ message: 'ok', accessToken: 'token-2' });
    api.me
      .mockResolvedValueOnce({ message: 'ok', user: alice })
      .mockRejectedValueOnce(new ApiError('Invalid or expired token!', 401))
      .mockResolvedValueOnce({ message: 'ok', user: { ...alice, username: 'alice2' } });

    renderProvider();
    await waitFor(() => expect(status()).toHaveTextContent(/^authenticated$/));

    await userEvent.click(screen.getByRole('button', { name: 'profile' }));

    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('alice2'));
    expect(screen.getByTestId('token')).toHaveTextContent('token-2');
    expect(api.refreshToken).toHaveBeenCalledTimes(2);
    expect(api.me).toHaveBeenLastCalledWith('token-2');
  });

  it('signs out when the token cannot be refreshed', async () => {
    api.refreshToken
      .mockResolvedValueOnce({ message: 'ok', accessToken: 'token-1' })
      .mockRejectedValueOnce(new ApiError('Invalid refresh token!', 400));
    api.me
      .mockResolvedValueOnce({ message: 'ok', user: alice })
      .mockRejectedValueOnce(new ApiError('Invalid or expired token!', 401));

    renderProvider();
    await waitFor(() => expect(status()).toHaveTextContent(/^authenticated$/));

    await userEvent.click(screen.getByRole('button', { name: 'profile' }));

    await waitFor(() => expect(status()).toHaveTextContent(/^unauthenticated$/));
  });

  it('throws when useAuth is used outside the provider', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow('useAuth must be used within an AuthProvider');
    consoleError.mockRestore();
  });
});
