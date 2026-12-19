import { motion } from 'framer-motion';
import { Package, ClipboardList, Truck, Wallet, CheckCircle2, AlertCircle, ArrowRight, Mail, Phone, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import './SupportPages.css';

const returnSteps = [
  { icon: ClipboardList, title: 'Raise a request', description: 'Sign in, open Order History and select the item you want to return.' },
  { icon: Package, title: 'Prepare the item', description: 'Keep the product unused, with its original tags and packaging.' },
  { icon: Truck, title: 'Pickup & inspection', description: 'Follow the pickup instructions shared by our team. The returned item is checked after it reaches us.' },
  { icon: Wallet, title: 'Refund processing', description: 'Once the return is approved, the eligible refund is processed through the applicable payment channel.' },
];

export function ReturnsPage() {
  return (
    <main className="kien-support-page kien-returns-page">
      <section className="kien-support-hero kien-returns-hero">
        <div className="kien-support-hero-mark" aria-hidden="true">↺</div>
        <div className="kien-support-shell kien-support-hero-inner">
          <p className="kien-support-eyebrow">KIEN / CUSTOMER CARE</p>
          <h1>Returns<br /><span>made simple.</span></h1>
          <p>We want you to feel confident about every KIEN purchase. Here’s how to request a return and what happens next.</p>
          <a href="#return-policy" className="kien-support-hero-link">Understand the return process <ArrowRight size={16} /></a>
        </div>
      </section>

      <section className="kien-support-shell kien-returns-content" id="return-policy">
        <div className="kien-support-section-intro">
          <div><p className="kien-support-kicker">OUR RETURN POLICY</p><h2>Fair, clear<br /><span>and straightforward.</span></h2></div>
          <p>Return requests should be submitted within 7 days of delivery. All returned products are subject to eligibility checks and inspection.</p>
        </div>

        <div className="kien-returns-policy-grid">
          <article className="kien-returns-policy-card is-eligible"><span className="kien-returns-policy-icon"><CheckCircle2 size={23} /></span><h3>Eligible for return</h3><ul><li>Return request raised within 7 days of delivery</li><li>Product is unused and in original condition</li><li>Original tags and packaging are included</li><li>Item passes the return inspection</li></ul></article>
          <article className="kien-returns-policy-card is-not-eligible"><span className="kien-returns-policy-icon"><AlertCircle size={23} /></span><h3>Not eligible for return</h3><ul><li>Used, washed or damaged products</li><li>Items missing original tags or packaging</li><li>Customized or personalized products</li><li>Requests raised after the 7-day return window</li></ul></article>
        </div>

        <section className="kien-returns-steps-section">
          <div className="kien-support-section-heading"><p className="kien-support-kicker">THE PROCESS</p><h2>How returns work.</h2></div>
          <div className="kien-returns-steps">
            {returnSteps.map((step, index) => { const Icon = step.icon; return <article className="kien-returns-step" key={step.title}><span className="kien-returns-step-number">{String(index + 1).padStart(2, '0')}</span><span className="kien-returns-step-icon"><Icon size={23} /></span><h3>{step.title}</h3><p>{step.description}</p></article>; })}
          </div>
        </section>

        <section className="kien-returns-cod">
          <div className="kien-returns-cod-icon"><Wallet size={27} /></div>
          <div><p className="kien-support-kicker">CASH ON DELIVERY ORDERS</p><h2>How COD refunds are handled.</h2><p>If you paid an advance online and the remaining balance to the delivery agent, the refund needs to account for the amounts actually collected through each payment channel. Contact our support team with your order number before assuming the online advance is the full amount refundable through the payment gateway.</p></div>
        </section>

        <section className="kien-returns-refund-note">
          <ShieldCheck size={23} />
          <div><h3>Refund timelines</h3><p>After the returned item is received and inspected, approved refunds are initiated through the applicable payment channel. The time taken for the amount to reflect may vary by bank or payment provider. Our team will share the relevant update.</p></div>
        </section>

        <section className="kien-support-cta kien-returns-contact">
          <div className="kien-support-cta-inner">
            <span className="kien-support-cta-icon"><Mail size={25} /></span>
            <div><p className="kien-support-kicker">NEED HELP WITH A RETURN?</p><h2>We’re here to help.</h2><p>Keep your order number ready when contacting support.</p><div className="kien-returns-contact-links"><a href="mailto:support@kiensports.com">support@kiensports.com</a><a href="tel:+917763068476"><Phone size={13} /> +91 7763068476</a></div></div>
            <Link to="/contact">Contact KIEN <ArrowRight size={16} /></Link>
          </div>
        </section>
      </section>
    </main>
  );
}
