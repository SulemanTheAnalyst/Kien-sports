import { Link } from 'react-router-dom';
import { ShieldCheck, Banknote, RefreshCcw, Headphones } from 'lucide-react';

/**
 * Brand statement + trust indicators limited to what the business actually
 * supports today: secure gateways, Cash on Delivery (COD is a supported
 * payment method on the backend), the published return policy, and the
 * contact/support channel. No delivery-speed or free-shipping promises.
 */
const INDICATORS = [
  {
    icon: ShieldCheck,
    title: 'Secure Payments',
    copy: 'Card, UPI and net-banking through secure payment gateways.',
    to: '/faqs',
  },
  {
    icon: Banknote,
    title: 'Cash on Delivery',
    copy: 'COD available on eligible orders. Pay when it arrives.',
    to: '/faqs',
  },
  {
    icon: RefreshCcw,
    title: 'Returns & Refunds',
    copy: 'Returns accepted as per our published return policy.',
    to: '/returns',
  },
  {
    icon: Headphones,
    title: 'Customer Support',
    copy: 'Questions about an order? Our team is here to help.',
    to: '/contact',
  },
];

export function BrandTrust() {
  return (
    <section className="bg-kien-black py-16 lg:py-24 border-t border-white/10">
      <div className="kien-container text-center">
        <h2 className="font-display text-3xl md:text-5xl font-bold uppercase tracking-tight text-white leading-[0.95]">
          Built for <span className="text-kien-royal">Performance.</span>
          <br />
          Designed for Everyday.
        </h2>
        <p className="mt-5 text-sm md:text-base text-white/50 max-w-xl mx-auto leading-relaxed">
          Every KIEN product is purposeful. Every detail is intentional. Nothing exists without reason.
        </p>

        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto text-left">
          {INDICATORS.map(i => (
            <Link
              key={i.title}
              to={i.to}
              className="bg-kien-graphite border border-white/10 p-5 hover:border-kien-royal/60 transition-colors"
            >
              <i.icon className="w-5 h-5 text-kien-royal" strokeWidth={1.5} aria-hidden />
              <h3 className="mt-3 text-xs font-bold uppercase tracking-wider text-white">{i.title}</h3>
              <p className="mt-1.5 text-xs text-white/50 leading-relaxed">{i.copy}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
