import { motion } from 'framer-motion';
import { useScrollReveal } from '../hooks/useScrollReveal';
import {
  Target, Layers, Shield, Compass, Zap, Heart,
  Mail, Phone, ArrowUpRight, MoveDown,
} from 'lucide-react';

export function AboutPage() {
  const { ref: philosophyRef, isVisible: philosophyVisible } = useScrollReveal(0.1);
  const { ref: valuesRef, isVisible: valuesVisible } = useScrollReveal(0.1);
  const { ref: contactRef, isVisible: contactVisible } = useScrollReveal(0.1);

  const values = [
    { number: '01', icon: Target, title: 'Function First', description: 'Every product starts with a real problem to solve. Aesthetics follow function, never the other way around.' },
    { number: '02', icon: Layers, title: 'Thoughtful Organization', description: 'Every compartment, pocket and detail has a purpose. Nothing is added just to fill space.' },
    { number: '03', icon: Shield, title: 'Built to Last', description: 'We believe in dependable materials, considered construction and products made for repeated use.' },
    { number: '04', icon: Compass, title: 'Versatile by Nature', description: 'Products should move naturally between training, work, travel and everyday life.' },
    { number: '05', icon: Zap, title: 'Performance Driven', description: 'Designed around the demands of movement, training and people who expect more from their equipment.' },
    { number: '06', icon: Heart, title: 'Honest Design', description: 'No unnecessary features. No visual clutter. Just thoughtful design and details that matter.' },
  ];

  const contacts = [
    { name: 'Md Suleman', role: 'Founder & CEO', email: 'founder@kiensports.com', phone: '+91 7986736102' },
    { name: 'Muhammad Sultan', role: 'Co-Founder & COO', email: 'coo@kiensports.com', phone: '+91 9801699065' },
  ];

  return (
    <main className="kien-about-page">
      <section className="kien-about-hero relative min-h-[560px] h-[75vh] max-h-[850px] overflow-hidden bg-black">
        <img
          src="https://images.unsplash.com/photo-1526232761682-d26e03ac148e?w=2200&h=1400&fit=crop&q=85"
          alt="Football players training on an outdoor turf field"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/10" />
        <div className="relative z-10 flex h-full min-h-[560px] items-end">
          <div className="kien-container w-full pb-20 pt-24 md:pb-28 lg:pb-32">
            <motion.div initial={{ opacity: 0, y: 35 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="max-w-4xl">
              <p className="mb-6 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] text-[#C6AE7A] md:text-xs">
                <span className="h-px w-9 bg-[#C6AE7A]" />The Story Behind KIEN
              </p>
              <h1 className="max-w-4xl text-[clamp(3.5rem,9vw,8rem)] font-black uppercase leading-[0.88] tracking-[-0.055em] text-white">
                Built For<br /><span className="text-[#C6AE7A]">Real Life.</span>
              </h1>
              <p className="mt-8 max-w-xl text-sm leading-7 text-white/70 md:text-lg md:leading-8">
                Performance is not limited to the training ground. It is part of how we move, work, travel and live. KIEN is built around that idea.
              </p>
              <a href="#our-story" className="mt-10 inline-flex items-center gap-3 border-b border-white/40 pb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white transition-colors hover:border-[#C6AE7A] hover:text-[#C6AE7A]">
                Discover Our Story <MoveDown className="h-4 w-4" />
              </a>
            </motion.div>
          </div>
        </div>
        <div className="absolute bottom-8 right-8 hidden text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40 lg:block">KIEN / Built For Performance</div>
      </section>

      <section id="our-story" className="kien-about-story relative overflow-hidden py-24 md:py-32">
        <div className="kien-container">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
            <div>
              <p className="mb-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] text-[#92713B]"><span className="h-px w-8 bg-[#92713B]" />01 / Why We Exist</p>
              <h2 className="max-w-lg text-[clamp(2.8rem,5vw,5rem)] font-black uppercase leading-[0.95] tracking-[-0.045em]">Built From<br />Observation.</h2>
              <p className="mt-8 max-w-sm text-sm leading-7">We pay attention to how people actually live, move and use the products they carry every day.</p>
            </div>
            <div className="space-y-7 text-[15px] leading-8 md:text-base">
              <p>KIEN was created from observing how people actually use their products in everyday life and during sport. Not how brands imagine they use them. Not how advertisements portray it. How it actually happens.</p>
              <p>The same person trains at 6am, commutes at 8am, works all day, and might travel by evening. They need products that transition between these moments without friction.</p>
              <p>Most products force you to choose: performance or aesthetics. Function or style. Sport or everyday. KIEN exists to prove that this choice is unnecessary. Products can be both, when they&apos;re designed with genuine purpose.</p>
              <p className="border-l-2 border-[#92713B] pl-6 font-medium">We bridge the gap between performance and everyday life. Every product is purposeful. Every detail is intentional. Nothing exists without reason.</p>
            </div>
          </div>
        </div>
      </section>

      <section ref={philosophyRef} id="philosophy" className="kien-about-philosophy relative overflow-hidden py-24 md:py-36">
        <div className="absolute -right-20 top-0 select-none text-[18rem] font-black leading-none text-white/[0.025] md:text-[28rem]">K</div>
        <div className="kien-container relative z-10">
          <motion.div initial={{ opacity: 0, y: 35 }} animate={philosophyVisible ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7 }} className="mx-auto max-w-5xl text-center">
            <p className="mb-6 text-[10px] font-bold uppercase tracking-[0.35em] text-[#C6AE7A] md:text-xs">02 / Our Design Philosophy</p>
            <h2 className="text-[clamp(2.7rem,7vw,7rem)] font-black uppercase leading-[0.95] tracking-[-0.05em] text-white">Purpose Over<br /><span className="text-[#C6AE7A]">Everything.</span></h2>
            <p className="mx-auto mt-9 max-w-2xl text-sm leading-8 text-white/55 md:text-lg">Products should not exist merely to look good. They should solve real problems. Every KIEN product starts with a simple question: what does the person actually need?</p>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-8 text-white/40 md:text-base">We design the answer. Nothing more. Nothing less.</p>
            <div className="mx-auto mt-12 h-px w-20 bg-[#C6AE7A]" />
          </motion.div>
        </div>
      </section>

      <section ref={valuesRef} className="kien-about-values bg-[#080808] py-24 md:py-32">
        <div className="kien-container">
          <motion.div initial={{ opacity: 0, y: 25 }} animate={valuesVisible ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7 }} className="mb-16 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="mb-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] text-[#C6AE7A]"><span className="h-px w-8 bg-[#C6AE7A]" />03 / What We Stand For</p>
              <h2 className="text-[clamp(2.8rem,6vw,5.5rem)] font-black uppercase leading-[0.95] tracking-[-0.05em] text-white">Our Values.</h2>
            </div>
            <p className="max-w-sm text-sm leading-7 text-white/45">The principles behind every decision we make, from the first sketch to the final product.</p>
          </motion.div>
          <div className="grid grid-cols-1 gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {values.map((value, index) => (
              <motion.div key={value.title} initial={{ opacity: 0, y: 25 }} animate={valuesVisible ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay: index * 0.08 }} className="group relative min-h-[260px] bg-[#0D0D0D] p-7 transition-colors duration-300 hover:bg-[#151515] md:p-9">
                <div className="mb-12 flex items-start justify-between">
                  <span className="text-xs font-semibold tracking-[0.15em] text-[#C6AE7A]/70">{value.number}</span>
                  <div className="flex h-11 w-11 items-center justify-center border border-white/15 transition-all duration-300 group-hover:border-[#C6AE7A]/60 group-hover:bg-[#C6AE7A]/10">
                    <value.icon className="h-5 w-5 text-[#C6AE7A]" strokeWidth={1.4} />
                  </div>
                </div>
                <h3 className="text-base font-bold uppercase tracking-[0.08em] text-white md:text-lg">{value.title}</h3>
                <p className="mt-4 max-w-sm text-sm leading-7 text-white/45">{value.description}</p>
                <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-[#C6AE7A] transition-all duration-500 group-hover:w-full" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section ref={contactRef} className="kien-about-contact bg-black py-24 md:py-32">
        <div className="kien-container">
          <motion.div initial={{ opacity: 0, y: 25 }} animate={contactVisible ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7 }} className="mb-14">
            <p className="mb-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] text-[#C6AE7A]"><span className="h-px w-8 bg-[#C6AE7A]" />04 / Get In Touch</p>
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <h2 className="text-[clamp(2.8rem,6vw,5.5rem)] font-black uppercase leading-[0.95] tracking-[-0.05em] text-white">Meet The<br />People Behind KIEN.</h2>
              <p className="max-w-sm text-sm leading-7 text-white/45">Have questions about products, partnerships or business enquiries? Get in touch with our team.</p>
            </div>
          </motion.div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {contacts.map((contact, index) => (
              <motion.div key={contact.name} initial={{ opacity: 0, y: 25 }} animate={contactVisible ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay: index * 0.12 }} className="group border border-white/10 bg-[#0B0B0B] p-7 transition-colors duration-300 hover:border-[#C6AE7A]/50 md:p-10">
                <div className="mb-10 flex items-start justify-between">
                  <div><p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-[#C6AE7A]">{contact.role}</p><h3 className="text-2xl font-bold tracking-tight text-white md:text-3xl">{contact.name}</h3></div>
                  <ArrowUpRight className="h-5 w-5 text-white/30 transition-colors group-hover:text-[#C6AE7A]" />
                </div>
                <div className="space-y-4 border-t border-white/10 pt-6">
                  <a href={`mailto:${contact.email}`} className="flex items-center gap-3 text-sm text-white/55 transition-colors hover:text-[#C6AE7A]"><Mail className="h-4 w-4 text-[#C6AE7A]" />{contact.email}</a>
                  <a href={`tel:${contact.phone.replace(/\\s/g, '')}`} className="flex items-center gap-3 text-sm text-white/55 transition-colors hover:text-[#C6AE7A]"><Phone className="h-4 w-4 text-[#C6AE7A]" />{contact.phone}</a>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="kien-about-closing relative overflow-hidden py-28 md:py-40">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.22),transparent_65%)]" />
        <div className="kien-container relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8 }} className="mx-auto max-w-4xl text-center">
            <p className="mb-7 text-[10px] font-bold uppercase tracking-[0.35em] text-[#806438] md:text-xs">The Road Ahead</p>
            <h2 className="text-[clamp(2.5rem,6.5vw,6rem)] font-black uppercase leading-[0.95] tracking-[-0.05em]">Performance<br />Meets Everyday Life.</h2>
            <p className="mx-auto mt-8 max-w-2xl text-sm leading-8 md:text-base">KIEN is being built as a long-term performance and lifestyle brand. We started with bags because that&apos;s where we saw the biggest gap between what exists and what people actually need. But this is just the beginning.</p>
            <div className="mx-auto mt-12 flex items-center justify-center gap-3"><span className="h-px w-10 bg-[#806438]" /><p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#806438]">Built For Performance</p><span className="h-px w-10 bg-[#806438]" /></div>
          </motion.div>
        </div>
      </section>
    </main>
  );
}
