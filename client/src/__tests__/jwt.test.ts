import { decodeJwt, getTokenExpiry } from '../utils/jwt';
import { fakeJwt } from './testUtils';

describe('jwt utils', () => {
  it('decodes the payload of a JWT', () => {
    const token = fakeJwt({ id: 'user-1', sessionId: 'session-1', exp: 1_700_000_000 });
    expect(decodeJwt(token)).toEqual({ id: 'user-1', sessionId: 'session-1', exp: 1_700_000_000 });
  });

  it('returns null for malformed tokens', () => {
    expect(decodeJwt('not-a-jwt')).toBeNull();
    expect(decodeJwt('a.%%%.c')).toBeNull();
  });

  it('returns the expiry as a Date', () => {
    const token = fakeJwt({ exp: 1_700_000_000 });
    expect(getTokenExpiry(token)?.getTime()).toBe(1_700_000_000_000);
  });

  it('returns null when there is no exp claim', () => {
    expect(getTokenExpiry(fakeJwt({ id: 'x' }))).toBeNull();
  });
});
