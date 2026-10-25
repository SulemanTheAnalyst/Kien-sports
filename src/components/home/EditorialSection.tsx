import gymImg from '../../assets/athelete-traveler.png';
import trackImg from '../../assets/athelete-velocity-girl.png';
import transitImg from '../../assets/athelete-velocity.png';
import type { Product } from '../../types';

interface EditorialSectionProps {
  /**
   * Kept for HomePage compatibility only. This section is intentionally
   * static: the three campaign photographs are bundled from src/assets,
   * never fetched from the catalog API, so it renders identically even
   * when the product API is empty or unavailable.
   */
  sport?: Product[];
  lifestyle?: Product[];
}

const CARDS = [
  {
    img: gymImg,
    alt: 'Male athlete lifting a barbell in a dark gym',
    label: ['MOMENTUM', 'GYM'],
    title: 'CALIBRATED STRENGTH',
    meta: ['BLR', '06:00 HRS'],
  },
  {
    img: trackImg,
    alt: 'Female athlete sprinting on a running track',
    label: ['MOMENTUM', 'TRACK'],
    title: 'EXPLOSIVE STRIDE',
    meta: ['DEL', '05:30 HRS'],
  },
  {
    img: transitImg,
    alt: 'Woman carrying a backpack through an airport terminal',
    label: ['MOMENTUM', 'TRANSIT'],
    title: 'URBAN VELOCITY',
  },
];

/** "MOMENTUM // VENUE" kicker with a subtle royal-blue separator. */
function Kicker({ parts }: { parts: string[] }) {
  return (
    <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/60">
      {parts[0]} <span className="text-kien-royal">//</span> {parts[1]}
    </p>
  );
}

export function EditorialSection(_props: EditorialSectionProps) {
  return (
    <section className="bg-kien-night py-14 lg:py-24" aria-label="KIEN athlete editorial">
      <div className="kien-container">
        {/* Centered heading group */}
        <div className="flex flex-col items-center text-center">
          <span className="inline-block rounded-full border border-kien-royal/40 bg-kien-royal/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-kien-royal">
            REAL ATHLETE VELOCITY
          </span>
          <h2 className="mt-5 font-display text-3xl md:text-4xl lg:text-5xl font-bold uppercase leading-[0.95] tracking-tight text-white">
            Engineered Without Compromise
            <br />
            for <span className="text-kien-royal">Indian Athletes</span>
          </h2>
        </div>

        {/* 42 / 33 / 25 cinematic card row on desktop */}
        <div className="mt-10 lg:mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[42fr_33fr_25fr] gap-4 lg:gap-5">
          {CARDS.map(card => (
            <article
              key={card.title}
              className="group relative aspect-[4/5] lg:aspect-[3/4] overflow-hidden rounded-2xl bg-kien-panel"
            >
              <img
                src={card.img}
                alt={card.alt}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 lg:p-6">
                <Kicker parts={card.label} />
                <h3 className="mt-2 font-display text-xl lg:text-2xl font-bold uppercase tracking-tight text-white">
                  {card.title}
                </h3>
                {card.meta && (
                  <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">
                    {card.meta[0]} <span className="text-kien-royal">//</span> {card.meta[1]}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
