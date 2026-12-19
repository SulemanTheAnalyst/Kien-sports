import {
  Database, UserRound, Settings, Share2, LockKeyhole,
  SlidersHorizontal, Cookie, RefreshCw, Mail, Archive, Baby
} from 'lucide-react';
import { LegalPageLayout, type LegalSection } from '../components/legal/LegalPageLayout';

const sections: LegalSection[] = [
  {
    id: 'information-we-collect',
    title: '1. Information We Collect',
    icon: Database,
    content: <p>We collect information you provide directly, including name, email address, shipping address, billing address, and payment information when you make a purchase. We also collect information about your browsing behavior, such as pages visited and products viewed.</p>,
  },
  {
    id: 'how-we-use-information',
    title: '2. How We Use Your Information',
    icon: Settings,
    content: <p>We use your information to process orders, communicate with you about your orders, send promotional emails (with your consent), improve our website and products, and prevent fraud. We do not sell your personal information to third parties.</p>,
  },
  {
    id: 'data-security',
    title: '3. Data Security',
    icon: LockKeyhole,
    content: <p>We implement industry-standard security measures to protect your personal information. This includes encryption, secure servers, and regular security audits. However, no method of transmission over the internet is 100% secure.</p>,
  },
  {
    id: 'cookies',
    title: '4. Cookies',
    icon: Cookie,
    content: <p>We use cookies to enhance your browsing experience, analyze website traffic, and personalize content. You can control cookie settings through your browser preferences. Disabling cookies may affect website functionality.</p>,
  },
  {
    id: 'third-party-services',
    title: '5. Third-Party Services',
    icon: Share2,
    content: <p>We may share your information with trusted third-party service providers who assist us in operating our website, processing payments, and delivering orders. These providers are contractually obligated to protect your information.</p>,
  },
  {
    id: 'your-rights',
    title: '6. Your Rights',
    icon: SlidersHorizontal,
    content: <p>You have the right to access, correct, or delete your personal information. You may also opt out of marketing communications at any time. To exercise these rights, please contact us using the details in the Contact Us section below.</p>,
  },
  {
    id: 'data-retention',
    title: '7. Data Retention',
    icon: Archive,
    content: <p>We retain your personal information for as long as necessary to fulfill the purposes outlined in this policy, unless a longer retention period is required by law. Order information is retained for 7 years for accounting and legal purposes.</p>,
  },
  {
    id: 'childrens-privacy',
    title: "8. Children's Privacy",
    icon: Baby,
    content: <p>Our website is not intended for children under 18 years of age. We do not knowingly collect personal information from children. If you believe we have collected information from a child, please contact us immediately.</p>,
  },
  {
    id: 'policy-changes',
    title: '9. Changes to This Policy',
    icon: RefreshCw,
    content: <p>We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated revision date. We encourage you to review this policy periodically.</p>,
  },
  {
    id: 'contact-us',
    title: '10. Contact Us',
    icon: Mail,
    content: (
      <div className="kien-legal-contact-details">
        <strong>KIEN Sports Private Limited</strong>
        <a href="mailto:support@kiensports.com">support@kiensports.com</a>
        <a href="tel:+917763068476">+91 7763068476</a>
        <address>Ground Floor, Baitul Amaan, House number: 4, Iqra Global School Campus Gali, Sharif Colony, Patna, Bihar - 800006, India</address>
      </div>
    ),
  },
];

export function PrivacyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      description="Your privacy matters. Learn how KIEN collects, uses and protects your information."
      agreementTitle="Our Commitment to Your Privacy"
      agreementText={<>At KIEN, your trust matters. We are committed to handling your personal information responsibly and using it to support your experience with us.</>}
      sections={sections}
      updated="January 2026"
    />
  );
}
