import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../services/api';
import { errorMessage } from '../ui';

/**
 * Dedicated admin sign-in. Uses the existing backend authentication only
 * (POST /auth/login); no separate admin credential system exists or is
 * needed. The backend decides authorization via the user's ADMIN role.
 */
export function AdminLoginPage() {
  const { user, initializing, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [justSignedIn, setJustSignedIn] = useState(false);

  if (!initializing && user?.roles.includes('ADMIN')) {
    return <Navigate to="/studio" replace />;
  }

  // After a successful sign-in, route by role: admins continue to the panel;
  // a signed-in account without the ADMIN role gets a truthful message here
  // instead of being redirected to the generic 403 page. The backend still
  // re-verifies the ADMIN role on every admin API call.
  useEffect(() => {
    if (!justSignedIn || !user) return;
    setJustSignedIn(false);
    if (user.roles.includes('ADMIN')) {
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/studio') ? from : '/studio', { replace: true });
    } else {
      setError('Signed in as ' + user.email + ', but this account does not have administrator access.');
      void logout();
    }
  }, [justSignedIn, user, location.state, navigate, logout]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      setJustSignedIn(true);
      // Navigation / role messaging is handled by the effect below once the
      // AuthContext has applied the new session.
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setError('Invalid credentials, or this account does not have administrator access.');
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-950 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="text-3xl font-bold tracking-[0.3em] text-white">KIEN</div>
          <div className="mt-1 text-xs font-semibold uppercase tracking-[0.3em] text-neutral-500">
            Admin Panel
          </div>
        </div>
        <form onSubmit={onSubmit} className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 shadow-xl">
          <label className="block text-xs font-medium uppercase tracking-wider text-neutral-400">
            Email
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm text-white outline-none focus:border-neutral-500"
            />
          </label>
          <label className="mt-4 block text-xs font-medium uppercase tracking-wider text-neutral-400">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 w-full rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm text-white outline-none focus:border-neutral-500"
            />
          </label>
          {error && <p className="mt-4 rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-md bg-white py-2.5 text-sm font-semibold text-neutral-950 hover:bg-neutral-200 disabled:opacity-50"
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="mt-4 text-center text-xs text-neutral-500">
            Access is restricted to KIEN Sports administrators. Sessions expire automatically; sign out when finished.
          </p>
        </form>
      </div>
    </div>
  );
}
