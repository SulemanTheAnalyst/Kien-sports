import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Mail, Phone, MapPin, Clock, Send, ArrowUpRight,
  Headphones, Package, RefreshCw, Navigation
} from 'lucide-react';
import { kienApi, ApiError } from '../services/api';
import './ContactPage.css';

export function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // POST /contact — keep the real API submission and server response.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMessage(null);
    setSubmitError(null);
    try {
      await kienApi.contact({
        name: formData.name.trim(),
        email: formData.email.trim(),
        subject: formData.subject as 'order' | 'product' | 'return' | 'partnership' | 'press' | 'other',
        message: formData.message.trim(),
      });
      setSubmitMessage('Thank you. Your message has been sent and our team will reply shortly.');
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : 'Could not send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const contactItems = [
    {
      icon: Mail,
      title: 'Email',
      detail: <a href="mailto:support@kiensports.com">support@kiensports.com</a>,
      href: 'mailto:support@kiensports.com',
    },
    {
      icon: Phone,
      title: 'Phone',
      detail: <><a href="tel:+917763068476">+91 7763068476</a><small>Mon–Sat, 10 AM – 7 PM IST</small></>,
      href: 'tel:+917763068476',
    },
    {
      icon: MapPin,
      title: 'Address',
      detail: <>Kien Sports Private Limited<br />Ground Floor, Baitul Amaan,<br />House number: 4, Iqra Global School Campus Gali,<br />Sharif Colony, Patna, Bihar - 800006, India</>,
    },
    {
      icon: Clock,
      title: 'Business Hours',
      detail: <>Monday – Saturday: 10 AM – 7 PM<br />Sunday: Closed</>,
    },
  ];

  return (
    <main className="kien-contact-page">
      <section className="kien-contact-hero">
        <div className="kien-contact-hero-art" aria-hidden="true">
          <span className="kien-contact-hero-mark">K</span>
        </div>
        <div className="kien-contact-shell kien-contact-hero-inner">
          <p className="kien-contact-eyebrow">Contact us <span /></p>
          <h1>Let’s Talk<span>.</span></h1>
          <p className="kien-contact-hero-copy">Have a question, feedback, or need support?<br />We’re here to help you.</p>
        </div>
      </section>

      <section className="kien-contact-main">
        <div className="kien-contact-shell">
          <div className="kien-contact-grid">
            <motion.section
              className="kien-contact-details"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              aria-labelledby="kien-contact-details-title"
            >
              <div className="kien-contact-section-heading">
                <p className="kien-contact-kicker">We’re listening</p>
                <h2 id="kien-contact-details-title">Get in Touch</h2>
              </div>
              <div className="kien-contact-card-list">
                {contactItems.map(({ icon: Icon, title, detail, href }) => (
                  <article className="kien-contact-info-card" key={title}>
                    <span className="kien-contact-icon"><Icon size={21} strokeWidth={1.8} /></span>
                    <div className="kien-contact-info-copy">
                      <h3>{title}</h3>
                      <div>{detail}</div>
                    </div>
                    {href && <a className="kien-contact-card-link" href={href} aria-label={`Contact KIEN by ${title.toLowerCase()}`}><ArrowUpRight size={18} /></a>}
                  </article>
                ))}
              </div>
            </motion.section>

            <motion.section
              className="kien-contact-form-panel"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              aria-labelledby="kien-contact-form-title"
            >
              <div className="kien-contact-form-heading">
                <p className="kien-contact-kicker">Drop us a line</p>
                <h2 id="kien-contact-form-title">Send a Message</h2>
                <p>Fill in the details below and we’ll get back to you soon.</p>
              </div>
              <form onSubmit={handleSubmit} className="kien-contact-form">
                <div className="kien-contact-form-row">
                  <div className="kien-contact-field">
                    <label htmlFor="contact-name">Name <span>*</span></label>
                    <input
                      id="contact-name"
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Your name"
                      required
                      maxLength={120}
                      autoComplete="name"
                    />
                  </div>
                  <div className="kien-contact-field">
                    <label htmlFor="contact-email">Email <span>*</span></label>
                    <input
                      id="contact-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="your@email.com"
                      required
                      maxLength={254}
                      autoComplete="email"
                    />
                  </div>
                </div>
                <div className="kien-contact-field">
                  <label htmlFor="contact-subject">Subject <span>*</span></label>
                  <select
                    id="contact-subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    required
                  >
                    <option value="">Select a subject</option>
                    <option value="order">Order Inquiry</option>
                    <option value="product">Product Question</option>
                    <option value="return">Returns &amp; Refunds</option>
                    <option value="partnership">Business Partnership</option>
                    <option value="press">Press &amp; Media</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="kien-contact-field">
                  <label htmlFor="contact-message">Message <span>*</span></label>
                  <textarea
                    id="contact-message"
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={5}
                    placeholder="How can we help?"
                    required
                    minLength={3}
                    maxLength={5000}
                  />
                </div>
                {submitMessage && <p className="kien-contact-feedback is-success" role="status" aria-live="polite">{submitMessage}</p>}
                {submitError && <p className="kien-contact-feedback is-error" role="alert">{submitError}</p>}
                <button type="submit" className="kien-contact-submit" disabled={submitting}>
                  <Send size={17} strokeWidth={1.8} />
                  <span>{submitting ? 'Sending…' : 'Send Message'}</span>
                </button>
                <p className="kien-contact-form-note">We’ll only use your details to respond to your enquiry.</p>
              </form>
            </motion.section>
          </div>

          <section className="kien-contact-office" aria-labelledby="kien-contact-office-title">
            <div className="kien-contact-map-art" aria-hidden="true">
              <div className="kien-contact-map-grid" />
              <span className="kien-contact-map-pin"><MapPin size={30} fill="currentColor" /></span>
            </div>
            <div className="kien-contact-office-copy">
              <p className="kien-contact-kicker">Find us</p>
              <h2 id="kien-contact-office-title">Our Office</h2>
              <p>Visit us at our headquarters in Patna.</p>
              <a
                className="kien-contact-directions"
                href="https://www.google.com/maps/dir/?api=1&destination=Ground+Floor%2C+Baitul+Amaan%2C+House+No.+4%2C+Iqra+Global+School+Campus+Gali%2C+Sharif+Colony%2C+Patna%2C+Bihar+800006%2C+India"
                target="_blank"
                rel="noreferrer"
              >
                <Navigation size={16} /> Get Directions <ArrowUpRight size={15} />
              </a>
            </div>
          </section>

          <section className="kien-contact-help-strip" aria-label="Quick help">
            <a href="mailto:support@kiensports.com" className="kien-contact-help-item">
              <Headphones size={31} strokeWidth={1.6} />
              <span><strong>Need Help?</strong><small>Our support team is ready to assist you.</small></span>
              <ArrowUpRight className="kien-contact-help-arrow" size={17} />
            </a>
            <a href="/shipping" className="kien-contact-help-item">
              <Package size={31} strokeWidth={1.6} />
              <span><strong>Shipping Queries</strong><small>Get updates on your orders and delivery.</small></span>
              <ArrowUpRight className="kien-contact-help-arrow" size={17} />
            </a>
            <a href="/returns" className="kien-contact-help-item">
              <RefreshCw size={31} strokeWidth={1.6} />
              <span><strong>Returns &amp; Exchanges</strong><small>Easy and hassle-free process.</small></span>
              <ArrowUpRight className="kien-contact-help-arrow" size={17} />
            </a>
          </section>
        </div>
      </section>
    </main>
  );
}
