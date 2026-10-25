import { Link } from 'react-router-dom';
import { SceneImage } from '../ui/SceneImage';

/**
 * Two equally sized, wide campaign cards directly under the hero.
 * Primary imagery is the dedicated campaign photography created for this
 * design; each card falls back to existing in-repo brand photography and
 * finally to the graded dark surface. Neither card ever renders blank.
 */
const SPORT_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/fd48b3c4-a131-4537-a3bc-9ce826c1e0f4/7b6ee1af-2c8f-49e7-8ad0-99f70de4c340.jpg',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&h=700&fit=crop&q=80',
];

const LIFESTYLE_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/bc7e1145-c973-4a29-b0a5-dc5d155b91da/18f6caeb-e63e-4b42-b516-026e3cb596cd.jpg',
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&h=700&fit=crop&q=80',
];

interface WorldPanelProps {
  to: string;
  title: string;
  tagline: string;
  cta: string;
  sources: string[];
}

function WorldPanel({ to, title, tagline, cta, sources }: WorldPanelProps) {
  return (
    <Link
      to={to}
      className="group relative block aspect-[16/11] sm:aspect-[16/9] lg:aspect-[16/8] overflow-hidden bg-kien-panel border border-white/10"
    >
      <SceneImage
        sources={sources}
        alt={title}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-600 group-hover:scale-105"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-kien-night via-kien-night/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 lg:p-8">
        <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold uppercase text-white tracking-tight">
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

/** Side-by-side KIEN SPORT / KIEN LIFESTYLE campaign cards (stacked on mobile). */
export function WorldsSection() {
  return (
    <section className="bg-kien-night py-6 lg:py-8">
      <div className="kien-container grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
        <WorldPanel
          to="/sport"
          title="KIEN Sport"
          tagline="Built to move. Ready to perform."
          cta="Explore Sport"
          sources={SPORT_SOURCES}
        />
        <WorldPanel
          to="/lifestyle"
          title="KIEN Lifestyle"
          tagline="Designed for your everyday."
          cta="Explore Lifestyle"
          sources={LIFESTYLE_SOURCES}
        />
      </div>
    </section>
  );
}
