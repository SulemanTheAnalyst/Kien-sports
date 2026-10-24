import { Dumbbell, Layers, ShieldCheck, Sun } from 'lucide-react';

/**
 * Compact product-benefit strip directly under the hero. Labels are brand
 * positioning statements only - no unverified waterproofing, material-grade
 * or lifetime-durability claims. Wraps into two columns on mobile.
 */
const BENEFITS = [
  { icon: Dumbbell, label: 'For Training on the Go' },
  { icon: Layers, label: 'Functional Storage' },
  { icon: ShieldCheck, label: 'Built to Last' },
  { icon: Sun, label: 'Designed for Everyday' },
];

export function BenefitStrip() {
  return (
    <section className="bg-kien-night border-y border-white/10" aria-label="Product benefits">
      <div className="kien-container py-5 lg:py-6">
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          {BENEFITS.map(b => (
            <li key={b.label} className="flex items-center gap-3">
              <span className="flex items-center justify-center w-9 h-9 border border-white/15 text-kien-royal flex-shrink-0">
                <b.icon className="w-4 h-4" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="text-[11px] lg:text-xs font-bold uppercase tracking-wider text-white/85">
                {b.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
