import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useSearchParams } from 'react-router-dom';
import { kienApi, ApiError } from '../services/api';
import { Button } from '../components/ui/Button';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('The passwords do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await kienApi.auth.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="kien-auth-page kien-section bg-white">
      <div className="kien-container max-w-md">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="border border-kien-light-grey p-8">
            <h1 className="text-xl font-bold mb-1">Choose a New Password</h1>
            <p className="text-sm text-kien-grey mb-6">
              Your reset link is single-use. After saving, sign in with your new password.
            </p>

            {!token ? (
              <div className="space-y-6">
                <p className="text-sm text-kien-black bg-kien-stone px-4 py-3">
                  This link is missing its reset token. Please request a new reset link.
                </p>
                <Link to="/account/forgot" className="text-xs font-semibold text-kien-black underline">
                  Request a new link
                </Link>
              </div>
            ) : done ? (
              <div className="space-y-6">
                <p className="text-sm text-kien-black bg-kien-stone px-4 py-3">
                  Your password has been updated. Sign in with your new password to continue.
                </p>
                <Link to="/account" className="text-xs font-semibold text-kien-black underline">
                  Go to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">New Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                    required
                    minLength={8}
                    maxLength={100}
                    autoComplete="new-password"
                  />
                  <p className="text-[10px] text-kien-grey mt-1">Minimum 8 characters.</p>
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Confirm Password</label>
                  <input
                    type="password"
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                    required
                    minLength={8}
                    maxLength={100}
                    autoComplete="new-password"
                  />
                </div>
                {error && <p className="text-sm text-kien-black bg-kien-stone px-4 py-3">{error}</p>}
                <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                  {busy ? 'Please wait…' : 'Save New Password'}
                </Button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </main>
  );
}
