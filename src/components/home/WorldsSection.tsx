import { Link } from 'react-router-dom';
import { SceneImage } from '../ui/SceneImage';

const SPORT_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/fd48b3c4-a131-4537-a3bc-9ce826c1e0f4/7b6ee1af-2c8f-49e7-8ad0-99f70de4c340.jpg',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&h=700&fit=crop&q=80',
];
const LIFESTYLE_SOURCES = [
  'https://mistralaichatupprodswe.blob.core.windows.net/chat-images/assistant/a6/35/99/a6359904-3830-4124-83d9-186ed5777da0/630ee584-758f-4398-9a69-9dea59a48f7d/bc7e1145-c973-4a29-b0a5-dc5d155b91da/18f6caeb-e63e-4b42-b516-026e3cb596cd.jpg',
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&h=700&fit=crop&q=80',
];

interface WorldPanelProps { to: string; title: string; tagline: string; cta: string; sources: string[]; }

function WorldPanel({ to, title, tagline, cta, sources }: WorldPanelProps) {
  return (
    <Link to={to} className="kien-world-panel group relative block aspect-[16/8] min-h-[230px] overflow-hidden bg-[#171717] sm:aspect-[16/7]">
      <SceneImage sources={sources} alt={title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
      <div className="absolute inset-y-0 left-0 flex max-w-[75%] flex-col justify-center p-6 sm:p-8 lg:p-10">
        <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#d8c49a]">The Collection</p>
        <h2 className="mt-3 font-display text-3xl font-black uppercase tracking-tight text-white sm:text-4xl lg:text-5xl">{title}</h2>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/75">{tagline}</p>
        <span className="mt-6 inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[.18em] text-[#d8c49a] transition-colors group-hover:text-white">{cta} <span aria-hidden>→</span></span>
      </div>
    </Link>
  );
}

export function WorldsSection() {
  return (
    <section className="bg-[#080808] py-8 md:py-10">
      <div className="kien-container grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
        <WorldPanel to="/sport" title="KIEN Sports" tagline="Performance gear for training, gym and active living." cta="Explore Collection" sources={SPORT_SOURCES} />
        <WorldPanel to="/lifestyle" title="KIEN Lifestyle" tagline="Versatile, functional and stylish essentials for everyday life." cta="Explore Collection" sources={LIFESTYLE_SOURCES} />
      </div>
    </section>
  );
}
