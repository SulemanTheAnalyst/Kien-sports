import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Minus, ShoppingBag, Truck, RefreshCw, CreditCard, UserRound, ShieldCheck, MessageCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import './SupportPages.css';

interface FAQItem { question: string; answer: string; }
const faqData: Record<string, { icon: typeof Truck; items: FAQItem[] }> = {
  'Orders & Shipping': {
    icon: Truck,
    items: [
      { question: 'How long does shipping take?', answer: 'Delivery timelines depend on your destination and courier serviceability. The available estimate, where provided, will be shown during checkout or in your shipment tracking updates.' },
      { question: 'Is shipping free?', answer: 'Yes. Shipping is free on prepaid orders.' },
      { question: 'How does Cash on Delivery work?', answer: 'A ₹100 COD charge is added to the order total. You pay ₹200 online at checkout as an advance to confirm the COD order, then pay the remaining balance to the delivery agent. For example, on a ₹500 product, the total is ₹600: ₹200 online and ₹400 at delivery.' },
      { question: 'Can I track my order?', answer: 'Once your order is dispatched, tracking details are shared through the contact information provided with your order. You can also check order information from your account, where available.' },
      { question: 'Do you ship internationally?', answer: 'Currently, KIEN ships within India only.' },
    ],
  },
  'Returns & Refunds': {
    icon: RefreshCw,
    items: [
      { question: 'What is your return policy?', answer: 'Return requests must be raised within 7 days of delivery. Products should be unused and returned with original tags and packaging, subject to inspection and return eligibility.' },
      { question: 'How do I initiate a return?', answer: 'Sign in to your KIEN account, open your order history, select the relevant order and item, and follow the return request steps. If you need help, contact support with your order number.' },
      { question: 'When will I receive my refund?', answer: 'After the returned item is received and inspected, an approved refund is processed to the eligible payment method. The time taken for the amount to appear can depend on the payment provider or bank.' },
      { question: 'How are refunds handled for partial COD orders?', answer: 'For a COD order where an advance was paid online and the balance was collected at delivery, the refund depends on the amount actually collected through each payment channel and the return outcome. Contact support with your order number so the team can confirm the applicable refund breakdown.' },
    ],
  },
  'Products & Care': {
    icon: ShoppingBag,
    items: [
      { question: 'Where can I find product specifications?', answer: 'Please check the individual product page for the current capacity, dimensions, materials, features, and care information for that specific product.' },
      { question: 'Are KIEN bags waterproof?', answer: 'Water resistance varies by product. Please refer to the product description for the stated material and water-resistance details. Unless a product is specifically described as waterproof, do not submerge it or assume it is fully waterproof.' },
      { question: 'How should I clean my KIEN bag?', answer: 'For general care, spot clean gently with a damp cloth and mild soap when suitable. Air dry naturally away from direct heat. Follow any care instructions supplied with the product.' },
      { question: 'Do your products come with a warranty?', answer: 'Please refer to the product listing or the warranty information supplied with your purchase for the applicable coverage and exclusions. Contact support if you need help with a product issue.' },
    ],
  },
  'Payments & Account': {
    icon: CreditCard,
    items: [
      { question: 'What payment methods do you accept?', answer: 'Available payment methods are displayed securely during checkout and may include supported cards, UPI, net banking, wallets, and Cash on Delivery where eligible.' },
      { question: 'Is my payment information secure?', answer: 'Payments are handled through our payment service provider. Follow the secure checkout flow and never share your OTP, PIN, or payment credentials with anyone claiming to represent KIEN.' },
      { question: 'Do I need an account to shop?', answer: 'You can follow the checkout options shown on the website. Creating an account helps you access order information and manage saved details.' },
      { question: 'How do I reset my password?', answer: 'Select “Forgot Password” on the login page and follow the instructions sent to your registered email address.' },
    ],
  },
};

export function FAQPage() {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const toggleItem = (key: string) => {
    setExpandedItems((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  return (
    <main className="kien-support-page kien-faq-page">
      <section className="kien-support-hero">
        <div className="kien-support-hero-mark" aria-hidden="true">?</div>
        <div className="kien-support-shell kien-support-hero-inner">
          <p className="kien-support-eyebrow">KIEN / SUPPORT</p>
          <h1>Questions?<br /><span>We’ve got answers.</span></h1>
          <p>Everything you need to know about orders, delivery, returns and your KIEN products.</p>
          <a href="#faq-list" className="kien-support-hero-link">Browse common questions <ArrowRight size={16} /></a>
        </div>
      </section>

      <section className="kien-support-shell kien-faq-content" id="faq-list">
        <div className="kien-support-section-intro">
          <div><p className="kien-support-kicker">HELP CENTRE</p><h2>Frequently asked<br /><span>questions.</span></h2></div>
          <p>Choose a topic to find quick answers. If you can’t find what you’re looking for, our support team is ready to help.</p>
        </div>
        <div className="kien-faq-category-list">
          {Object.entries(faqData).map(([category, group], categoryIndex) => {
            const Icon = group.icon;
            return (
              <motion.section className="kien-faq-category" key={category} initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .35, delay: categoryIndex * .04 }}>
                <div className="kien-faq-category-heading"><span><Icon size={20} /></span><h3>{category}</h3><small>{String(group.items.length).padStart(2, '0')} QUESTIONS</small></div>
                <div className="kien-faq-accordion">
                  {group.items.map((item, itemIndex) => {
                    const itemKey = `${category}-${itemIndex}`;
                    const isExpanded = expandedItems.has(itemKey);
                    return (
                      <article className={`kien-faq-item ${isExpanded ? 'is-open' : ''}`} key={itemKey}>
                        <h4>
                          <button type="button" aria-expanded={isExpanded} aria-controls={`faq-answer-${itemIndex}-${categoryIndex}`} onClick={() => toggleItem(itemKey)}>
                            <span>{item.question}</span><span className="kien-faq-toggle">{isExpanded ? <Minus size={17} /> : <Plus size={17} />}</span>
                          </button>
                        </h4>
                        {isExpanded && <div className="kien-faq-answer" id={`faq-answer-${itemIndex}-${categoryIndex}`}><p>{item.answer}</p></div>}
                      </article>
                    );
                  })}
                </div>
              </motion.section>
            );
          })}
        </div>
      </section>

      <section className="kien-support-cta">
        <div className="kien-support-shell kien-support-cta-inner">
          <span className="kien-support-cta-icon"><MessageCircle size={26} /></span>
          <div><p className="kien-support-kicker">STILL NEED A HAND?</p><h2>Talk to our team.</h2><p>We’re happy to help with your order or product questions.</p></div>
          <Link to="/contact">Contact Support <ArrowRight size={16} /></Link>
        </div>
      </section>
    </main>
  );
}
