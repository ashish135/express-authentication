import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/http';
import { getTokenExpiry } from '../utils/jwt';

type Action = 'refresh' | 'logout' | 'logoutAll' | null;

export function DashboardPage() {
  const { user, accessToken, fetchProfile, logout, logoutAll } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState<Action>(null);
  const [notice, setNotice] = useState<{ variant: 'success' | 'error'; text: string } | null>(null);

  const expiry = accessToken ? getTokenExpiry(accessToken) : null;

  const handleRefresh = async () => {
    setPending('refresh');
    setNotice(null);
    try {
      await fetchProfile();
      setNotice({ variant: 'success', text: 'Profile reloaded from the server.' });
    } catch (error) {
      setNotice({ variant: 'error', text: getErrorMessage(error) });
    } finally {
      setPending(null);
    }
  };

  const handleSignOut = async (all: boolean) => {
    setPending(all ? 'logoutAll' : 'logout');
    try {
      await (all ? logoutAll() : logout());
    } catch {
      // The local session is cleared regardless; nothing else to do.
    }
    navigate('/login', {
      replace: true,
      state: { message: all ? 'Signed out from all devices.' : 'You have been signed out.' },
    });
  };

  return (
    <main className="dashboard">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            ◆
          </span>{' '}
          Node Auth
        </div>
        <button type="button" className="btn btn--ghost" onClick={() => handleSignOut(false)} disabled={pending !== null}>
          {pending === 'logout' ? 'Signing out…' : 'Sign out'}
        </button>
      </header>

      <section className="card card--wide" aria-labelledby="dashboard-title">
        <div className="avatar" aria-hidden="true">
          {user?.username.charAt(0).toUpperCase()}
        </div>
        <h1 id="dashboard-title">Hello, {user?.username}</h1>
        <p className="subtitle">You are signed in.</p>

        {notice && <Alert variant={notice.variant}>{notice.text}</Alert>}

        <dl className="details">
          <div>
            <dt>Username</dt>
            <dd>{user?.username}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user?.email}</dd>
          </div>
          <div>
            <dt>Access token expires</dt>
            <dd>{expiry ? expiry.toLocaleTimeString() : 'Unknown'}</dd>
          </div>
        </dl>

        <div className="actions">
          <button type="button" className="btn btn--secondary" onClick={handleRefresh} disabled={pending !== null}>
            {pending === 'refresh' ? 'Reloading…' : 'Reload profile'}
          </button>
          <button type="button" className="btn btn--danger" onClick={() => handleSignOut(true)} disabled={pending !== null}>
            {pending === 'logoutAll' ? 'Signing out everywhere…' : 'Sign out of all devices'}
          </button>
        </div>
      </section>
    </main>
  );
}
