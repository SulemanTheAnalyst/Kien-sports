import { useEffect, useState } from 'react';
import { Check, Copy, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { kienApi } from '../../services/api';
import type { PublicCoupon } from '../../types';

/**
 * Public offers section (dark storefront styling). Only ACTIVE, public,
 * currently-valid and non-exhausted coupons are ever returned by the
 * backend — this component trusts that filter and never receives
 * internal notes or private campaigns.
 */
export function PromoCoupons() {
  const [coupons, setCoupons] = useState<PublicCoupon[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    kienApi.coupons
      .list({ limit: 6 }, controller.signal)
      .then((r) => setCoupons(Array.isArray(r) ? r : []))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  if (coupons.length === 0) return null;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      // Clipboard unavailable (permissions/insecure context): the code is
      // still visible to read and the Apply field accepts manual entry.
    }
  };

  return (
    <section className="kien-container py-14 md:py-20">
      <div className="flex items-end justify-between mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/40 mb-2 flex items-center gap-2">
            <Tag className="h-3.5 w-3.5" /> Offers
          </p>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">SAVE MORE WITH KIEN</h2>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((c) => (
          <div key={c.code} className="border border-white/10 bg-kien-graphite p-6 flex flex-col">
            <p className="text-lg font-bold tracking-tight text-white">{c.promoHeadline ?? c.description}</p>
            <p className="mt-1 text-sm text-white/50 flex-1">
              {c.publicDescription ?? 'Save on eligible orders.'}
              {c.minimumOrderRupees ? ` Minimum order ₹${c.minimumOrderRupees.toLocaleString('en-IN')}.` : ''}
              {c.maximumDiscountRupees ? ` Up to ₹${c.maximumDiscountRupees.toLocaleString('en-IN')} off.` : ''}
              {c.expiresAt
                ? ` Valid till ${new Date(c.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}.`
                : ''}
              {(c.productIds ?? []).length > 0 ? ' Applies to selected products only.' : ''}
            </p>
            <div className="mt-4 flex items-center justify-between border border-dashed border-white/25 px-3 py-2">
              <span className="font-mono text-sm font-bold tracking-widest text-white">{c.code}</span>
              <button
                type="button"
                onClick={() => void copyCode(c.code)}
                className="flex items-center gap-1 text-xs font-medium underline hover:no-underline text-white/70"
                aria-label={`Copy coupon code ${c.code}`}
              >
                {copied === c.code ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
              </button>
            </div>
            <Link
              to="/sport"
              className="mt-4 text-center text-sm font-semibold bg-kien-royal text-white py-2.5 hover:bg-kien-royal-dark transition-colors"
            >
              Shop Now
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
