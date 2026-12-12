import { authApi } from '../api/authApi';
import { request } from '../api/http';

jest.mock('../api/http', () => ({
  ...jest.requireActual('../api/http'),
  request: jest.fn().mockResolvedValue({ message: 'ok' }),
}));

const requestMock = request as jest.MockedFunction<typeof request>;

describe('authApi', () => {
  it('register → POST /register', async () => {
    const payload = { username: 'ashish', email: 'a@b.co', password: 'secret123' };
    await authApi.register(payload);
    expect(requestMock).toHaveBeenCalledWith('/register', { method: 'POST', body: payload });
  });

  it('verifyEmail → POST /verify-email', async () => {
    const payload = { email: 'a@b.co', otp: '123456' };
    await authApi.verifyEmail(payload);
    expect(requestMock).toHaveBeenCalledWith('/verify-email', { method: 'POST', body: payload });
  });

  it('login → POST /login', async () => {
    const payload = { email: 'a@b.co', password: 'secret123' };
    await authApi.login(payload);
    expect(requestMock).toHaveBeenCalledWith('/login', { method: 'POST', body: payload });
  });

  it('me → GET /me with the access token', async () => {
    await authApi.me('token-1');
    expect(requestMock).toHaveBeenCalledWith('/me', { token: 'token-1' });
  });

  it.each([
    ['refreshToken', '/refresh-token'],
    ['logout', '/logout'],
    ['logoutAll', '/logout-all'],
  ] as const)('%s → GET %s', async (method: 'refreshToken' | 'logout' | 'logoutAll', path: string) => {
    await authApi[method]();
    expect(requestMock).toHaveBeenCalledWith(path);
  });
});
