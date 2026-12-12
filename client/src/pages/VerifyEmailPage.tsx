import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { TextField } from '../components/TextField';
import { Alert } from '../components/Alert';
import { authApi } from '../api/authApi';
import { getErrorMessage } from '../api/http';
import { hasErrors, validateVerifyEmail } from '../utils/validation';
import type { FieldErrors, VerifyEmailValues } from '../utils/validation';

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const info = (location.state as { message?: string } | null)?.message;

  const [values, setValues] = useState<VerifyEmailValues>({
    email: searchParams.get('email') ?? '',
    otp: '',
  });
  const [errors, setErrors] = useState<FieldErrors<VerifyEmailValues>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name } = event.target;
    // Keep only digits in the OTP box so pasted codes like "123 456" still work.
    const value = name === 'otp' ? event.target.value.replace(/\D/g, '').slice(0, 6) : event.target.value;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const nextErrors = validateVerifyEmail(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setSubmitting(true);
    try {
      await authApi.verifyEmail({ email: values.email.trim(), otp: values.otp.trim() });
      navigate('/login', { replace: true, state: { message: 'Email verified! You can now sign in.' } });
    } catch (error) {
      setServerError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Enter the 6-digit code from your inbox"
      footer={
        <p>
          Already verified? <Link to="/login">Sign in</Link>
        </p>
      }
    >
      {info && !serverError && <Alert variant="info">{info}</Alert>}
      {serverError && <Alert variant="error">{serverError}</Alert>}

      <form onSubmit={handleSubmit} noValidate>
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <TextField
          label="Verification code"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          className="otp-input"
          value={values.otp}
          onChange={handleChange}
          error={errors.otp}
        />
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Verifying…' : 'Verify email'}
        </button>
      </form>
    </AuthLayout>
  );
}
