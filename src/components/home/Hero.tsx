import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import type { Product } from '../../types';
import { ProductImage } from '../ui/ProductImage';
import { formatINR } from '../../utils/format';
import { BenefitStrip } from './BenefitStrip';

interface HeroProps {
  /** Live featured (or first sport) product from the API. Never mock data. */
  product?: Product | null;
  loading?: boolean;
}

/**
 * Full-width cinematic campaign hero.
 *
 * The athletic campaign image spans the entire hero - there is no separate
 * image card or right-hand rectangle. The athlete scene is graded with dark
 * gradients (left-to-right and bottom-up) for text readability, with
 * controlled royal-blue ambient light. The actual KIEN Essential Sports
 * Backpack (live API image) sits large on the right, blended into the
 * scene with a soft radial mask, deep shadow and a gentle float - no white
 * product card. The benefits strip runs along the lower edge of the same
 * scene. Everything degrades gracefully if the API or an image fails.
 */
const ATHLETE_SCENE_URL =
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=2000&h=1200&fit=crop&q=80';

export function Hero({ product, loading }: HeroProps) {
  const reduceMotion = useReducedMotion();

  const enter = (delay: number) =>
    reduceMotion
      ? {}
      : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay } };

  return (
    <section className="relative bg-kien-night overflow-hidden">
      {/* Campaign background - full width, no card. */}
      <div className="absolute inset-0" aria-hidden>
        <ProductImage
          src={ATHLETE_SCENE_URL}
          alt=""
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-[68%_center] sm:object-center opacity-90"
        />
        {/* Cinematic grading: readability without hiding the athlete. */}
        <div className="absolute inset-0 bg-gradient-to-r from-kien-night via-kien-night/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-kien-night via-kien-night/15 to-kien-night/40" />
        {/* Controlled royal-blue ambient light. */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_38%,rgba(20,92,255,0.28),transparent_58%)]" />
        <div className="absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-kien-royal/15 to-transparent" />
      </div>

      {/* Foreground content. */}
      <div className="relative kien-container min-h-[calc(100svh-5rem)] lg:min-h-[86vh] flex flex-col justify-center pt-12 pb-36 lg:pb-40">
        <motion.div {...enter(0.1)} className="max-w-xl">
          <p className="inline-flex items-center gap-2 px-3 py-1 border border-white/15 bg-white/5 backdrop-blur-sm text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
            <span className="w-1.5 h-1.5 bg-kien-royal" aria-hidden />
            Essential Collection
          </p>

          <h1 className="mt-6 font-display text-display font-bold uppercase text-white tracking-tight leading-[0.9] drop-shadow-lg">
            Built for
            <br />
            <span className="text-kien-royal">Performance.</span>
          </h1>

          <p className="mt-5 text-base md:text-lg text-white/70 max-w-md leading-relaxed drop-shadow">
            Engineered for your training. Designed for your everyday.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/sport" className="kien-btn-royal">Shop Sport</Link>
            <Link to="/about" className="kien-btn-outline-light backdrop-blur-sm">Explore Kien</Link>
          </div>
        </motion.div>
      </div>

      {/* The actual KIEN Essential Sports Backpack, integrated into the scene. */}
      {loading ? (
        <div
          aria-label="Loading product"
          className="absolute bottom-36 lg:bottom-40 right-4 sm:right-10 lg:right-16 w-[56%] sm:w-[44%] lg:w-[36%] aspect-square animate-pulse bg-white/5"
        />
      ) : product?.images[0] ? (
        <motion.div
          {...enter(0.4)}
          className="absolute bottom-36 sm:bottom-40 lg:bottom-44 right-4 sm:right-10 lg:right-16 w-[58%] sm:w-[46%] lg:w-[38%]"
        >
          <Link
            to={`/products/${product.slug}`}
            className={`block drop-shadow-[0_35px_45px_rgba(0,0,0,0.7)] ${reduceMotion ? '' : 'animate-float-slow'}`}
            aria-label={`View ${product.name}`}
          >
            <ProductImage
              src={product.images[0]}
              alt={product.name}
              loading="eager"
              className="w-full h-auto [mask-image:radial-gradient(ellipse_at_center,black_58%,transparent_98%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,black_58%,transparent_98%)]"
            />
          </Link>
          <div className="mt-1 flex items-center justify-end gap-2">
            <span className="bg-kien-night/70 backdrop-blur-sm border border-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/85">
              {product.name}
            </span>
            <span className="bg-kien-night/70 backdrop-blur-sm border border-kien-royal/40 px-2.5 py-1 text-[10px] font-bold text-white">
              {formatINR(product.price)}
            </span>
          </div>
        </motion.div>
      ) : null}

      {/* Benefits along the lower edge of the campaign. */}
      <div className="absolute inset-x-0 bottom-0">
        <BenefitStrip />
      </div>
    </section>
  );
}
