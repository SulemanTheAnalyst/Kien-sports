import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/layout/CartDrawer';
import { HomePage } from './pages/HomePage';
import { SportPage } from './pages/SportPage';
import { LifestylePage } from './pages/LifestylePage';
import { AboutPage } from './pages/AboutPage';
import { useAuth } from './context/AuthContext';

// Route-level code splitting: the product detail page, checkout, account,
// wishlist and the admin studio are loaded on demand. The customer's first
// visit (homepage / catalog) no longer downloads the checkout, account and
// admin code, which measurably shrinks the initial JS bundle on slow
// mobile connections.
const ProductPage = lazy(() => import('./pages/ProductPage').then(m => ({ default: m.ProductPage })));
const NewFeaturedPage = lazy(() => import('./pages/NewFeaturedPage').then(m => ({ default: m.NewFeaturedPage })));
const FAQPage = lazy(() => import('./pages/FAQPage').then(m => ({ default: m.FAQPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then(m => ({ default: m.TermsPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then(m => ({ default: m.PrivacyPage })));
const ConnectPage = lazy(() => import('./pages/ConnectPage').then(m => ({ default: m.ConnectPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then(m => ({ default: m.AccountPage })));
const WishlistPage = lazy(() => import('./pages/WishlistPage').then(m => ({ default: m.WishlistPage })));
const ShippingPage = lazy(() => import('./pages/ShippingPage').then(m => ({ default: m.ShippingPage })));
const ReturnsPage = lazy(() => import('./pages/ReturnsPage').then(m => ({ default: m.ReturnsPage })));
const SizeGuidePage = lazy(() => import('./pages/SizeGuidePage').then(m => ({ default: m.SizeGuidePage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then(m => ({ default: m.ContactPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage').then(m => ({ default: m.CheckoutPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const AdminApp = lazy(() => import('./admin/AdminApp'));

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Minimal, layout-stable fallback while a lazily loaded page downloads. */
function PageFallback() {
  return <div className="min-h-[60vh]" aria-hidden="true" />;
}

function CustomerSite() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const hideMobileAuthFooter = pathname === '/account' && !user;

  return (
    <div className="customer-site min-h-screen flex flex-col">
      <Header />
      <div className="flex-1">
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/sport" element={<SportPage />} />
            <Route path="/sport/:subcategory" element={<SportPage />} />
            <Route path="/lifestyle" element={<LifestylePage />} />
            <Route path="/lifestyle/:subcategory" element={<LifestylePage />} />
            <Route path="/products/:slug" element={<ProductPage />} />
            <Route path="/new" element={<NewFeaturedPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/faqs" element={<FAQPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/connect" element={<ConnectPage />} />
            <Route path="/account/forgot" element={<ForgotPasswordPage />} />
            <Route path="/account/reset" element={<ResetPasswordPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/shipping" element={<ShippingPage />} />
            <Route path="/returns" element={<ReturnsPage />} />
            <Route path="/size-guide" element={<SizeGuidePage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </div>
      <div className={hideMobileAuthFooter ? 'mobile-auth-footer-hidden' : undefined}>
        <Footer />
      </div>
      <CartDrawer />
    </div>
  );
}

function AppContent() {
  const { pathname, search } = useLocation();
  // Legacy redirect: the admin panel moved from /admin to /studio. Old URLs
  // (path and query string preserved) are forwarded to their equivalents.
  // The studio routes keep their own access control, so protected pages
  // remain protected after the redirect - this is a URL change only, not a
  // security mechanism.
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <Navigate to={'/studio' + (pathname.slice('/admin'.length) || '') + search} replace />;
  }
  // The studio (admin) panel is a separate experience: no customer
  // header/footer, its own navigation and its own access control.
  if (pathname === '/studio' || pathname.startsWith('/studio/')) {
    return (
      <Suspense fallback={<PageFallback />}>
        <div className="admin-site">
          <AdminApp />
        </div>
      </Suspense>
    );
  }
  return <CustomerSite />;
}

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AuthProvider>
          <CartProvider>
            <ScrollToTop />
            <AppContent />
          </CartProvider>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
