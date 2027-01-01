import { useState, type FormEvent } from 'react';
import { CheckCircle, Star } from 'lucide-react';
import { kienApi, type ConnectProduct, type OtpChallenge } from '../services/api';
import { Button } from '../components/ui/Button';
import { OtpCode, errorText, useResendCountdown } from '../components/auth/OtpForms';

const inputClass = 'w-full border border-kien-light-grey px-4 py-3 text-sm focus:border-kien-black focus:outline-none';
const labelClass = 'block text-xs font-semibold uppercase tracking-wider text-kien-grey mb-2';

function ReviewCard({ product, reviewToken }: { product: ConnectProduct; reviewToken: string }) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [done, setDone] = useState(product.reviewed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!rating) { setError('Choose a star rating.'); return; }
    setBusy(true); setError('');
    try {
      await kienApi.connect.review({ reviewToken, productId: product.id, rating, title: title.trim() || undefined, body: body.trim() });
      setDone(true);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  return <article className="border border-kien-light-grey p-5 sm:p-6">
    <h2 className="font-semibold text-base mb-4">{product.name}</h2>
    {done ? <p className="flex items-center gap-2 text-sm text-kien-grey"><CheckCircle size={18} /> {product.reviewed ? 'You have already reviewed this product.' : 'Thank you! Your review was submitted for moderation.'}</p>
      : <form className="space-y-4" onSubmit={submit}>
        <fieldset><legend className={labelClass}>Your rating</legend><div className="flex gap-2">
          {[1, 2, 3, 4, 5].map(value => <button type="button" key={value} onClick={() => setRating(value)} aria-label={value + ' stars'} aria-pressed={rating === value} disabled={busy} className="p-1"><Star size={28} className={value <= rating ? 'fill-kien-black text-kien-black' : 'text-kien-grey'} /></button>)}
        </div></fieldset>
        <label className={labelClass}>Title (optional)<input value={title} maxLength={120} onChange={e => setTitle(e.target.value)} className={inputClass + ' mt-2'} /></label>
        <label className={labelClass}>Your feedback<textarea value={body} onChange={e => setBody(e.target.value)} minLength={10} maxLength={2000} required rows={4} className={inputClass + ' mt-2 normal-case tracking-normal'} placeholder="Tell us about your experience with this product." /></label>
        {error && <p role="alert" className="text-sm bg-kien-stone px-3 py-2">{error}</p>}
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</Button>
      </form>}
  </article>;
}

export function ConnectPage() {
  const [phone, setPhone] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState<{ reviewToken: string; orderNumber: string; products: ConnectProduct[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const countdown = useResendCountdown();

  const send = async () => {
    setBusy(true); setError('');
    try {
      const result = await kienApi.connect.start(phone, orderNumber.trim());
      setChallenge(result); setCode(''); countdown.reset(result.resendAfter);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!challenge) { await send(); return; }
    setBusy(true); setError('');
    try {
      setVerified(await kienApi.connect.verify({ challengeId: challenge.challengeId, code }));
      setChallenge(null); setCode('');
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const restart = () => { setVerified(null); setChallenge(null); setCode(''); setError(''); };
  return <main className="kien-section bg-white">
    <div className={'kien-container ' + (verified ? 'max-w-2xl' : 'max-w-md')}>
      <div className="mb-6 text-center"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-kien-grey mb-2">KIEN Connect</p><h1 className="text-2xl sm:text-3xl font-bold mb-3">{verified ? 'Tell us what you think' : 'Thank you for choosing KIEN'}</h1><p className="text-sm text-kien-grey">{verified ? 'Verified purchase · Order ' + verified.orderNumber : 'Verify your purchase to share feedback about your products.'}</p></div>
      {verified ? <div className="space-y-4">
        {verified.products.length ? verified.products.map(product => <ReviewCard key={product.id} product={product} reviewToken={verified.reviewToken} />) : <p className="text-sm text-center text-kien-grey">No products are currently available to review from this order.</p>}
        <button type="button" className="text-xs underline block mx-auto" onClick={restart}>Verify another order</button>
      </div> : <div className="border border-kien-light-grey p-6 sm:p-8">
        <form className="space-y-4" onSubmit={submit}>
          {challenge ? <><p className="text-sm text-kien-grey">Enter the 6-digit verification code sent to your order's mobile number.</p><OtpCode code={code} setCode={setCode} /></>
            : <><label className={labelClass}>Order number<input className={inputClass + ' mt-2'} autoComplete="off" maxLength={40} minLength={6} required value={orderNumber} onChange={e => setOrderNumber(e.target.value)} placeholder="As shown on your order" /></label>
              <label className={labelClass}>Mobile number<div className="flex border border-kien-light-grey items-center mt-2"><span className="px-3 text-sm normal-case">+91</span><input className={inputClass + ' border-0'} type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength={10} required value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit mobile number" /></div></label></>}
          {error && <p role="alert" className="text-sm bg-kien-stone px-4 py-3">{error}</p>}
          <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? 'Please wait…' : challenge ? 'Verify and continue' : 'Send verification code'}</Button>
          {challenge && <div className="flex justify-between text-xs"><button type="button" className="underline disabled:opacity-50" disabled={busy || countdown.seconds > 0} onClick={() => void send()}>{countdown.seconds ? 'Resend in ' + countdown.seconds + 's' : 'Resend code'}</button><button type="button" className="underline" disabled={busy} onClick={restart}>Change details</button></div>}
        </form>
        <p className="mt-5 text-xs text-kien-grey">Use the mobile number from your delivery address. Only delivered, eligible purchases can be reviewed.</p>
      </div>}
    </div>
  </main>;
}
