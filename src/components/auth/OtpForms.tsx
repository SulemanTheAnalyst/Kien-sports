import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { kienApi, type OtpChallenge, type AuthSession } from '../../services/api';
import { Button } from '../ui/Button';

export const otpFieldClass = 'kien-otp-input w-full px-4 py-3 border border-kien-light-grey text-sm';
const field = otpFieldClass;
const label = 'text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2';
export const errorText = (err: unknown) => err instanceof Error ? err.message : 'Something went wrong. Please try again.';

export function useResendCountdown() {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return { seconds: Math.max(0, Math.ceil((until - now) / 1000)), reset: (seconds: number) => { setNow(Date.now()); setUntil(Date.now() + seconds * 1000); } };
}

export function OtpCode({ code, setCode }: { code: string; setCode: (value: string) => void }) {
  return <label className={label}>Verification code
    <input className={field + ' mt-2 kien-otp-code'} type="text" inputMode="numeric" autoComplete="one-time-code"
      pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
  </label>;
}

type Mode = 'mobile' | 'emailLogin' | 'emailRegister';

export function OtpAuthForms() {
  const { acceptSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('mobile');
  const [form, setForm] = useState({ phone: '', email: '', password: '', firstName: '', lastName: '', name: '' });
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [signupToken, setSignupToken] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const countdown = useResendCountdown();

  const reset = (next: Mode = mode) => {
    setMode(next); setError(''); setChallenge(null); setSignupToken(''); setCode('');
    setForm(prev => ({ ...prev, password: '' }));
  };
  const complete = (session: AuthSession) => {
    acceptSession(session);
    const from = (location.state as { from?: string } | null)?.from;
    if (from && from.startsWith('/') && !from.startsWith('//')) navigate(from, { replace: true });
  };
  const send = async () => {
    setBusy(true); setError('');
    try {
      const result = mode === 'mobile' ? await kienApi.auth.mobileStart(form.phone)
        : mode === 'emailLogin' ? await kienApi.auth.emailLoginStart(form.email.trim(), form.password)
        : await kienApi.auth.emailRegisterStart(form.email.trim());
      setChallenge(result); setCode(''); countdown.reset(result.resendAfter);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!challenge && !signupToken) { await send(); return; }
    setBusy(true); setError('');
    try {
      if (signupToken) { complete(await kienApi.auth.mobileRegister(signupToken, form.name.trim())); return; }
      if (!challenge) return;
      const proof = { challengeId: challenge.challengeId, code };
      if (mode === 'mobile') {
        const result = await kienApi.auth.mobileVerify(proof);
        if ('registrationRequired' in result) { setSignupToken(result.signupToken); setChallenge(null); setCode(''); }
        else complete(result);
      } else if (mode === 'emailLogin') complete(await kienApi.auth.emailLoginVerify(proof));
      else complete(await kienApi.auth.emailRegisterVerify({ ...proof, firstName: form.firstName.trim(), lastName: form.lastName.trim(), password: form.password }));
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const title = signupToken ? 'Welcome to KIEN' : challenge ? 'Enter verification code' : mode === 'emailRegister' ? 'Create an account' : 'Sign in to KIEN';
  return <main className="kien-account-page kien-section bg-white">
    <div className="kien-container max-w-md"><div className="border border-kien-light-grey p-6 sm:p-8">
      <h1 className="text-xl font-bold mb-2">{title}</h1>
      <p className="text-sm text-kien-grey mb-6">{signupToken ? 'Your mobile number is verified. Tell us your name to get started.' : challenge ? 'Enter the 6-digit code sent to your ' + (mode === 'mobile' ? 'mobile number.' : 'email address.') : 'Access your orders, addresses and wishlist.'}</p>
      {!challenge && !signupToken && <div className="kien-otp-methods grid grid-cols-2 mb-5 border border-kien-light-grey" role="group" aria-label="Sign-in method">
        <button type="button" disabled={busy} aria-pressed={mode === 'mobile'} onClick={() => reset('mobile')} className={'kien-account-tab py-3 px-2 text-sm font-semibold ' + (mode === 'mobile' ? 'is-active' : 'is-inactive')}>Mobile OTP</button>
        <button type="button" disabled={busy} aria-pressed={mode !== 'mobile'} onClick={() => reset('emailLogin')} className={'kien-account-tab py-3 px-2 text-sm font-semibold ' + (mode !== 'mobile' ? 'is-active' : 'is-inactive')}>Email</button>
      </div>}
      <form onSubmit={submit} className="space-y-4">
        {signupToken ? <label className={label}>Your name<input autoComplete="name" className={field + ' mt-2'} required maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
        : challenge ? <OtpCode code={code} setCode={setCode} />
        : mode === 'mobile' ? <label className={label}>Mobile number<div className="kien-otp-phone flex items-stretch mt-2"><span className="kien-otp-prefix flex items-center px-3 normal-case tracking-normal text-sm">+91</span><input className={field + ' min-w-0 flex-1'} type="tel" inputMode="numeric" autoComplete="tel-national" required pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit number" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} /></div></label>
        : <>
          {mode === 'emailRegister' && <div className="grid grid-cols-2 gap-3">
            <label className={label}>First name<input className={field + ' mt-2'} autoComplete="given-name" value={form.firstName} required maxLength={80} onChange={e => setForm({ ...form, firstName: e.target.value })} /></label>
            <label className={label}>Last name<input className={field + ' mt-2'} autoComplete="family-name" value={form.lastName} required maxLength={80} onChange={e => setForm({ ...form, lastName: e.target.value })} /></label>
          </div>}
          <label className={label}>Email<input className={field + ' mt-2'} type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
          <label className={label}>Password<input className={field + ' mt-2'} type="password" autoComplete={mode === 'emailRegister' ? 'new-password' : 'current-password'} required minLength={8} maxLength={128} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
          {mode === 'emailLogin' && <div className="text-right"><Link className="text-xs underline" to="/account/forgot">Forgot password?</Link></div>}
        </>}
        {error && <p role="alert" className="text-sm bg-kien-stone px-4 py-3">{error}</p>}
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? 'Please wait…' : signupToken ? 'Create account' : challenge ? 'Verify code' : 'Send verification code'}</Button>
        {challenge && <button type="button" className="text-sm font-medium underline disabled:no-underline disabled:opacity-50" disabled={busy || countdown.seconds > 0} onClick={() => void send()}>{countdown.seconds > 0 ? 'Resend in ' + countdown.seconds + 's' : 'Resend code'}</button>}
      </form>
      {(challenge || signupToken) ? <button type="button" disabled={busy} onClick={() => reset()} className="mt-5 text-xs underline">Start again</button>
        : mode === 'mobile' ? <p className="text-xs text-kien-grey mt-5">Already registered by email? Sign in with email first and link your mobile number in Account Settings.</p>
        : <button type="button" disabled={busy} onClick={() => reset(mode === 'emailLogin' ? 'emailRegister' : 'emailLogin')} className="mt-5 text-xs font-semibold underline">{mode === 'emailLogin' ? 'Create an account with email' : 'Already registered? Sign in'}</button>}
    </div></div>
  </main>;
}

export function LinkMobileForm() {
  const { user, refreshUser } = useAuth();
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const countdown = useResendCountdown();
  const send = async () => {
    setBusy(true); setMessage('');
    try { const result = await kienApi.auth.linkMobileStart(phone); setChallenge(result); setCode(''); countdown.reset(result.resendAfter); }
    catch (err) { setMessage(errorText(err)); } finally { setBusy(false); }
  };
  if (user?.verifiedPhone) return <section className="border border-kien-light-grey p-6"><h3 className="text-sm font-bold mb-2">Mobile sign-in</h3><p className="text-sm">Verified: {user.verifiedPhone}</p></section>;
  return <section className="border border-kien-light-grey p-6">
    <h3 className="text-sm font-bold mb-2">Link mobile sign-in</h3><p className="text-xs text-kien-grey mb-4">Verify a mobile number to sign in without a password next time.</p>
    <form className="space-y-3" onSubmit={async e => { e.preventDefault(); if (!challenge) { await send(); return; } setBusy(true); setMessage(''); try { await kienApi.auth.linkMobileVerify({ challengeId: challenge.challengeId, code }); await refreshUser(); } catch (err) { setMessage(errorText(err)); } finally { setBusy(false); } }}>
      {challenge ? <OtpCode code={code} setCode={setCode} /> : <label className={label}>Mobile number<input className={field + ' mt-2'} type="tel" autoComplete="tel" required value={phone} onChange={e => setPhone(e.target.value)} placeholder="+919876543210" /></label>}
      {message && <p role="alert" className="text-sm">{message}</p>}
      <Button type="submit" variant="primary" size="sm" disabled={busy}>{busy ? 'Please wait…' : challenge ? 'Verify mobile' : 'Send code'}</Button>
      {challenge && <div className="flex gap-4 text-xs"><button type="button" disabled={busy || countdown.seconds > 0} onClick={() => void send()} className="underline disabled:opacity-50">{countdown.seconds ? 'Resend in ' + countdown.seconds + 's' : 'Resend code'}</button><button type="button" disabled={busy} onClick={() => { setChallenge(null); setCode(''); }} className="underline">Change number</button></div>}
    </form>
  </section>;
}
