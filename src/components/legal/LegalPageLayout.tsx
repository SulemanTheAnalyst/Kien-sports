import type { ReactNode } from 'react';
import './LegalPage.css';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface LegalSection {
  id: string;
  title: string;
  icon: LucideIcon;
  content: ReactNode;
}

interface LegalPageLayoutProps {
  title: string;
  description: string;
  agreementTitle: string;
  agreementText: ReactNode;
  sections: LegalSection[];
  updated: string;
}

export function LegalPageLayout({
  title,
  description,
  agreementTitle,
  agreementText,
  sections,
  updated,
}: LegalPageLayoutProps) {
  return (
    <main className="kien-legal-page">
      <section className="kien-legal-hero">
        <div className="kien-legal-hero-mark" aria-hidden="true">K</div>
        <div className="kien-legal-shell kien-legal-hero-inner">
          <nav className="kien-legal-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link><span>›</span><span>{title}</span>
          </nav>
          <p className="kien-legal-eyebrow">KIEN / LEGAL</p>
          <h1>{title}</h1>
          <p className="kien-legal-hero-description">{description}</p>
        </div>
      </section>

      <section className="kien-legal-content">
        <div className="kien-legal-shell kien-legal-layout">
          <aside className="kien-legal-sidebar" aria-label="Page contents">
            <p>On this page</p>
            <nav>
              <a className="kien-legal-overview-link" href="#overview">Overview</a>
              {sections.map((section, index) => (
                <a key={section.id} href={`#${section.id}`}>
                  {section.title.replace(/^\d+\.\s*/, '')}
                </a>
              ))}
            </nav>
          </aside>

          <div className="kien-legal-article">
            <div className="kien-legal-commitment" id="overview">
              <span className="kien-legal-commitment-icon"><ShieldCheck size={34} strokeWidth={1.6} /></span>
              <div>
                <h2>{agreementTitle}</h2>
                <p>{agreementText}</p>
              </div>
            </div>

            <div className="kien-legal-sections">
              {sections.map(({ id, title: sectionTitle, icon: Icon, content }) => (
                <section className="kien-legal-section" id={id} key={id}>
                  <span className="kien-legal-section-icon"><Icon size={23} strokeWidth={1.7} /></span>
                  <div className="kien-legal-section-copy">
                    <h2>{sectionTitle}</h2>
                    <div>{content}</div>
                  </div>
                  <a className="kien-legal-backtop" href="#overview" aria-label="Back to overview"><ArrowUpRight size={15} /></a>
                </section>
              ))}
            </div>
            <p className="kien-legal-updated">Last updated: {updated}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
