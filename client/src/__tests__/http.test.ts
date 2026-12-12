import { API_BASE_URL, ApiError, NETWORK_ERROR_MESSAGE, getErrorMessage, request } from '../api/http';
import { htmlResponse, jsonResponse } from './testUtils';

const fetchMock = jest.fn() as jest.MockedFunction<typeof fetch>;

beforeEach(() => {
  globalThis.fetch = fetchMock;
  fetchMock.mockReset();
});

describe('request', () => {
  it('performs a GET with cookies and returns the parsed JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { message: 'ok' }));

    await expect(request('/refresh-token')).resolves.toEqual({ message: 'ok' });

    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/refresh-token`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      credentials: 'include',
      body: undefined,
    });
  });

  it('sends a JSON body and content type for POST requests', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { message: 'User created!' }));

    await request('/register', { method: 'POST', body: { email: 'a@b.co' } });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ email: 'a@b.co' }));
    expect(init?.headers).toMatchObject({ 'Content-Type': 'application/json' });
  });

  it('adds a Bearer token when one is provided', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await request('/me', { token: 'abc.def.ghi' });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer abc.def.ghi' });
  });

  it('throws an ApiError with the backend message on failure', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { message: 'Invalid password!' }));

    const error = await request('/login', { method: 'POST', body: {} }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401, message: 'Invalid password!' });
  });

  it('falls back to a generic message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValue(htmlResponse(500));

    await expect(request('/me')).rejects.toMatchObject({
      status: 500,
      message: 'Request failed with status 500',
    });
  });

  it('wraps network failures in an ApiError with status 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(request('/me')).rejects.toMatchObject({ status: 0, message: NETWORK_ERROR_MESSAGE });
  });
});

describe('getErrorMessage', () => {
  it('uses the message of an Error', () => {
    expect(getErrorMessage(new ApiError('Nope', 400))).toBe('Nope');
    expect(getErrorMessage(new Error('Boom'))).toBe('Boom');
  });

  it('falls back for unknown values', () => {
    expect(getErrorMessage('oops')).toBe('Something went wrong. Please try again.');
    expect(getErrorMessage(null, 'Custom')).toBe('Custom');
  });
});
