import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { SceneImage } from '../ui/SceneImage';

const HERO_SCENE_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/cb4afb8d-c058-4669-9f6a-76c35590cbec/46f60dd6-d88e-48b6-9f1e-52fc60b50338.jpg',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1800&h=1200&fit=crop&q=80',
];

const SLIDE_INTERVAL = 5000;

const backpackFeatures = [
  { title: '40L Storage Capacity', description: 'Spacious 40-litre storage for gym, sports and travel essentials.' },
  { title: 'Dedicated Shoe Compartment', description: 'Keeps footwear separate from your other belongings.' },
  { title: 'Multiple Storage Compartments', description: 'Keeps everyday essentials organised and accessible.' },
  { title: 'Comfortable Shoulder Straps', description: 'Padded straps designed for comfortable carrying.' },
  { title: 'Travel-Friendly Design', description: 'Practical for gym sessions, sports and short trips.' },
];

export function Hero() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback((index: number) => {
    setActiveSlide((index + 3) % 3);
  }, []);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActiveSlide(current => (current + 1) % 3);
    }, SLIDE_INTERVAL);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section
      className="kien-home-hero kien-hero-carousel relative isolate overflow-hidden bg-[#080808] text-white"
      aria-label="Featured KIEN collections"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="relative min-h-[500px] md:min-h-[540px]">
        {/* Slide 1: preserve the existing KIEN brand campaign. */}
        <div className={`kien-hero-slide absolute inset-0 transition-opacity duration-700 ${activeSlide === 0 ? 'is-active' : 'is-inactive'}`} aria-hidden={activeSlide !== 0}>
          <div className="absolute inset-y-0 right-0 w-full md:w-[72%]">
            <SceneImage sources={HERO_SCENE_SOURCES} alt="Athletes training in a gym" loading="eager" className="h-full w-full object-cover object-center" />
          </div>
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/10 md:via-black/70" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <div className="kien-container relative z-10 flex min-h-[500px] items-center py-16 md:min-h-[540px]">
            <div className="max-w-[620px]">
              <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#d8c49a]">KIEN Sports</p>
              <h1 className="max-w-[620px] font-display text-[clamp(3.5rem,7vw,6.7rem)] font-black uppercase leading-[.88] tracking-[-.045em] text-white">Built for<br />Performance.</h1>
              <p className="mt-6 max-w-md text-sm leading-relaxed text-white/75 md:text-base">High-performance gear for training, travel and everyday life.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/sport" tabIndex={activeSlide === 0 ? 0 : -1} className="kien-button-primary min-w-[174px] px-7 py-3.5 text-xs">Shop Sports <span className="ml-3">→</span></Link>
                <Link to="/lifestyle" tabIndex={activeSlide === 0 ? 0 : -1} className="kien-button-secondary min-w-[174px] px-7 py-3.5 text-xs">Shop Lifestyle <span className="ml-3">→</span></Link>
              </div>
              <div className="mt-12 flex flex-wrap gap-x-7 gap-y-2 text-[9px] font-semibold uppercase tracking-[.2em] text-white/65">
                <span>Purposeful Design</span><span>Everyday Utility</span><span>Made to Move</span>
              </div>
            </div>
          </div>
        </div>

        {/* Slide 2: Essential Sports Backpack campaign. Add the generated banner asset at this public path. */}
        <div className={`kien-hero-slide kien-backpack-hero absolute inset-0 transition-opacity duration-700 ${activeSlide === 1 ? 'is-active' : 'is-inactive'}`} aria-hidden={activeSlide !== 1}>
          <img src="/images/kien-essential-sports-backpack-hero.webp" alt="KIEN Essential Sports Backpack campaign with an athlete wearing the backpack" className="absolute bottom-0 right-0 h-full w-full object-contain object-right-bottom md:w-[62%]" loading="lazy" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/85 to-black/10" />
          <div className="kien-container relative z-10 flex min-h-[500px] items-center py-10 md:min-h-[540px]">
            <div className="max-w-[590px]">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#d8c49a]">KIEN / The Athlete Edit</p>
              <h2 className="max-w-[570px] font-display text-[clamp(2.4rem,5vw,4.5rem)] font-black uppercase leading-[.92] tracking-[-.035em] text-white">KIEN Essential<br />Sports Backpack</h2>
              <ul className="mt-6 grid max-w-[560px] grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
                {backpackFeatures.map((feature) => (
                  <li key={feature.title} className="border-l border-[#c6ae7a] pl-3">
                    <p className="text-xs font-bold text-white sm:text-sm">{feature.title}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-white/70 sm:text-xs">{feature.description}</p>
                  </li>
                ))}
              </ul>
              <Link to="/sport" tabIndex={activeSlide === 1 ? 0 : -1} className="kien-button-primary mt-7 inline-flex min-w-[174px] items-center justify-center px-7 py-3.5 text-xs">Shop Now <span className="ml-3">→</span></Link>
            </div>
          </div>
        </div>
      </div>

        {/* Slide 3: KIEN Athletic tracksuit campaign banner. */}
        <div className={`kien-hero-slide kien-tracksuit-hero absolute inset-0 transition-opacity duration-700 ${activeSlide === 2 ? 'is-active' : 'is-inactive'}`} aria-hidden={activeSlide !== 2}>
          <Link to="/sport" tabIndex={activeSlide === 2 ? 0 : -1} aria-label="Shop KIEN tracksuits" className="absolute inset-0 block">
            <img src="/images/kien-athletic-tracksuit-hero.jpg" alt="KIEN Athletic tracksuit campaign" className="h-full w-full object-cover object-center" loading="lazy" />
          </Link>
        </div>

      <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2 sm:bottom-7 sm:right-8">
        <span className="mr-2 text-[10px] font-semibold tracking-[.15em] text-white/75" aria-live="polite">0{activeSlide + 1} <span className="text-white/40">/ 03</span></span>
        <button type="button" onClick={() => goTo(activeSlide - 1)} className="kien-hero-control" aria-label="Previous banner"><ChevronLeft className="h-4 w-4" /></button>
        <button type="button" onClick={() => goTo(activeSlide + 1)} className="kien-hero-control" aria-label="Next banner"><ChevronRight className="h-4 w-4" /></button>
        <button type="button" onClick={() => setPaused(value => !value)} className="kien-hero-control ml-1" aria-label={paused ? 'Resume automatic banner rotation' : 'Pause automatic banner rotation'}>{paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}</button>
      </div>
      <div className="absolute bottom-0 left-0 right-0 z-20 flex gap-1 px-5 sm:px-8" aria-label="Choose banner">
        {[0, 1, 2].map(index => <button key={index} type="button" onClick={() => goTo(index)} aria-label={`Show banner ${index + 1}`} aria-current={activeSlide === index ? 'true' : undefined} className="h-1 flex-1 bg-white/25"><span className={`block h-full bg-[#c6ae7a] transition-all duration-300 ${activeSlide === index ? 'w-full' : 'w-0'}`} /></button>)}
      </div>
    </section>
  );
}
