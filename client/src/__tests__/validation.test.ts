import {
  hasErrors,
  validateEmail,
  validateLogin,
  validateOtp,
  validatePassword,
  validateRegister,
  validateUsername,
  validateVerifyEmail,
} from '../utils/validation';

describe('field validators', () => {
  it('validateEmail', () => {
    expect(validateEmail('')).toBe('Email is required');
    expect(validateEmail('not-an-email')).toBe('Enter a valid email address');
    expect(validateEmail('  user@example.com ')).toBeUndefined();
  });

  it('validateUsername', () => {
    expect(validateUsername('')).toBe('Username is required');
    expect(validateUsername('ab')).toMatch(/3–30/);
    expect(validateUsername('has space')).toMatch(/3–30/);
    expect(validateUsername('ashish_135')).toBeUndefined();
  });

  it('validatePassword', () => {
    expect(validatePassword('')).toBe('Password is required');
    expect(validatePassword('a1')).toMatch(/at least 8/);
    expect(validatePassword('onlyletters')).toMatch(/letter and a number/);
    expect(validatePassword('12345678')).toMatch(/letter and a number/);
    expect(validatePassword('secret123')).toBeUndefined();
  });

  it('validateOtp', () => {
    expect(validateOtp('')).toBe('Verification code is required');
    expect(validateOtp('12345')).toBe('The code must be 6 digits');
    expect(validateOtp('12a456')).toBe('The code must be 6 digits');
    expect(validateOtp('123456')).toBeUndefined();
  });
});

describe('form validators', () => {
  it('validateLogin only requires a password to be present', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'Email is required',
      password: 'Password is required',
    });
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });

  it('validateRegister checks every field and password confirmation', () => {
    const errors = validateRegister({
      username: 'ok_name',
      email: 'a@b.co',
      password: 'secret123',
      confirmPassword: 'different1',
    });
    expect(errors).toEqual({ confirmPassword: 'Passwords do not match' });

    expect(
      validateRegister({ username: '', email: '', password: '', confirmPassword: '' }),
    ).toEqual({
      username: 'Username is required',
      email: 'Email is required',
      password: 'Password is required',
      confirmPassword: 'Please confirm your password',
    });
  });

  it('validateVerifyEmail', () => {
    expect(validateVerifyEmail({ email: 'a@b.co', otp: '123456' })).toEqual({});
    expect(validateVerifyEmail({ email: 'bad', otp: '1' })).toEqual({
      email: 'Enter a valid email address',
      otp: 'The code must be 6 digits',
    });
  });

  it('hasErrors', () => {
    expect(hasErrors({})).toBe(false);
    expect(hasErrors({ email: 'x' })).toBe(true);
  });
});
