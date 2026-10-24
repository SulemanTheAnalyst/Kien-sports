import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import type { Product } from '../../types';
import { ProductImage } from '../ui/ProductImage';
import { Logo } from '../ui/Logo';

interface HeroProps {
  /** Live featured (or first sport) product from the API. Never mock data. */
  product?: Product | null;
  loading?: boolean;
}

/**
 * Two-column hero: bold headline and CTAs on the left, a large studio-lit
 * product presentation on the right. Renders a clean text-only hero when
 * the catalog is unavailable - no fake imagery.
 */
export function Hero({ product, loading }: HeroProps) {
  const reduceMotion = useReducedMotion();

  const benefits: { value: string; label: string }[] = [];
  if (product) {
    if (product.capacity) benefits.push({ value: product.capacity, label: 'Capacity' });
    if (product.weight) benefits.push({ value: product.weight, label: 'Weight' });
    if (product.features.length > 0)
      benefits.push({ value: String(product.features.length), label: 'Key Features' });
  }

  const enter = (delay: number) =>
    reduceMotion
      ? {}
      : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay } };

  return (
    <section className="relative bg-kien-black overflow-hidden">
      {/* Studio backdrop: subtle royal rim light + top light. Decorative only. */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,rgba(32,66,255,0.16),transparent_60%)]" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_90%,rgba(255,255,255,0.05),transparent_55%)]" />

      <div className="relative kien-container grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-8 items-center py-14 md:py-16 lg:py-0 lg:min-h-[calc(100svh-4.5rem)] min-h-[calc(100svh-4rem)]">
        <motion.div {...enter(0.1)} className="max-w-xl">
          <p className="inline-flex items-center gap-2 px-3 py-1 border border-white/15 bg-white/5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
            <span className="w-1.5 h-1.5 bg-kien-royal" aria-hidden />
            {product?.isNewArrival ? 'New Arrival' : 'Essential Collection'}
          </p>

          <h1 className="mt-6 font-display text-display font-bold uppercase text-white tracking-tight leading-[0.9]">
            Built for
            <br />
            <span className="text-kien-royal">Performance.</span>
          </h1>

          <p className="mt-5 text-base md:text-lg text-white/60 max-w-md leading-relaxed">
            Engineered for your training. Designed for your everyday.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/sport" className="kien-btn-royal">Shop Sport</Link>
            <Link to="/about" className="kien-btn-outline-light">Explore Kien</Link>
          </div>

          {benefits.length > 0 && (
            <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
              {benefits.map(b => (
                <div key={b.label}>
                  <dt className="text-[10px] uppercase tracking-widest text-white/40">{b.label}</dt>
                  <dd className="text-sm font-semibold text-white/90">{b.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </motion.div>

        <motion.div {...enter(0.25)} className="relative">
          <div className="relative aspect-square max-h-[68vh] w-full mx-auto lg:max-h-none lg:h-[min(74vh,720px)]">
            {/* Royal rim glow behind the product. */}
            <div aria-hidden className="absolute -inset-6 rounded-full bg-kien-royal/20 blur-3xl" />

            {loading ? (
              <div className="absolute inset-0 animate-pulse bg-kien-graphite" aria-label="Loading product" />
            ) : product?.images[0] ? (
              <ProductImage
                src={product.images[0]}
                alt={product.name}
                loading="eager"
                className="relative w-full h-full object-cover animate-float-slow"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-kien-graphite">
                <Logo variant="light" size="xl" />
              </div>
            )}

            {product && (
              <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto flex items-center justify-between sm:block bg-kien-black/70 backdrop-blur-sm border border-white/10 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-widest text-white/50">
                    {product.category === 'sport' ? 'KIEN Sport' : 'KIEN Lifestyle'}
                  </p>
                  <p className="text-sm font-semibold text-white truncate">{product.name}</p>
                </div>
                <Link
                  to={`/products/${product.slug}`}
                  className="ml-4 flex-shrink-0 text-xs font-bold uppercase tracking-wider text-kien-royal hover:text-white transition-colors"
                >
                  View
                </Link>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <div aria-hidden className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </section>
  );
}
