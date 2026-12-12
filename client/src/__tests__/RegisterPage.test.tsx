import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegisterPage } from '../pages/RegisterPage';
import { VerifyEmailPage } from '../pages/VerifyEmailPage';
import { authApi } from '../api/authApi';
import { ApiError } from '../api/http';
import { renderWithRouter } from './testUtils';

jest.mock('../api/authApi', () => ({
  authApi: { register: jest.fn(), verifyEmail: jest.fn() },
}));
const registerMock = authApi.register as jest.MockedFunction<typeof authApi.register>;

function renderRegister() {
  return renderWithRouter(<RegisterPage />, {
    route: '/register',
    path: '/register',
    extraRoutes: [{ path: '/verify-email', element: <VerifyEmailPage /> }],
  });
}

async function fillForm(values: { username?: string; email?: string; password?: string; confirm?: string }) {
  const user = userEvent.setup();
  if (values.username) await user.type(screen.getByLabelText('Username'), values.username);
  if (values.email) await user.type(screen.getByLabelText('Email'), values.email);
  if (values.password) await user.type(screen.getByLabelText('Password'), values.password);
  if (values.confirm) await user.type(screen.getByLabelText('Confirm password'), values.confirm);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('RegisterPage', () => {
  it('validates every field before calling the API', async () => {
    renderRegister();

    await fillForm({});

    expect(screen.getByText('Username is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByText('Please confirm your password')).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('flags mismatched passwords', async () => {
    renderRegister();

    await fillForm({ username: 'alice', email: 'alice@example.com', password: 'secret123', confirm: 'secret124' });

    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('registers and moves to the verify page with the email pre-filled', async () => {
    registerMock.mockResolvedValue({
      message: 'User created!',
      user: { username: 'alice', email: 'alice@example.com', verified: false },
    });
    renderRegister();

    await fillForm({ username: 'alice', email: 'alice@example.com', password: 'secret123', confirm: 'secret123' });

    expect(await screen.findByRole('heading', { name: 'Verify your email' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('alice@example.com');
    expect(screen.getByText('We sent a 6-digit code to alice@example.com.')).toBeInTheDocument();
    expect(registerMock).toHaveBeenCalledWith({
      username: 'alice',
      email: 'alice@example.com',
      password: 'secret123',
    });
  });

  it('shows the server error when the user already exists', async () => {
    registerMock.mockRejectedValue(new ApiError('Username or email already exists!!', 409));
    renderRegister();

    await fillForm({ username: 'alice', email: 'alice@example.com', password: 'secret123', confirm: 'secret123' });

    expect(await screen.findByText('Username or email already exists!!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled();
  });
});
