import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const PILLARS = [
  {
    number: '01',
    title: 'Purposeful Design',
    description: 'Every detail has a reason. Nothing is added without purpose.',
  },
  {
    number: '02',
    title: 'Performance First',
    description: 'Designed around movement, comfort and function.',
  },
  {
    number: '03',
    title: 'Everyday Versatility',
    description: 'Made to move between training, travel and everyday life.',
  },
];

export function BrandTrust() {
  return (
    <section className="kien-brand-story">
      <div className="kien-brand-story-container">

        {/* Main heading */}
        <div className="kien-brand-story-header">
          <h2>
            More Than Gear.
            <br />
            A Way of Moving.
          </h2>

          <p>
            KIEN brings performance and everyday utility together.
            Thoughtful design, purposeful details and products made
            to move with you.
          </p>
        </div>

        {/* Three brand pillars */}
        <div className="kien-brand-story-pillars">
          {PILLARS.map((pillar) => (
            <article
              key={pillar.number}
              className="kien-brand-story-pillar"
            >
              <span className="kien-brand-story-number">
                {pillar.number}
              </span>

              <h3>{pillar.title}</h3>

              <p>{pillar.description}</p>
            </article>
          ))}
        </div>

        {/* Brand signature and CTA */}
        <div className="kien-brand-story-footer">
          <span className="kien-brand-story-line" />

          <p>KIEN — BUILT FOR PERFORMANCE.</p>

          <span className="kien-brand-story-line" />

          <Link
            to="/our-story"
            className="kien-brand-story-link"
          >
            Explore Our Story
            <ArrowRight size={19} strokeWidth={1.8} />
          </Link>
        </div>

      </div>
    </section>
  );
}