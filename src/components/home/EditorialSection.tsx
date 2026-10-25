import gymImage from '../../assets/athelete-velocity.png';
import trackImage from '../../assets/athelete-velocity-girl.png';
import transitImage from '../../assets/athelete-traveler.png';

const CARDS = [
  {
    image: gymImage,
    alt: 'Athlete lifting a barbell in a dark gym',
    kicker: 'MOMENTUM // GYM',
    title: 'CALIBRATED STRENGTH',
    detail: 'BLR // 06:00 HRS',
  },
  {
    image: trackImage,
    alt: 'Female athlete sprinting on a running track',
    kicker: 'MOMENTUM // TRACK',
    title: 'EXPLOSIVE STRIDE',
    detail: 'DEL // 05:30 HRS',
  },
  {
    image: transitImage,
    alt: 'Woman carrying a backpack through an airport',
    kicker: 'MOMENTUM // TRANSIT',
    title: 'URBAN VELOCITY',
    detail: '',
  },
];

export function EditorialSection() {
  return (
    <section className="bg-[#121212] px-5 py-16 md:px-8 lg:px-9 lg:py-20">
      <div className="mx-auto max-w-[1600px]">
        <header className="mb-10 text-center md:mb-12">
          <span className="inline-flex rounded-full bg-[#292932] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#b9c1ff]">
            Real Athlete Velocity
          </span>

          <h2 className="mx-auto mt-3 max-w-[1000px] font-display text-3xl font-bold uppercase leading-[1.04] tracking-tight text-[#f2f0f1] sm:text-4xl lg:text-[clamp(2.6rem,4vw,4rem)]">
            <span className="block">Engineered Without Compromise For</span>
            <span className="block">Indian Athletes</span>
          </h2>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-3">
          {CARDS.map((card) => (
            <article
              key={card.kicker}
              className="group relative isolate h-[440px] min-w-0 overflow-hidden rounded-lg border border-white/10 bg-[#1b1b1b] sm:h-[480px] lg:h-[600px]"
            >
              <img
                src={card.image}
                alt={card.alt}
                className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />

              <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-gradient-to-t from-black/95 via-black/15 to-transparent"
              />

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-4 lg:p-7">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#bdc5ff] sm:text-[11px]">
                  {card.kicker}
                </p>

                <div className="mt-1 flex items-end justify-between gap-3">
                  <h3 className="min-w-0 font-display text-lg font-bold uppercase leading-tight text-white sm:text-base lg:text-[clamp(1rem,1.5vw,1.5rem)]">
                    {card.title}
                  </h3>

                  {card.detail && (
                    <span className="shrink-0 pb-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/65 sm:text-[10px]">
                      {card.detail}
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}