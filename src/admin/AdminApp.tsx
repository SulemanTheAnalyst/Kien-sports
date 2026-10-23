import React from 'react';
import { NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminProductsPage } from './pages/AdminProductsPage';
import { AdminProductEditPage } from './pages/AdminProductEditPage';
import { AdminInventoryPage } from './pages/AdminInventoryPage';
import { AdminOrdersPage } from './pages/AdminOrdersPage';
import { AdminOrderDetailPage } from './pages/AdminOrderDetailPage';
import { AdminCustomersPage } from './pages/AdminCustomersPage';
import { AdminPaymentsPage } from './pages/AdminPaymentsPage';
import { AdminShippingPage } from './pages/AdminShippingPage';
import { AdminReturnsPage } from './pages/AdminReturnsPage';
import { AdminReviewsPage } from './pages/AdminReviewsPage';
import { AdminContactPage } from './pages/AdminContactPage';
import { AdminNewsletterPage } from './pages/AdminNewsletterPage';
import { AdminReportsPage } from './pages/AdminReportsPage';
import { AdminAuditLogsPage } from './pages/AdminAuditLogsPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { AdminCouponsPage } from './pages/AdminCouponsPage';

/**
 * KIEN Sports admin panel (/studio).
 *
 * The ADMIN role check below is a UX guard only. Every administrative
 * operation is authorized independently by the backend via requireRole
 * ('ADMIN'); a CUSTOMER session can never obtain admin data even if this
 * guard were bypassed.
 */

const NAV = [
  { to: '/studio', label: 'Dashboard', end: true },
  { to: '/studio/products', label: 'Products' },
  { to: '/studio/inventory', label: 'Inventory' },
  { to: '/studio/coupons', label: 'Coupons' },
  { to: '/studio/orders', label: 'Orders' },
  { to: '/studio/customers', label: 'Customers' },
  { to: '/studio/payments', label: 'Payments' },
  { to: '/studio/shipping', label: 'Shipping' },
  { to: '/studio/returns', label: 'Returns & Refunds' },
  { to: '/studio/reviews', label: 'Reviews' },
  { to: '/studio/contact', label: 'Contact Messages' },
  { to: '/studio/newsletter', label: 'Newsletter' },
  { to: '/studio/reports', label: 'Reports' },
  { to: '/studio/audit-logs', label: 'Audit Logs' },
  { to: '/studio/settings', label: 'Settings' },
];

function Forbidden() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = React.useState(false);

  // Offer a direct path back to the admin sign-in page: the current session
  // (typically a customer account) cannot access the admin panel, and the
  // server re-verifies the ADMIN role on every request regardless.
  const signInAsAdmin = async () => {
    setBusy(true);
    try {
      await logout();
    } catch {
      // AuthContext clears local state even if the server call fails.
    }
    navigate('/studio/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 p-6">
      <div className="max-w-md text-center">
        <div className="text-4xl font-bold tracking-tight text-neutral-900">403</div>
        <p className="mt-3 text-sm text-neutral-600">
          {user ? 'You are signed in as ' + user.email + ', which does not have administrator access.' : 'This account does not have administrator access.'}{' '}
          Admin permissions are verified again by the server for every request.
        </p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void signInAsAdmin()}
            className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {busy ? 'Signing out…' : 'Sign out and sign in as administrator'}
          </button>
          <a href="/" className="text-xs font-medium text-neutral-500 underline hover:text-neutral-700">
            Back to KIEN Sports
          </a>
        </div>
      </div>
    </div>
  );
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, initializing } = useAuth();
  const location = useLocation();
  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <Spinner />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/studio/login" state={{ from: location.pathname }} replace />;
  }
  if (!user.roles.includes('ADMIN')) {
    return <Forbidden />;
  }
  return <>{children}</>;
}

function AdminLayout() {
  const { user, logout } = useAuth();
  const [navOpen, setNavOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen bg-neutral-50">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 transform bg-neutral-950 text-neutral-300 transition-transform lg:static lg:translate-x-0 ${
          navOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center border-b border-neutral-800 px-6">
          <span className="text-lg font-bold tracking-[0.25em] text-white">KIEN</span>
          <span className="ml-2 text-[10px] font-semibold uppercase tracking-widest text-neutral-500">Admin</span>
        </div>
        <nav className="flex flex-col gap-0.5 p-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setNavOpen(false)}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-neutral-800 text-white' : 'text-neutral-400 hover:bg-neutral-900 hover:text-white'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 w-full border-t border-neutral-800 p-4">
          <div className="truncate text-xs text-neutral-500">{user?.email}</div>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-2 w-full rounded-md border border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-300 hover:bg-neutral-900"
          >
            Sign out
          </button>
        </div>
      </aside>
      {navOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setNavOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-neutral-200 bg-white px-4 sm:px-6">
          <button
            type="button"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm lg:hidden"
            onClick={() => setNavOpen((v) => !v)}
          >
            Menu
          </button>
          <div className="hidden text-xs font-medium uppercase tracking-widest text-neutral-400 lg:block">
            KIEN Sports Operations
          </div>
          <div className="text-sm font-medium text-neutral-700">
            {user?.firstName} {user?.lastName}
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function AdminApp() {
  return (
    <Routes>
      <Route path="/studio/login" element={<AdminLoginPage />} />
      <Route
        path="/studio"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="products/new" element={<AdminProductEditPage />} />
        <Route path="products/:productId" element={<AdminProductEditPage />} />
        <Route path="inventory" element={<AdminInventoryPage />} />
        <Route path="coupons" element={<AdminCouponsPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="orders/:orderNumber" element={<AdminOrderDetailPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="payments" element={<AdminPaymentsPage />} />
        <Route path="shipping" element={<AdminShippingPage />} />
        <Route path="returns" element={<AdminReturnsPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="contact" element={<AdminContactPage />} />
        <Route path="newsletter" element={<AdminNewsletterPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="audit-logs" element={<AdminAuditLogsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/studio" replace />} />
    </Routes>
  );
}
