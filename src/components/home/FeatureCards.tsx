import { Backpack, Layers, ShieldCheck, Zap } from 'lucide-react';
import type { Product } from '../../types';

const ICONS = [Backpack, Layers, ShieldCheck, Zap];

interface FeatureCardsProps {
  product?: Product | null;
}

/**
 * Four feature cards rendered strictly from the product's verified feature
 * records (title + description from the API). No invented specs.
 */
export function FeatureCards({ product }: FeatureCardsProps) {
  if (!product || product.features.length === 0) return null;

  const features = product.features.slice(0, 4);

  return (
    <section className="bg-kien-black py-14 lg:py-20">
      <div className="kien-container">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/40">
          Why {product.name}
        </p>
        <h2 className="mt-2 font-display text-2xl md:text-3xl font-bold uppercase tracking-tight text-white">
          Engineered Details
        </h2>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <div key={f.title} className="bg-kien-graphite border border-white/10 p-6">
                <Icon className="w-5 h-5 text-kien-royal" strokeWidth={1.5} aria-hidden />
                <h3 className="mt-4 text-sm font-bold uppercase tracking-wider text-white">{f.title}</h3>
                {f.description && (
                  <p className="mt-2 text-sm text-white/50 leading-relaxed">{f.description}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
