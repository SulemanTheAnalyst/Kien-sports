import {
  Info, Laptop, UserRound, CreditCard, Truck, RefreshCw,
  Package, Shield, Ban, Scale, FilePenLine, Gavel, Mail
} from 'lucide-react';
import { LegalPageLayout, type LegalSection } from '../components/legal/LegalPageLayout';

const sections: LegalSection[] = [
  {
    id: 'terms-overview',
    title: '1. Overview',
    icon: Info,
    content: <p>These Terms of Service (“Terms”) govern your use of the KIEN website, our products, services, and any related communication with us.</p>,
  },
  {
    id: 'use-of-website',
    title: '2. Use of Our Website',
    icon: Laptop,
    content: <p>You agree to use our website only for lawful purposes and in accordance with these Terms. You must not misuse, disrupt, or attempt to gain unauthorized access to our systems.</p>,
  },
  {
    id: 'account-registration',
    title: '3. Account & Registration',
    icon: UserRound,
    content: <p>You may create an account to place orders, track purchases, and manage your information. You are responsible for keeping your account credentials secure.</p>,
  },
  {
    id: 'orders-payments',
    title: '4. Orders & Payments',
    icon: CreditCard,
    content: <p>When you place an order, you represent that the information provided is accurate and complete. We reserve the right to refuse or cancel an order for reasons including product availability, pricing errors, or suspected fraud. Available payment methods and any applicable payment terms are shown during checkout.</p>,
  },
  {
    id: 'shipping-delivery',
    title: '5. Shipping & Delivery',
    icon: Truck,
    content: <p>Shipping times are estimates and are not guaranteed. Delivery is handled through our logistics partners. KIEN is not responsible for delays caused by carriers or other factors beyond our reasonable control. For more information, please review our <a href="/shipping">Shipping Policy</a>.</p>,
  },
  {
    id: 'returns-refunds',
    title: '6. Returns & Refunds',
    icon: RefreshCw,
    content: <p>Returns and refunds are governed by our <a href="/returns">Returns Policy</a>. Please review that policy for eligibility, timelines, product-condition requirements, and refund processing details.</p>,
  },
  {
    id: 'product-information',
    title: '7. Product Information',
    icon: Package,
    content: <p>We make reasonable efforts to display product descriptions, images, colours, and specifications accurately. Actual colours may vary depending on your screen settings and lighting. Product availability may change without notice.</p>,
  },
  {
    id: 'intellectual-property',
    title: '8. Intellectual Property',
    icon: Shield,
    content: <p>All content on this website, including text, graphics, logos, images, and software, is the property of KIEN Sports Private Limited and is protected by applicable intellectual property laws. You may not reproduce, distribute, or create derivative works without our express written permission.</p>,
  },
  {
    id: 'prohibited-activities',
    title: '9. Prohibited Activities',
    icon: Ban,
    content: <p>You agree not to engage in activities such as fraud, misuse of our content, unauthorized resale, interference with website operation, or any action that may harm KIEN or other users.</p>,
  },
  {
    id: 'limitation-of-liability',
    title: '10. Limitation of Liability',
    icon: Scale,
    content: <p>To the maximum extent permitted by applicable law, KIEN Sports Private Limited shall not be liable for indirect, incidental, special, consequential, or punitive damages arising from your use of our website or products. Nothing in these Terms excludes liability that cannot legally be excluded.</p>,
  },
  {
    id: 'changes-to-terms',
    title: '11. Changes to Terms',
    icon: FilePenLine,
    content: <p>We may update these Terms from time to time. Any changes will be posted on this page with the revised date. Continued use of the website after changes are posted constitutes acceptance of the updated Terms.</p>,
  },
  {
    id: 'governing-law',
    title: '12. Governing Law',
    icon: Gavel,
    content: <p>These Terms of Service are governed by the laws of India. Any disputes will be handled by the courts having jurisdiction under applicable law.</p>,
  },
  {
    id: 'contact-us',
    title: '13. Contact Us',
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

export function TermsPage() {
  return (
    <LegalPageLayout
      title="Terms & Conditions"
      description="Please read these terms carefully before using our website or placing an order."
      agreementTitle="Agreement to Terms"
      agreementText={<>By accessing or using our website or placing an order, you agree to these Terms &amp; Conditions and our <a href="/privacy">Privacy Policy</a>.</>}
      sections={sections}
      updated="January 2026"
    />
  );
}
