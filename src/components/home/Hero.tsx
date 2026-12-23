import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import backpackHero from '../../assets/kien-essential-sports-backpack-hero.png';
import tracksuitHero from '../../assets/kien-athletic-tracksuit-hero.png';
import { SceneImage } from '../ui/SceneImage';

const HERO_SCENE_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/cb4afb8d-c058-4669-9f6a-76c35590cbec/46f60dd6-d88e-48b6-9f1e-52fc60b50338.jpg',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1800&h=1200&fit=crop&q=80',
];

const SLIDE_INTERVAL = 5000;

const backpackFeatures = [
  { title: '40L Storage Capacity', description: 'Spacious 40-litre storage to carry your gym, sports and travel essentials.' },
  { title: 'Dedicated Shoe Compartment', description: 'Separate compartment to keep footwear apart from your other belongings.' },
  { title: 'Multiple Storage Compartments', description: 'Organised compartments to keep your everyday essentials accessible.' },
  { title: 'Comfortable Shoulder Straps', description: 'Padded shoulder straps designed for comfortable carrying.' },
  { title: 'Travel-Friendly Design', description: 'Practical backpack design for gym sessions, sports and short trips.' },
];

const tracksuitFeatures = [
  { title: 'Breathable Fabric', description: 'Keeps you comfortable during training and everyday wear.' },
  { title: '4-Way Stretch', description: 'Moves with you for unrestricted performance.' },
  { title: 'Shape Retention', description: 'Designed to maintain its fit and structure.' },
  { title: 'Lightweight & Comfortable', description: 'Comfortable for training, travel and everyday use.' },
];

export function Hero() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback((index: number) => {
    setActiveSlide(((index % 3) + 3) % 3);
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
      className="kien-home-hero kien-hero-carousel relative isolate bg-[#080808] text-white"
      aria-label="Featured KIEN collections"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="kien-hero-stage relative isolate">
        {/* Slide 1: original brand campaign */}
        <article className={`kien-hero-slide kien-hero-slide--brand ${activeSlide === 0 ? 'is-active' : 'is-inactive'}`} aria-hidden={activeSlide !== 0}>
          <div className="kien-hero-media">
            <SceneImage sources={HERO_SCENE_SOURCES} alt="Athletes training in a gym" loading="eager" className="h-full w-full object-cover object-center" />
          </div>
          <div className="kien-hero-shade kien-hero-shade--brand" aria-hidden="true" />
          <div className="kien-hero-copy kien-container">
            <div className="kien-hero-copy-inner">
              <p className="kien-hero-eyebrow">KIEN Sports</p>
              <h1 className="kien-hero-title">Built for<br />Performance.</h1>
              <p className="kien-hero-description">High-performance gear for training, travel and everyday life.</p>
              <div className="kien-hero-actions">
                <Link to="/sport" tabIndex={activeSlide === 0 ? 0 : -1} className="kien-button-primary">Shop Sports <span aria-hidden="true">→</span></Link>
                <Link to="/lifestyle" tabIndex={activeSlide === 0 ? 0 : -1} className="kien-button-secondary">Shop Lifestyle <span aria-hidden="true">→</span></Link>
              </div>
              <div className="kien-hero-values"><span>Purposeful Design</span><span>Everyday Utility</span><span>Made to Move</span></div>
            </div>
          </div>
        </article>

        {/* Slide 2: Essential Sports Backpack */}
        <article className={`kien-hero-slide kien-hero-slide--product kien-hero-slide--backpack ${activeSlide === 1 ? 'is-active' : 'is-inactive'}`} aria-hidden={activeSlide !== 1}>
          <div className="kien-hero-media">
            <img src={backpackHero} alt="Athlete carrying the KIEN Essential Sports Backpack" loading="lazy" decoding="async" />
          </div>
          <div className="kien-hero-shade kien-hero-shade--product" aria-hidden="true" />
          <div className="kien-hero-copy kien-container">
            <div className="kien-hero-copy-inner">
              <p className="kien-hero-eyebrow">KIEN / The Athlete Edit</p>
              <h2 className="kien-hero-title">KIEN Essential<br />Sports Backpack</h2>
              <ul className="kien-hero-features">
                {backpackFeatures.map(feature => (
                  <li key={feature.title}>
                    <p className="kien-hero-feature-title">{feature.title}</p>
                    <p className="kien-hero-feature-description">{feature.description}</p>
                  </li>
                ))}
              </ul>
              <Link to="/sport" tabIndex={activeSlide === 1 ? 0 : -1} className="kien-button-primary kien-hero-cta">Shop Backpack <span aria-hidden="true">→</span></Link>
            </div>
          </div>
        </article>

        {/* Slide 3: KIEN Athletic Tracksuit */}
        <article className={`kien-hero-slide kien-hero-slide--product kien-hero-slide--tracksuit ${activeSlide === 2 ? 'is-active' : 'is-inactive'}`} aria-hidden={activeSlide !== 2}>
          <div className="kien-hero-media">
            <img src={tracksuitHero} alt="Athlete wearing the KIEN Athletic tracksuit" loading="lazy" decoding="async" />
          </div>
          <div className="kien-hero-shade kien-hero-shade--product" aria-hidden="true" />
          <div className="kien-hero-copy kien-container">
            <div className="kien-hero-copy-inner">
              <p className="kien-hero-eyebrow">KIEN / Athletic Collection</p>
              <h2 className="kien-hero-title">KIEN Athletic<br />Track Suit</h2>
              <ul className="kien-hero-features kien-hero-features--tracksuit">
                {tracksuitFeatures.map(feature => (
                  <li key={feature.title}>
                    <p className="kien-hero-feature-title">{feature.title}</p>
                    <p className="kien-hero-feature-description">{feature.description}</p>
                  </li>
                ))}
              </ul>
              <Link to="/sport" tabIndex={activeSlide === 2 ? 0 : -1} className="kien-button-primary kien-hero-cta">Shop Track Suits <span aria-hidden="true">→</span></Link>
            </div>
          </div>
        </article>
      </div>

      <div className="kien-hero-controls">
        <span className="kien-hero-count" aria-live="polite">0{activeSlide + 1} <span>/ 03</span></span>
        <button type="button" onClick={() => goTo(activeSlide - 1)} className="kien-hero-control" aria-label="Previous banner"><ChevronLeft className="h-4 w-4" /></button>
        <button type="button" onClick={() => goTo(activeSlide + 1)} className="kien-hero-control" aria-label="Next banner"><ChevronRight className="h-4 w-4" /></button>
        <button type="button" onClick={() => setPaused(value => !value)} className="kien-hero-control" aria-label={paused ? 'Resume automatic banner rotation' : 'Pause automatic banner rotation'}>{paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}</button>
      </div>
      <div className="kien-hero-progress" aria-label="Choose banner">
        {[0, 1, 2].map(index => (
          <button key={index} type="button" onClick={() => goTo(index)} aria-label={`Show banner ${index + 1}`} aria-current={activeSlide === index ? 'true' : undefined}>
            <span className={activeSlide === index ? 'is-current' : ''} />
          </button>
        ))}
      </div>
    </section>
  );
}
