import type { Product } from '../../types';
import { ProductImage } from '../ui/ProductImage';

interface EditorialSectionProps {
  sport?: Product[];
  lifestyle?: Product[];
}

const CARDS = [
  { kicker: 'Strength & Training', title: 'Train Harder', copy: 'Gear that keeps up with every session.' },
  { kicker: 'Athletic Movement', title: 'Move Freely', copy: 'Built around the way you actually move.' },
  { kicker: 'Everyday Performance', title: 'Live Better', copy: 'Carry that fits work, travel and life.' },
];

/**
 * Editorial lifestyle section. Imagery comes from real catalog products only
 * (no third-party hotlinked media); if the catalog is unavailable the
 * section renders nothing rather than fake content.
 */
export function EditorialSection({ sport = [], lifestyle = [] }: EditorialSectionProps) {
  const images = [
    sport[0]?.images[0],
    sport[1]?.images[0] ?? sport[0]?.images[1],
    lifestyle[0]?.images[0] ?? sport[2]?.images[0],
  ].filter((src): src is string => Boolean(src));

  if (images.length === 0) return null;

  return (
    <section className="bg-kien-black py-14 lg:py-20">
      <div className="kien-container">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/40">KIEN Ethos</p>
        <h2 className="mt-2 font-display text-3xl md:text-4xl font-bold uppercase tracking-tight text-white">
          Engineered Without Compromise.
        </h2>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {CARDS.slice(0, images.length).map((card, i) => (
            <div key={card.kicker} className="group relative aspect-[4/5] overflow-hidden bg-kien-graphite border border-white/10">
              <ProductImage
                src={images[i]}
                alt={card.kicker}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-600 group-hover:scale-105"
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-kien-black via-kien-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-kien-royal">{card.kicker}</p>
                <h3 className="mt-1 font-display text-xl font-bold uppercase text-white">{card.title}</h3>
                <p className="mt-1 text-xs text-white/50">{card.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
