import { request } from './http';
import type {
  LoginPayload,
  LoginResponse,
  MeResponse,
  MessageResponse,
  RefreshTokenResponse,
  RegisterPayload,
  RegisterResponse,
  VerifyEmailPayload,
  VerifyEmailResponse,
} from './types';

/**
 * One function per backend route (see src/routes/auth.route.js in the API).
 *
 * | Route                     | Method | Auth                    |
 * |---------------------------|--------|-------------------------|
 * | /api/auth/register        | POST   | –                       |
 * | /api/auth/verify-email    | POST   | –                       |
 * | /api/auth/login           | POST   | sets refresh cookie     |
 * | /api/auth/me              | GET    | Bearer access token     |
 * | /api/auth/refresh-token   | GET    | refresh cookie          |
 * | /api/auth/logout          | GET    | refresh cookie          |
 * | /api/auth/logout-all      | GET    | refresh cookie          |
 */
export const authApi = {
  register: (payload: RegisterPayload) =>
    request<RegisterResponse>('/register', { method: 'POST', body: payload }),

  verifyEmail: (payload: VerifyEmailPayload) =>
    request<VerifyEmailResponse>('/verify-email', { method: 'POST', body: payload }),

  login: (payload: LoginPayload) => request<LoginResponse>('/login', { method: 'POST', body: payload }),

  me: (accessToken: string) => request<MeResponse>('/me', { token: accessToken }),

  refreshToken: () => request<RefreshTokenResponse>('/refresh-token'),

  logout: () => request<MessageResponse>('/logout'),

  logoutAll: () => request<MessageResponse>('/logout-all'),
};

export type AuthApi = typeof authApi;
