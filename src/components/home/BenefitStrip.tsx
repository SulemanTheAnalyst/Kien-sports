import { Dumbbell, Layers, ShieldCheck, Sun } from 'lucide-react';

/**
 * Compact benefit strip rendered along the lower edge of the hero campaign
 * (not a separate page section). Labels are brand positioning statements
 * only - no unverified waterproofing, material-grade or lifetime-durability
 * claims. Wraps into two columns on mobile.
 */
const BENEFITS = [
  { icon: Dumbbell, label: 'For Training on the Go' },
  { icon: Layers, label: 'Functional Storage' },
  { icon: ShieldCheck, label: 'Built to Last' },
  { icon: Sun, label: 'Designed for Everyday' },
];

export function BenefitStrip() {
  return (
    <div
      className="border-t border-white/10 bg-kien-night/55 backdrop-blur-md kien-safe-bottom"
      aria-label="Product benefits"
    >
      <div className="kien-container py-4 lg:py-5">
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 lg:divide-x lg:divide-white/10">
          {BENEFITS.map((b, i) => (
            <li
              key={b.label}
              className={`flex items-center gap-3 ${i > 0 ? 'lg:pl-6' : ''}`}
            >
              <b.icon className="w-4 h-4 text-kien-royal flex-shrink-0" strokeWidth={1.75} aria-hidden />
              <span className="text-[10px] sm:text-[11px] lg:text-xs font-bold uppercase tracking-wider text-white/85">
                {b.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
