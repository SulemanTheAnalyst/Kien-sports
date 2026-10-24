import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import type { Product } from '../../types';
import { ProductImage } from '../ui/ProductImage';
import { formatINR } from '../../utils/format';

interface HeroProps {
  /** Live featured (or first sport) product from the API. Never mock data. */
  product?: Product | null;
  loading?: boolean;
}

/**
 * Cinematic athlete + product hero (Option 3).
 *
 * The right side is a layered composition:
 *  1. an athlete training in a dark gym (the same brand-approved campaign
 *     image already used across the site - no new external dependencies),
 *  2. controlled blue ambient/rim lighting and depth vignettes,
 *  3. the actual KIEN Essential Sports Backpack (live API product image)
 *     layered prominently in front with a designed product plate, shadow
 *     and price chip.
 * The reference screenshot is design guidance only - this is built from
 * real components and real product data, with graceful fallbacks.
 */
const ATHLETE_SCENE_URL =
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&h=1500&fit=crop&q=80';

export function Hero({ product, loading }: HeroProps) {
  const reduceMotion = useReducedMotion();

  const enter = (delay: number) =>
    reduceMotion
      ? {}
      : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay } };

  return (
    <section className="relative bg-kien-night overflow-hidden">
      {/* Ambient blue lighting for the whole hero. Decorative only. */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_30%,rgba(20,92,255,0.18),transparent_55%)]" />

      <div className="relative kien-container grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-10 lg:gap-12 items-center py-12 md:py-16 lg:py-0 lg:min-h-[86vh]">
        {/* Brand messaging */}
        <motion.div {...enter(0.1)} className="max-w-xl">
          <p className="inline-flex items-center gap-2 px-3 py-1 border border-white/15 bg-white/5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
            <span className="w-1.5 h-1.5 bg-kien-royal" aria-hidden />
            Essential Collection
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
        </motion.div>

        {/* Athlete + product scene */}
        <motion.div {...enter(0.25)} className="relative">
          <div className="relative h-[420px] sm:h-[480px] lg:h-[min(78vh,720px)] overflow-hidden bg-kien-panel">
            {/* Layer 1: athlete in a dark gym (existing brand imagery). */}
            <ProductImage
              src={ATHLETE_SCENE_URL}
              alt="Athlete preparing for training"
              loading="eager"
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />

            {/* Layer 2: controlled blue rim lighting + depth. */}
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_30%,rgba(20,92,255,0.3),transparent_60%)]" />
            <div aria-hidden className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-kien-royal/25 to-transparent" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-kien-night via-transparent to-kien-night/40" />
            <div aria-hidden className="absolute inset-y-0 left-0 w-20 sm:w-24 bg-gradient-to-r from-kien-night to-transparent" />

            {/* Layer 3: the actual KIEN Essential Sports Backpack. */}
            {loading ? (
              <div aria-label="Loading product" className="absolute bottom-5 right-5 w-[62%] sm:w-[56%] aspect-square animate-pulse bg-kien-charcoal" />
            ) : product?.images[0] ? (
              <motion.div
                {...enter(0.45)}
                className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 w-[62%] sm:w-[58%] lg:w-[56%]"
              >
                <div className={`relative border border-white/10 bg-kien-panel/80 backdrop-blur-sm p-1.5 shadow-2xl shadow-black/60 ${reduceMotion ? '' : 'animate-float-slow'}`}>
                  <ProductImage
                    src={product.images[0]}
                    alt={product.name}
                    loading="eager"
                    className="w-full aspect-square object-cover"
                  />
                  <Link
                    to={`/products/${product.slug}`}
                    className="absolute inset-0"
                    aria-label={`View ${product.name}`}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 bg-kien-night/85 border border-white/10 px-3 py-2 backdrop-blur-sm">
                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-widest text-kien-mist">
                      {product.collection || (product.category === 'sport' ? 'KIEN Sport' : 'KIEN Lifestyle')}
                    </p>
                    <p className="text-xs font-semibold text-white truncate">{product.name}</p>
                  </div>
                  <span className="text-xs font-bold text-white flex-shrink-0">{formatINR(product.price)}</span>
                </div>
              </motion.div>
            ) : null}
          </div>
        </motion.div>
      </div>

      <div aria-hidden className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </section>
  );
}
