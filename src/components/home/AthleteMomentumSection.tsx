import trainReady from '../../assets/images/athlete-momentum/01-train-ready.webp';
import moveFurther from '../../assets/images/athlete-momentum/02-move-further.webp';
import onTheGo from '../../assets/images/athlete-momentum/03-on-the-go.webp';

interface MomentumCard {
  id: number;
  image: string;
  category: string;
  title: string;
  description: string;
  alt: string;
}

const momentumCards: MomentumCard[] = [
  {
    id: 1,
    image: trainReady,
    category: 'Momentum // Sport',
    title: 'Train Ready',
    description: 'Gym / Training',
    alt: 'Athlete wearing performance sportswear with a KIEN backpack',
  },
  {
    id: 2,
    image: moveFurther,
    category: 'Momentum // Apparel',
    title: 'Move Further',
    description: 'Run / Performance',
    alt: 'Female athlete wearing KIEN performance apparel while running',
  },
  {
    id: 3,
    image: onTheGo,
    category: 'Momentum // Transit',
    title: 'On The Go',
    description: 'Travel / Daily',
    alt: 'Athlete carrying a KIEN backpack in an urban environment',
  },
];

export function AthleteMomentumSection() {
  return (
    <section className="kien-momentum-section">
      <div className="kien-momentum-container">

        {/* Section heading */}
        <header className="kien-momentum-heading">
          <span className="kien-momentum-eyebrow">
            Real Athlete Velocity
          </span>

          <h2>
            <span>Engineered Without Compromise For</span>
            <span>Indian Athletes</span>
          </h2>
        </header>

        {/* Three campaign cards */}
        <div className="kien-momentum-grid">
          {momentumCards.map((card) => (
            <article
              key={card.id}
              className="kien-momentum-card"
            >
              <img
                src={card.image}
                alt={card.alt}
                className="kien-momentum-image"
                loading="lazy"
                decoding="async"
              />

              <div className="kien-momentum-overlay" />

              <div className="kien-momentum-content">
                <p className="kien-momentum-category">
                  {card.category}
                </p>

                <div className="kien-momentum-card-footer">
                  <h3>{card.title}</h3>

                  <span className="kien-momentum-divider" />

                  <p>{card.description}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

      </div>
    </section>
  );
}