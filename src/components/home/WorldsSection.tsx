import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { ProductImage } from '../ui/ProductImage';

interface WorldsSectionProps {
  sportProduct?: Product | null;
  lifestyleProduct?: Product | null;
}

interface WorldPanelProps {
  to: string;
  title: string;
  tagline: string;
  cta: string;
  product?: Product | null;
}

function WorldPanel({ to, title, tagline, cta, product }: WorldPanelProps) {
  return (
    <Link
      to={to}
      className="group relative block aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[440px] overflow-hidden bg-kien-graphite border border-white/10"
    >
      {product?.images[0] ? (
        <ProductImage
          src={product.images[0]}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-600 group-hover:scale-105"
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(32,66,255,0.15),transparent_65%)]" />
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-kien-black via-kien-black/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 lg:p-8">
        <h2 className="font-display text-3xl lg:text-4xl font-bold uppercase text-white tracking-tight">
          {title}
        </h2>
        <p className="mt-2 text-sm text-white/60">{tagline}</p>
        <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-kien-royal group-hover:text-white transition-colors">
          {cta}
          <span aria-hidden>→</span>
        </span>
      </div>
    </Link>
  );
}

/** Side-by-side KIEN SPORT / KIEN LIFESTYLE panels (stacked on mobile). */
export function WorldsSection({ sportProduct, lifestyleProduct }: WorldsSectionProps) {
  return (
    <section className="bg-kien-black py-10 lg:py-14">
      <div className="kien-container grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
        <WorldPanel
          to="/sport"
          title="KIEN Sport"
          tagline="Built to move. Ready to perform."
          cta="Explore Sport"
          product={sportProduct}
        />
        <WorldPanel
          to="/lifestyle"
          title="KIEN Lifestyle"
          tagline="Designed for your everyday."
          cta="Explore Lifestyle"
          product={lifestyleProduct}
        />
      </div>
    </section>
  );
}
