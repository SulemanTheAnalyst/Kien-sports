import { motion } from 'framer-motion';
import {
  Truck, CreditCard, Wallet, ShieldCheck, PackageCheck,
  MapPin, Clock3, MessageCircle, ArrowRight, CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import './ShippingPage.css';

const steps = [
  { number: '01', title: 'Order placed', text: 'Choose prepaid or Cash on Delivery at checkout. COD is available for eligible PIN codes.' },
  { number: '02', title: 'Order processing', text: 'We prepare and hand over confirmed orders to our delivery partner.' },
  { number: '03', title: 'Track your parcel', text: 'Once dispatched, tracking details are shared through the contact information provided with your order.' },
  { number: '04', title: 'Delivery', text: 'Receive your order at the delivery address. For COD, pay the remaining balance to the delivery agent.' },
];

export function ShippingPage() {
  return (
    <main className="kien-shipping-page">
      <section className="kien-shipping-hero">
        <div className="kien-shipping-hero-orbit" aria-hidden="true" />
        <div className="kien-shipping-shell kien-shipping-hero-inner">
          <p className="kien-shipping-eyebrow">KIEN / DELIVERY INFORMATION</p>
          <div className="kien-shipping-hero-icon"><Truck size={30} strokeWidth={1.5} /></div>
          <h1>Shipping<br /><span>made clear.</span></h1>
          <p>Reliable delivery across India, with transparent payment options at every step.</p>
          <a href="#shipping-charges" className="kien-shipping-hero-link">Explore shipping details <ArrowRight size={16} /></a>
        </div>
        <div className="kien-shipping-hero-note">BUILT FOR PERFORMANCE. DELIVERED TO YOU.</div>
      </section>

      <section className="kien-shipping-shell kien-shipping-content">
        <motion.div
          className="kien-shipping-intro"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: .45 }}
        >
          <div>
            <p className="kien-shipping-kicker">THE IMPORTANT DETAILS</p>
            <h2>Know what you pay.<br /><span>Know what happens next.</span></h2>
          </div>
          <p className="kien-shipping-intro-copy">We keep our shipping and payment terms straightforward, so there are no surprises when you place an order.</p>
        </motion.div>

        <div className="kien-shipping-charge-grid" id="shipping-charges">
          <motion.article className="kien-shipping-charge-card kien-shipping-prepaid" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <div className="kien-shipping-card-top"><span className="kien-shipping-icon"><CreditCard size={22} /></span><span className="kien-shipping-badge">BEST VALUE</span></div>
            <p className="kien-shipping-card-label">PREPAID ORDERS</p>
            <h3>Free <span>shipping.</span></h3>
            <p className="kien-shipping-card-description">Pay online using an available payment method and enjoy free shipping on your order.</p>
            <div className="kien-shipping-card-rule"><CheckCircle2 size={17} /> No shipping charge</div>
            <div className="kien-shipping-card-rule"><CheckCircle2 size={17} /> Pay the full amount securely at checkout</div>
          </motion.article>

          <motion.article className="kien-shipping-charge-card kien-shipping-cod" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: .08 }}>
            <div className="kien-shipping-card-top"><span className="kien-shipping-icon"><Wallet size={22} /></span><span className="kien-shipping-badge">CASH ON DELIVERY</span></div>
            <p className="kien-shipping-card-label">COD ORDERS</p>
            <h3>₹100 <span>COD charge.</span></h3>
            <p className="kien-shipping-card-description">A flat ₹100 COD charge is added to the order total. A ₹200 partial payment is collected online at checkout to confirm the order.</p>
            <div className="kien-shipping-card-rule"><CheckCircle2 size={17} /> ₹200 paid online in advance</div>
            <div className="kien-shipping-card-rule"><CheckCircle2 size={17} /> Remaining balance paid to the delivery agent</div>
          </motion.article>
        </div>

        <section className="kien-shipping-example" aria-labelledby="kien-shipping-example-title">
          <div className="kien-shipping-example-copy">
            <p className="kien-shipping-kicker">A QUICK EXAMPLE</p>
            <h2 id="kien-shipping-example-title">How partial COD works.</h2>
            <p>Say your product costs ₹500 and you choose Cash on Delivery. Here is exactly how the payment is split.</p>
            <div className="kien-shipping-example-note"><ShieldCheck size={19} /><span>The ₹200 advance is part of your order payment, not an additional fee. The ₹100 COD charge is added to the product price.</span></div>
          </div>
          <div className="kien-shipping-calculation">
            <div className="kien-shipping-calc-row"><span>Product price</span><strong>₹500</strong></div>
            <div className="kien-shipping-calc-row"><span>COD charge</span><strong>₹100</strong></div>
            <div className="kien-shipping-calc-row kien-shipping-calc-total"><span>Total order amount</span><strong>₹600</strong></div>
            <div className="kien-shipping-payment-split">
              <div><span>PAY ONLINE NOW</span><strong>₹200</strong><small>At checkout</small></div>
              <div className="kien-shipping-split-divider" />
              <div><span>PAY ON DELIVERY</span><strong>₹400</strong><small>To the delivery agent</small></div>
            </div>
            <p className="kien-shipping-calc-footnote">₹200 + ₹400 = ₹600 total. No extra COD amount is collected at the doorstep beyond the displayed balance.</p>
          </div>
        </section>

        <section className="kien-shipping-process">
          <div className="kien-shipping-section-heading">
            <p className="kien-shipping-kicker">FROM CHECKOUT TO YOUR DOOR</p>
            <h2>How delivery works.</h2>
          </div>
          <div className="kien-shipping-steps">
            {steps.map((step) => (
              <article className="kien-shipping-step" key={step.number}>
                <span>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="kien-shipping-info-grid">
          <article><span><PackageCheck size={22} /></span><div><h3>Order processing</h3><p>Orders are processed on business days. Processing may take longer during sale periods, public holidays, or unusually high order volumes.</p></div></article>
          <article><span><MapPin size={22} /></span><div><h3>Serviceable locations</h3><p>Delivery availability depends on PIN code serviceability. Enter your PIN code at checkout to confirm whether delivery is available to your address.</p></div></article>
          <article><span><Clock3 size={22} /></span><div><h3>Delivery timelines</h3><p>Estimated delivery information, where available, is shown during checkout or in your tracking updates. Timelines can vary by destination and courier operations.</p></div></article>
          <article><span><MessageCircle size={22} /></span><div><h3>Need help?</h3><p>For shipping or delivery questions, contact our support team at <a href="mailto:support@kiensports.com">support@kiensports.com</a> or <a href="tel:+917763068476">+91 7763068476</a>.</p></div></article>
        </section>

        <section className="kien-shipping-final-cta">
          <div><p className="kien-shipping-kicker">NEED MORE HELP?</p><h2>We’re here to help.</h2><p>For order-specific updates, keep your order number handy when contacting support.</p></div>
          <Link to="/contact">Contact KIEN <ArrowRight size={17} /></Link>
        </section>
      </section>
    </main>
  );
}
