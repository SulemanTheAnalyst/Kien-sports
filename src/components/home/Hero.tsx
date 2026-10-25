import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { SceneImage } from '../ui/SceneImage';
import { BenefitStrip } from './BenefitStrip';

/**
 * Full-width cinematic campaign hero.
 *
 * One coherent composition: a dark, blue-lit gym scene extends across the
 * entire hero with the athlete center-right and the KIEN-branded sports
 * backpack prominently on the right — no separate product card, no floating
 * image. The primary scene is the dedicated campaign asset created for this
 * design; if it cannot load, the existing in-repo athletic photography
 * backs it up, and if every source fails the graded dark background still
 * renders cleanly. Text sits on the left over a subtle dark gradient.
 */
const HERO_SCENE_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/cb4afb8d-c058-4669-9f6a-76c35590cbec/46f60dd6-d88e-48b6-9f1e-52fc60b50338.jpg',
  // Fallback: existing brand-approved athletic campaign image already used
  // across the site (hero poster, Sport page, mega menu).
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=2000&h=1200&fit=crop&q=80',
];

export function Hero() {
  const reduceMotion = useReducedMotion();

  const enter = (delay: number) =>
    reduceMotion
      ? {}
      : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay } };

  return (
    <section className="relative bg-kien-night overflow-hidden">
      {/* Campaign background - full width, one coherent scene. */}
      <div className="absolute inset-0" aria-hidden>
        <SceneImage
          sources={HERO_SCENE_SOURCES}
          alt=""
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-95"
        />
        {/* Subtle dark gradient behind the text for readability. */}
        <div className="absolute inset-0 bg-gradient-to-r from-kien-night via-kien-night/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-kien-night via-kien-night/10 to-kien-night/35" />
        {/* Electric-blue accent lighting. */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_40%,rgba(20,92,255,0.22),transparent_60%)]" />
      </div>

      {/* Headline block on the left. */}
      <div className="relative kien-container min-h-[calc(100svh-5rem)] lg:min-h-[86vh] flex flex-col justify-center pt-12 pb-32 lg:pb-36">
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

      {/* Four benefits along the bottom edge of the campaign. */}
      <div className="absolute inset-x-0 bottom-0">
        <BenefitStrip />
      </div>
    </section>
  );
}
