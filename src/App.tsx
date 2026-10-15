import React from 'react';
import { BrowserRouter, Navigate, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/layout/CartDrawer';
import { HomePage } from './pages/HomePage';
import { SportPage } from './pages/SportPage';
import { LifestylePage } from './pages/LifestylePage';
import { ProductPage } from './pages/ProductPage';
import { NewFeaturedPage } from './pages/NewFeaturedPage';
import { AboutPage } from './pages/AboutPage';
import { FAQPage } from './pages/FAQPage';
import { TermsPage } from './pages/TermsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { AccountPage } from './pages/AccountPage';
import { WishlistPage } from './pages/WishlistPage';
import { ShippingPage } from './pages/ShippingPage';
import { ReturnsPage } from './pages/ReturnsPage';
import { SizeGuidePage } from './pages/SizeGuidePage';
import { ContactPage } from './pages/ContactPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import AdminApp from './admin/AdminApp';

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function CustomerSite() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1">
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
      </div>
      <Footer />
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
    return <AdminApp />;
  }
  return <CustomerSite />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <ScrollToTop />
          <AppContent />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
