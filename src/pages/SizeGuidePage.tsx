import { motion } from 'framer-motion';
import { Ruler, Backpack, Dumbbell, BriefcaseBusiness, Plane, Info, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import './SupportPages.css';

const useCases = [
  { icon: BriefcaseBusiness, title: 'Daily commute', capacity: '15–25L', description: 'A compact everyday carry for work, study and daily essentials.' },
  { icon: Dumbbell, title: 'Gym & training', capacity: '30–40L', description: 'Room for training clothes, footwear and the gear you use regularly.' },
  { icon: Plane, title: 'Travel & sport', capacity: '40L+', description: 'More space for longer days, sports equipment and short trips.' },
];

export function SizeGuidePage() {
  return (
    <main className="kien-support-page kien-size-page">
      <section className="kien-support-hero kien-size-hero">
        <div className="kien-support-hero-mark" aria-hidden="true">40L</div>
        <div className="kien-support-shell kien-support-hero-inner">
          <p className="kien-support-eyebrow">KIEN / PRODUCT GUIDE</p>
          <div className="kien-size-hero-icon"><Ruler size={27} /></div>
          <h1>Find your<br /><span>right fit.</span></h1>
          <p>Choose the capacity that fits your routine, training essentials and travel plans.</p>
          <a href="#capacity-guide" className="kien-support-hero-link">Explore the guide <ArrowRight size={16} /></a>
        </div>
      </section>

      <section className="kien-support-shell kien-size-content" id="capacity-guide">
        <div className="kien-support-section-intro">
          <div><p className="kien-support-kicker">CAPACITY GUIDE</p><h2>Choose by<br /><span>how you move.</span></h2></div>
          <p>Bag capacity is measured in litres and describes approximate storage volume. The right choice depends on what you carry and how you use your bag.</p>
        </div>

        <div className="kien-size-cards">
          {useCases.map((item, index) => { const Icon = item.icon; return <motion.article className="kien-size-card" key={item.title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .06 }}><span className="kien-size-card-icon"><Icon size={25} /></span><p className="kien-support-kicker">{item.capacity} CAPACITY</p><h3>{item.title}</h3><p>{item.description}</p></motion.article>; })}
        </div>

        <section className="kien-size-feature">
          <div className="kien-size-feature-visual"><span className="kien-size-feature-ring" /><span className="kien-size-feature-number">40<span>L</span></span><span className="kien-size-feature-caption">ESSENTIAL SPORTS BACKPACK</span></div>
          <div className="kien-size-feature-copy"><p className="kien-support-kicker">A KIEN EVERYDAY ATHLETE PICK</p><h2>40 litres.<br /><span>Ready for more.</span></h2><p>Our KIEN Essential Sports Backpack is designed around a 40L storage capacity, giving you space for training essentials and everyday carry. Check its product page for the exact dimensions and feature details.</p><Link to="/new">Explore KIEN products <ArrowRight size={16} /></Link></div>
        </section>

        <section className="kien-size-measure">
          <div className="kien-size-measure-icon"><Info size={25} /></div>
          <div><h3>About dimensions and fit</h3><p>Capacity ranges above are general guidance, not exact product measurements. Bag dimensions, compartments and fit vary by model. Always use the dimensions and specifications listed on the individual product page when comparing products or checking whether a bag fits your intended use.</p></div>
        </section>

        <section className="kien-size-help"><div><p className="kien-support-kicker">NOT SURE WHICH ONE?</p><h2>We can help you choose.</h2><p>Tell us what you plan to carry and our team can point you towards the right product.</p></div><Link to="/contact">Ask our team <ArrowRight size={16} /></Link></section>
      </section>
    </main>
  );
}
