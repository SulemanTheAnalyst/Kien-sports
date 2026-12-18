import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { kienApi, ApiError } from '../services/api';
import { Button } from '../components/ui/Button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await kienApi.auth.forgotPassword(email.trim());
      // The API responds the same way whether or not the address has an
      // account, so we never reveal that here either.
      setSent(true);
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
            <h1 className="text-xl font-bold mb-1">Reset Your Password</h1>
            <p className="text-sm text-kien-grey mb-6">
              Enter the email address on your KIEN account and we'll send you a secure link to choose a new password.
            </p>

            {sent ? (
              <div className="space-y-6">
                <p className="text-sm text-kien-black bg-kien-stone px-4 py-3">
                  If an account exists for that email, a reset link is on its way. The link expires in 1 hour and can only be used once.
                </p>
                <Link to="/account" className="text-xs font-semibold text-kien-black underline">
                  Back to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                    required
                    maxLength={254}
                  />
                </div>
                {error && <p className="text-sm text-kien-black bg-kien-stone px-4 py-3">{error}</p>}
                <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                  {busy ? 'Please wait…' : 'Send Reset Link'}
                </Button>
                <p className="text-xs text-kien-grey">
                  <Link to="/account" className="font-semibold text-kien-black underline">Back to sign in</Link>
                </p>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </main>
  );
}
