/** Shapes returned by the Express backend under /api/auth. */

export interface User {
  username: string;
  email: string;
  verified?: boolean;
}

export interface MessageResponse {
  message: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface RegisterResponse extends MessageResponse {
  user: User;
}

export interface VerifyEmailPayload {
  email: string;
  otp: string;
}

export interface VerifyEmailResponse extends MessageResponse {
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse extends MessageResponse {
  user: User;
  accessToken: string;
}

export interface MeResponse extends MessageResponse {
  user: User;
}

export interface RefreshTokenResponse extends MessageResponse {
  accessToken: string;
}
