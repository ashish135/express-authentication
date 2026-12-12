import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VerifyEmailPage } from '../pages/VerifyEmailPage';
import { authApi } from '../api/authApi';
import { ApiError } from '../api/http';
import { LocationProbe, renderWithRouter } from './testUtils';

jest.mock('../api/authApi', () => ({
  authApi: { verifyEmail: jest.fn() },
}));
const verifyMock = authApi.verifyEmail as jest.MockedFunction<typeof authApi.verifyEmail>;

function renderVerify(route = '/verify-email?email=alice%40example.com') {
  return renderWithRouter(<VerifyEmailPage />, {
    route,
    path: '/verify-email',
    extraRoutes: [{ path: '/login', element: <LocationProbe label="Login page" /> }],
  });
}

describe('VerifyEmailPage', () => {
  it('pre-fills the email from the query string', () => {
    renderVerify();
    expect(screen.getByLabelText('Email')).toHaveValue('alice@example.com');
  });

  it('keeps only digits in the code field (max 6)', async () => {
    renderVerify();
    await userEvent.type(screen.getByLabelText('Verification code'), '12 3-45a67');
    expect(screen.getByLabelText('Verification code')).toHaveValue('123456');
  });

  it('validates the code before calling the API', async () => {
    renderVerify();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Verification code'), '123');
    await user.click(screen.getByRole('button', { name: 'Verify email' }));

    expect(screen.getByText('The code must be 6 digits')).toBeInTheDocument();
    expect(verifyMock).not.toHaveBeenCalled();
  });

  it('verifies the email and redirects to login with a success message', async () => {
    verifyMock.mockResolvedValue({
      message: 'Email verified successfully!',
      user: { username: 'alice', email: 'alice@example.com', verified: true },
    });
    renderVerify();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Verification code'), '654321');
    await user.click(screen.getByRole('button', { name: 'Verify email' }));

    expect(await screen.findByRole('heading', { name: 'Login page' })).toBeInTheDocument();
    expect(screen.getByTestId('location-message')).toHaveTextContent('Email verified! You can now sign in.');
    expect(verifyMock).toHaveBeenCalledWith({ email: 'alice@example.com', otp: '654321' });
  });

  it('shows the server error for a wrong code', async () => {
    verifyMock.mockRejectedValue(new ApiError('OTP not found!!', 401));
    renderVerify();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Verification code'), '000000');
    await user.click(screen.getByRole('button', { name: 'Verify email' }));

    expect(await screen.findByText('OTP not found!!')).toBeInTheDocument();
  });
});
