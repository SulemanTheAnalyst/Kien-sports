import { Link } from 'react-router-dom';
import { SceneImage } from '../ui/SceneImage';

const HERO_SCENE_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/cb4afb8d-c058-4669-9f6a-76c35590cbec/46f60dd6-d88e-48b6-9f1e-52fc60b50338.jpg',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1800&h=1200&fit=crop&q=80',
];

export function Hero() {
  return (
    <section className="kien-home-hero relative isolate min-h-[500px] overflow-hidden bg-[#080808] text-white md:min-h-[540px]">
      <div className="absolute inset-y-0 right-0 w-full md:w-[72%]">
        <SceneImage sources={HERO_SCENE_SOURCES} alt="KIEN athlete campaign" loading="eager" className="h-full w-full object-cover object-center" />
      </div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/10 md:via-black/70" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
      <div className="kien-container relative z-10 flex min-h-[500px] items-center py-16 md:min-h-[540px]">
        <div className="max-w-[620px]">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#d8c49a]">KIEN Sports</p>
          <h1 className="max-w-[620px] font-display text-[clamp(3.5rem,7vw,6.7rem)] font-black uppercase leading-[.88] tracking-[-.045em] text-white">
            Built for<br />Performance.
          </h1>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-white/75 md:text-base">
            High-performance gear for training, travel and everyday life.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/sport" className="kien-button-primary min-w-[174px] px-7 py-3.5 text-xs">Shop Sports <span className="ml-3">→</span></Link>
            <Link to="/lifestyle" className="kien-button-secondary min-w-[174px] px-7 py-3.5 text-xs">Shop Lifestyle <span className="ml-3">→</span></Link>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-7 gap-y-2 text-[9px] font-semibold uppercase tracking-[.2em] text-white/65">
            <span>Purposeful Design</span><span>Everyday Utility</span><span>Made to Move</span>
          </div>
        </div>
      </div>
      <div className="absolute bottom-6 right-8 hidden items-center gap-3 text-xs text-white/70 md:flex">
        <span className="text-[#d8c49a]">01</span><span>/</span><span>03</span>
        <span className="ml-3 h-px w-16 bg-white/40" />
      </div>
    </section>
  );
}
