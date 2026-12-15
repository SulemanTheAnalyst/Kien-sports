import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { SceneImage } from '../ui/SceneImage';

const HERO_SCENE_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/cb4afb8d-c058-4669-9f6a-76c35590cbec/46f60dd6-d88e-48b6-9f1e-52fc60b50338.jpg',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1800&h=1200&fit=crop&q=80',
];

export function Hero() {
  const reduceMotion = useReducedMotion();
  const reveal = (delay: number) => reduceMotion ? {} : {
    initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay },
  };

  return (
    <section className="relative overflow-hidden bg-kien-light-grey-soft">
      <div className="kien-container grid min-h-[600px] grid-cols-1 items-center gap-8 py-12 md:min-h-[620px] md:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:py-16">
        <motion.div {...reveal(0.05)} className="relative z-10 max-w-xl py-5">
          <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-kien-black">
            <span className="h-[2px] w-7 bg-kien-black" /> KIEN Sports
          </p>
          <h1 className="mt-6 font-display text-[clamp(3.6rem,7vw,6.8rem)] font-black uppercase leading-[0.86] tracking-[-0.045em] text-kien-black">
            Built for<br /><span className="text-kien-black">Performance.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-kien-dark md:text-lg">
            Functional, durable and versatile gear for training, travel and everyday life.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/sport" className="kien-button-primary px-7 py-3.5 text-sm">Shop Sports <span className="ml-2">→</span></Link>
            <Link to="/lifestyle" className="kien-button-secondary px-7 py-3.5 text-sm">Shop Lifestyle <span className="ml-2">→</span></Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-[10px] font-bold uppercase tracking-[0.14em] text-kien-dark">
            <span>Purposeful Design</span><span>Everyday Utility</span><span>Made to Move</span>
          </div>
        </motion.div>
        <motion.div {...reveal(0.18)} className="relative mx-auto w-full max-w-[680px]">
          <div className="absolute -inset-5 rounded-[2rem] bg-kien-light-grey/70 blur-2xl" aria-hidden />
          <div className="relative aspect-[5/4] overflow-hidden rounded-[1.4rem] bg-kien-light-grey">
            <SceneImage sources={HERO_SCENE_SOURCES} alt="KIEN sports campaign featuring performance gear" loading="eager" className="h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-t from-kien-black/25 via-transparent to-transparent" />
            <span className="absolute bottom-5 left-5 rounded-full border border-white/50 bg-white/85 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-kien-black">Built for Performance</span>
          </div>
          <div className="absolute -bottom-5 -left-5 hidden rounded-xl bg-white px-5 py-4 shadow-lg sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-kien-black">KIEN / 01</p>
            <p className="mt-1 text-sm font-semibold text-kien-black">Train. Travel. Repeat.</p>
          </div>
        </motion.div>
      </div>
      <div className="h-2 bg-gradient-to-r from-kien-aqua via-kien-black to-kien-aqua" />
    </section>
  );
}
