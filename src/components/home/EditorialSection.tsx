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

/** Explicit image-to-card mapping — never inferred from array indices. */
const GYM_CARD = {
  img: gymImg, // male athlete lifting a barbell in a dark gym
  alt: 'Male athlete lifting a barbell in a dark gym',
  label: 'MOMENTUM // GYM',
  title: 'CALIBRATED STRENGTH',
  meta: 'BLR // 06:00 HRS',
};

const TRACK_CARD = {
  img: trackImg, // female sprinter running on a track
  alt: 'Female sprinter running on a track',
  label: 'MOMENTUM // TRACK',
  title: 'EXPLOSIVE STRIDE',
  meta: 'DEL // 05:30 HRS',
};

const TRANSIT_CARD = {
  img: transitImg, // woman carrying a backpack through an airport
  alt: 'Woman carrying a backpack through an airport terminal',
  label: 'MOMENTUM // TRANSIT',
  title: 'URBAN VELOCITY',
};

/** One card. Text is rendered exactly once, inside a single overlay. */
type EditorialCardData = { img: string; alt: string; label: string; title: string; meta?: string };

function EditorialCard({ img, alt, label, title, meta }: EditorialCardData) {
  return (
    <article className="relative h-[420px] md:h-[480px] lg:h-[540px] xl:h-[580px] w-full overflow-hidden rounded-2xl bg-kien-panel">
      <img
        src={img}
        alt={alt}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {/* Subtle dark gradient concentrated near the bottom */}
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
      />
      {/* Single text overlay — bottom left, never duplicated */}
      <div className="absolute inset-x-0 bottom-0 flex flex-col p-5 lg:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-kien-royal">
          {label}
        </p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <h3 className="font-display text-lg lg:text-xl xl:text-2xl font-bold uppercase tracking-tight leading-tight text-white">
            {title}
          </h3>
          {meta && (
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">
              {meta}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function EditorialSection(_props: EditorialSectionProps) {
  return (
    <section className="bg-kien-night py-14 lg:py-20" aria-label="KIEN athlete editorial">
      <div className="kien-container">
        {/* Centered heading group — full width, not narrowed */}
        <div className="flex flex-col items-center text-center">
          <span className="inline-block rounded-full border border-kien-royal/40 bg-kien-royal/10 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.3em] text-kien-royal">
            REAL ATHLETE VELOCITY
          </span>
          <h2 className="mt-5 font-display text-4xl md:text-5xl lg:text-6xl font-bold uppercase leading-[1.02] tracking-tight text-white">
            ENGINEERED WITHOUT COMPROMISE FOR
            <br />
            INDIAN ATHLETES
          </h2>
        </div>

        {/* Single row, equal heights: 1.25fr / 1fr / 0.72fr with a shared
            fixed desktop row height — cards stretch to fill it identically. */}
        <div className="mt-10 lg:mt-12 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-[1.25fr_1fr_0.72fr] gap-4 items-stretch">
          <EditorialCard {...GYM_CARD} />
          <EditorialCard {...TRACK_CARD} />
          <EditorialCard {...TRANSIT_CARD} />
        </div>
      </div>
    </section>
  );
}
