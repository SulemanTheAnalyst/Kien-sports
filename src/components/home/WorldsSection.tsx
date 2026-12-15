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
    <Link to={to} className="group relative block aspect-[16/11] overflow-hidden rounded-2xl bg-kien-aqua-soft sm:aspect-[16/10]">
      <SceneImage sources={sources} alt={title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-kien-aqua">The Collection</p>
        <h2 className="mt-2 font-display text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">{title}</h2>
        <p className="mt-2 max-w-xs text-sm text-white/80">{tagline}</p>
        <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white group-hover:text-kien-aqua transition-colors">{cta} <span aria-hidden>→</span></span>
      </div>
    </Link>
  );
}

export function WorldsSection() {
  return (
    <section className="bg-white py-10 lg:py-14">
      <div className="kien-container grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-7">
        <WorldPanel to="/sport" title="KIEN Sports" tagline="Performance gear for training, gym and active living." cta="Shop Sports" sources={SPORT_SOURCES} />
        <WorldPanel to="/lifestyle" title="KIEN Lifestyle" tagline="Versatile, functional and stylish essentials for everyday life." cta="Shop Lifestyle" sources={LIFESTYLE_SOURCES} />
      </div>
    </section>
  );
}
