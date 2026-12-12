export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;
const OTP_PATTERN = /^\d{6}$/;

export const PASSWORD_MIN_LENGTH = 8;

export function validateEmail(email: string): string | undefined {
  const value = email.trim();
  if (!value) return 'Email is required';
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address';
  return undefined;
}

export function validateUsername(username: string): string | undefined {
  const value = username.trim();
  if (!value) return 'Username is required';
  if (!USERNAME_PATTERN.test(value)) return 'Use 3–30 letters, numbers or underscores';
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) return 'Password is required';
  if (password.length < PASSWORD_MIN_LENGTH) return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Password must contain a letter and a number';
  return undefined;
}

export function validateOtp(otp: string): string | undefined {
  const value = otp.trim();
  if (!value) return 'Verification code is required';
  if (!OTP_PATTERN.test(value)) return 'The code must be 6 digits';
  return undefined;
}

function compact<T>(errors: FieldErrors<T>): FieldErrors<T> {
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => Boolean(v))) as FieldErrors<T>;
}

export interface LoginValues {
  email: string;
  password: string;
}

export function validateLogin(values: LoginValues): FieldErrors<LoginValues> {
  return compact<LoginValues>({
    email: validateEmail(values.email),
    // Existing accounts may predate the strength rules, so login only checks presence.
    password: values.password ? undefined : 'Password is required',
  });
}

export interface RegisterValues {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function validateRegister(values: RegisterValues): FieldErrors<RegisterValues> {
  return compact<RegisterValues>({
    username: validateUsername(values.username),
    email: validateEmail(values.email),
    password: validatePassword(values.password),
    confirmPassword: !values.confirmPassword
      ? 'Please confirm your password'
      : values.confirmPassword !== values.password
        ? 'Passwords do not match'
        : undefined,
  });
}

export interface VerifyEmailValues {
  email: string;
  otp: string;
}

export function validateVerifyEmail(values: VerifyEmailValues): FieldErrors<VerifyEmailValues> {
  return compact<VerifyEmailValues>({
    email: validateEmail(values.email),
    otp: validateOtp(values.otp),
  });
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.keys(errors).length > 0;
}
