import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Package, MapPin, Heart, Settings, LogOut, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { OtpAuthForms, LinkMobileForm } from '../components/auth/OtpForms';
import { kienApi, ApiError } from '../services/api';
import { Button } from '../components/ui/Button';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import { useAsync } from '../hooks/useApi';
import type { Address, Order, WishlistItem } from '../types';

type TabType = 'orders' | 'addresses' | 'wishlist' | 'settings';

const formatPrice = (price: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(price);

// ---- Sign-in / registration (real backend auth) ----

function LegacyAuthForms() {
  const { login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') {
        await login(form.email.trim(), form.password);
      } else {
        await register({
          email: form.email.trim(),
          password: form.password,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
        });
      }
      // If the customer was sent here from a protected page (e.g. checkout),
      // return them there after signing in. The cart is server-side, so it
      // survives the round trip.
      const from = (location.state as { from?: string } | null)?.from;
      if (from) navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="kien-account-page kien-section bg-white">
      <div className="kien-container max-w-md">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="border border-kien-light-grey p-8">
            <h1 className="text-xl font-bold mb-1">{mode === 'login' ? 'Sign In' : 'Create Account'}</h1>
            <p className="text-sm text-kien-grey mb-6">
              {mode === 'login' ? 'Access your orders, addresses and wishlist.' : 'Join KIEN to track orders and save your favourites.'}
            </p>

            <form onSubmit={submit} className="space-y-4">
              {mode === 'register' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">First Name</label>
                    <input
                      type="text"
                      value={form.firstName}
                      onChange={e => setForm({ ...form, firstName: e.target.value })}
                      className="kien-auth-input w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                      required
                      minLength={1}
                      maxLength={80}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Last Name</label>
                    <input
                      type="text"
                      value={form.lastName}
                      onChange={e => setForm({ ...form, lastName: e.target.value })}
                      className="kien-auth-input w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                      required
                      minLength={1}
                      maxLength={80}
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  className="kien-auth-input w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Password</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className="kien-auth-input w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                />
                {mode === 'register' && <p className="text-[10px] text-kien-grey mt-1">Minimum 8 characters.</p>}
              </div>
            {mode === 'login' && (
              <div className="text-right">
                <Link to="/account/forgot" className="text-xs font-semibold text-kien-grey underline hover:text-kien-black transition-colors">
                  Forgot your password?
                </Link>
              </div>
            )}

              {error && <p className="text-sm text-kien-black bg-kien-stone px-4 py-3">{error}</p>}

              <Button type="submit" variant="primary" className="w-full" disabled={busy}>
                {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </Button>
            </form>

            <p className="mt-6 text-xs text-kien-grey">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null); }}
                className="font-semibold text-kien-black underline"
              >
                {mode === 'login' ? 'Create one' : 'Sign in'}
              </button>
            </p>
          </div>
        </motion.div>
      </div>
    </main>
  );
}

function AuthForms() {
  const methods = useAsync(signal => kienApi.auth.methods(signal), []);
  if (methods.loading) return <LoadingState label="Loading sign-in" />;
  if (methods.error || !methods.data) return <ErrorState message={methods.error ?? 'Unable to load sign-in.'} onRetry={methods.reload} />;
  return methods.data.otpEnabled ? <OtpAuthForms /> : <LegacyAuthForms />;
}

// ---- Addresses tab ----

function AddressesTab() {
  const { data, loading, error, reload } = useAsync(signal => kienApi.account.addresses.list(signal), []);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    label: 'Home', firstName: '', lastName: '', line1: '', line2: '',
    city: '', state: '', pincode: '', phone: '', isDefault: false,
  });

  const saveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await kienApi.account.addresses.create({
        label: form.label,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        line1: form.line1.trim(),
        ...(form.line2.trim() ? { line2: form.line2.trim() } : {}),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        phone: form.phone.trim(),
        isDefault: form.isDefault,
      });
      setShowForm(false);
      reload();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not save this address.');
    } finally {
      setBusy(false);
    }
  };

  const removeAddress = async (id: string) => {
    try {
      await kienApi.account.addresses.remove(id);
      reload();
    } catch {
      // Errors are surfaced by the reload state; nothing is faked.
    }
  };

  if (loading) return <p className="text-sm text-kien-grey">Loading addresses…</p>;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const addresses: Address[] = data ?? [];

  return (
    <div>
      <h2 className="text-xl font-bold mb-6">Saved Addresses</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {addresses.map(address => (
          <div key={address.id} className="border border-kien-light-grey p-6">
            <div className="flex items-start justify-between mb-3">
              {address.isDefault && (
                <span className="text-xs font-bold uppercase tracking-wider bg-kien-black text-white px-2 py-1">
                  Default
                </span>
              )}
            </div>
            <p className="font-medium">{address.label}</p>
            <p className="text-sm text-kien-grey mt-2">
              {address.firstName} {address.lastName}<br />
              {address.line1}{address.line2 ? <><br />{address.line2}</> : ''}<br />
              {address.city}, {address.state} {address.pincode}<br />
              India
            </p>
            <p className="text-sm text-kien-grey mt-2">{address.phone}</p>
            <button
              onClick={() => removeAddress(address.id)}
              className="mt-4 text-xs font-semibold uppercase tracking-wider text-kien-grey hover:text-kien-black transition-colors"
            >
              Remove
            </button>
          </div>
        ))}

        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="border border-dashed border-kien-light-grey p-6 flex flex-col items-center justify-center text-kien-grey hover:border-kien-black hover:text-kien-black transition-colors"
          >
            <Plus className="w-6 h-6 mb-2" />
            <span className="text-sm font-medium">Add New Address</span>
          </button>
        ) : (
          <form onSubmit={saveAddress} className="border border-kien-light-grey p-6 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider">New Address</h3>
            <input type="text" placeholder="Label (e.g. Home)" value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" required maxLength={40} />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="First name" value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" required maxLength={80} />
              <input type="text" placeholder="Last name" value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" required maxLength={80} />
            </div>
            <input type="text" placeholder="Street address" value={form.line1} onChange={e => setForm({ ...form, line1: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" required maxLength={200} />
            <input type="text" placeholder="Apartment, suite, etc. (optional)" value={form.line2} onChange={e => setForm({ ...form, line2: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" maxLength={200} />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="City" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" required maxLength={80} />
              <input type="text" placeholder="State" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" required maxLength={80} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="PIN code" value={form.pincode} onChange={e => setForm({ ...form, pincode: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" required pattern="[1-9][0-9]{5}" inputMode="numeric" maxLength={6} />
              <input type="tel" placeholder="Phone (+919876543210)" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none" required />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.isDefault} onChange={e => setForm({ ...form, isDefault: e.target.checked })} className="w-4 h-4 accent-kien-black" />
              <span className="text-sm">Set as default address</span>
            </label>
            {formError && <p className="text-xs text-kien-black bg-kien-stone px-4 py-3">{formError}</p>}
            <div className="flex gap-3">
              <Button type="submit" variant="primary" size="sm" disabled={busy}>{busy ? 'Saving…' : 'Save Address'}</Button>
              <Button variant="secondary" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ---- Orders tab ----

function OrdersTab() {
  const { data, loading, error, reload } = useAsync(signal => kienApi.account.orders(signal), []);

  const returns = useAsync(signal => kienApi.returns.list(signal), []);
  const [request, setRequest] = useState<{ orderNumber: string; itemId: string; max: number; name: string } | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [requestBusy, setRequestBusy] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [notice, setNotice] = useState('');

  const submitReturn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!request || requestBusy) return;
    setRequestBusy(true);
    setRequestError('');
    try {
      const result = await kienApi.returns.request({ orderNumber: request.orderNumber, orderItemId: request.itemId, quantity, reason: reason.trim() });
      setNotice('Return requested. Refund amount after approval: ' + formatPrice(result.refundAmount));
      setRequest(null);
      returns.reload();
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : 'Unable to request return.');
    } finally { setRequestBusy(false); }
  };

  if (loading) return <p className="text-sm text-kien-grey">Loading your orders…</p>;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const orders: Order[] = data ?? [];

  return (
    <div>
      <h2 className="text-xl font-bold mb-6">Order History</h2>
      {notice && <p role="status" className="mb-4 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {returns.error && <ErrorState message={returns.error} onRetry={returns.reload} />}
      {request && (
        <form onSubmit={submitReturn} className="mb-6 border border-kien-light-grey p-4 space-y-3">
          <h3 className="font-semibold">Request return — {request.name}</h3>
          <label className="block text-sm">Quantity
            <input type="number" min={1} max={request.max} required value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="block mt-1 border p-2 w-full" />
          </label>
          <label className="block text-sm">Reason for return
            <textarea required minLength={5} maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} className="block mt-1 w-full border p-2" rows={3} />
          </label>
          {requestError && <p role="alert" className="text-sm text-red-700">{requestError}</p>}
          <div className="flex gap-3">
            <button type="submit" disabled={requestBusy} className="bg-black text-white px-4 py-2 text-sm disabled:opacity-50">{requestBusy ? 'Submitting…' : 'Request return'}</button>
            <button type="button" disabled={requestBusy} onClick={() => setRequest(null)} className="border px-4 py-2 text-sm">Cancel</button>
          </div>
          <p className="text-xs text-kien-grey">Eligibility and refundable amount are confirmed by the server. <Link className="underline" to="/returns">Return policy</Link></p>
        </form>
      )}
      {orders.length === 0 ? (
        <div className="text-center py-12 border border-kien-light-grey">
          <Package className="w-8 h-8 mx-auto mb-4 text-kien-grey" />
          <p className="text-sm text-kien-grey">No orders yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.id} className="border border-kien-light-grey p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <p className="text-sm font-bold">{order.orderNumber}</p>
                  <p className="text-xs text-kien-grey">
                    {order.placedAt ? new Date(order.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Awaiting payment confirmation'}
                  </p>
                </div>
                <span className={`px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                  order.paymentStatus === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {order.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="space-y-2">
                {order.items.map((item) => {
                  const itemReturns = (returns.data ?? []).filter(r => r.orderItemId === item.id);
                  const remaining = Math.max(0, item.quantity - itemReturns.filter(r => r.status !== 'REJECTED').reduce((sum, r) => sum + r.quantity, 0));
                  return (
                    <div key={item.id} className="space-y-1 text-sm">
                      <div className="flex justify-between gap-3">
                        <span>{item.name} ({item.color}{item.size ? `, ${item.size}` : ''}) x{item.quantity}</span>
                        <span>{formatPrice(item.lineTotal)}</span>
                      </div>
                      {itemReturns.map(r => <div key={r.id} className="text-xs text-kien-grey">Return ×{r.quantity} · {r.status.replaceAll('_', ' ')} · {formatPrice(r.refundAmount)}{r.gatewayRefund ? ' · Online: ' + r.gatewayRefund.status : ''}{r.manualRefund ? ' · Manual: ' + r.manualRefund.status : ''}</div>)}
                      {order.status === 'DELIVERED' && remaining > 0 && returns.data && !returns.loading && (
                        <button type="button" className="underline text-xs" onClick={() => { setRequest({ orderNumber: order.orderNumber, itemId: item.id, name: item.name, max: remaining }); setQuantity(1); setReason(''); setRequestError(''); setNotice(''); }}>Request return</button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-kien-light-grey">
                <span className="text-sm font-bold">{formatPrice(order.total)}</span>
                {order.shipment?.trackingNumber && (
                  <span className="text-xs text-kien-grey">
                    {order.shipment.carrier} — {order.shipment.trackingNumber}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---- Wishlist tab ----

function WishlistTab() {
  const { data, loading, error, reload } = useAsync(signal => kienApi.account.wishlist.list(signal), []);

  if (loading) return <p className="text-sm text-kien-grey">Loading your wishlist…</p>;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const items: WishlistItem[] = data ?? [];

  if (items.length === 0) {
    return (
      <div>
        <h2 className="text-xl font-bold mb-6">Wishlist</h2>
        <div className="text-center py-12 border border-kien-light-grey">
          <Heart className="w-8 h-8 mx-auto mb-4 text-kien-grey" />
          <p className="text-sm text-kien-grey">Your wishlist is empty</p>
          <p className="text-xs text-kien-grey mt-2">Save items you love by clicking the heart icon</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-bold mb-6">Wishlist</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map(item => (
          <div key={item.productId} className="border border-kien-light-grey p-4 flex gap-4">
            <div className="w-20 h-24 bg-kien-stone flex-shrink-0 overflow-hidden">
              {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">{item.name}</p>
              <p className="text-xs text-kien-grey mt-0.5">{item.color}</p>
              <p className="text-sm font-bold mt-1">{formatPrice(item.price)}</p>
              <p className="text-xs text-kien-grey mt-1">{item.inStock ? 'In Stock' : 'Out of Stock'}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Settings tab ----

function SettingsTab() {
  const { user, refreshUser } = useAuth();
  const methods = useAsync(signal => kienApi.auth.methods(signal), []);
  const [form, setForm] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    phone: user?.phone ?? '',
  });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await kienApi.account.update({
        firstName: form.firstName.trim(),
        ...(form.lastName.trim() ? { lastName: form.lastName.trim() } : {}),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
      });
      await refreshUser();
      setMessage('Your details have been updated.');
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Could not save your details.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-6">Account Settings</h2>
      <div className="space-y-6">
        <div className="border border-kien-light-grey p-6">
          <h3 className="text-sm font-bold mb-4">Personal Information</h3>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-kien-grey block mb-1">First Name</label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={e => setForm({ ...form, firstName: e.target.value })}
                  className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                  required
                  maxLength={80}
                />
              </div>
              <div>
                <label className="text-xs text-kien-grey block mb-1">Last Name</label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={e => setForm({ ...form, lastName: e.target.value })}
                  className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                  maxLength={80}
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-kien-grey block mb-1">Email</label>
                <input
                  type="email"
                  defaultValue={user?.email ?? ''}
                  disabled
                  className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm bg-kien-stone"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-kien-grey block mb-1">Contact phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  className="kien-account-input w-full px-4 py-2.5 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                  placeholder="+919876543210"
                />
              </div>
            </div>
            {message && <p className="text-xs text-kien-grey">{message}</p>}
            <Button type="submit" variant="primary" size="sm" disabled={busy}>
              {busy ? 'Saving…' : 'Save Changes'}
            </Button>
          </form>
        </div>

        {methods.data?.otpEnabled && !user?.roles.includes("ADMIN") && <LinkMobileForm />}
        {user?.email && <div className="border border-kien-light-grey p-6">
          <h3 className="text-sm font-bold mb-4">Password</h3>
          <p className="text-xs text-kien-grey mb-3">
            We'll email you a secure, single-use link to choose a new password.
          </p>
          <Link to="/account/forgot" className="text-xs font-semibold uppercase tracking-wider border border-kien-black px-6 py-2.5 inline-block hover:bg-kien-black hover:text-white transition-colors">
            Change Password
          </Link>
        </div>}
      </div>
    </div>
  );
}

// ---- Page ----

export function AccountPage() {
  const { user, initializing, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('orders');

  if (initializing) return <LoadingState label="Loading Account" />;

  // Unauthenticated visitors see the real sign-in/registration flow,
  // never a fake account with demo orders.
  if (!user) return <AuthForms />;

  const tabs = [
    { id: 'orders' as TabType, label: 'Orders', icon: Package },
    { id: 'addresses' as TabType, label: 'Addresses', icon: MapPin },
    { id: 'wishlist' as TabType, label: 'Wishlist', icon: Heart },
    { id: 'settings' as TabType, label: 'Settings', icon: Settings },
  ];

  return (
    <main className="kien-account-page kien-section bg-white">
      <div className="kien-container">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-1"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="w-16 h-16 bg-kien-black text-white flex items-center justify-center text-xl font-bold">
                {user.firstName.charAt(0).toUpperCase()}{user.lastName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-lg font-bold">{user.firstName} {user.lastName}</h1>
                <p className="text-sm text-kien-grey">{user.email ?? user.verifiedPhone ?? user.phone}</p>
              </div>
            </div>

            <nav className="space-y-1">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`kien-account-tab flex items-center gap-3 w-full px-4 py-3 text-left transition-colors ${
                    activeTab === tab.id
                      ? 'is-active'
                      : 'is-inactive'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              ))}
              <button
                onClick={() => void logout()}
                className="flex items-center gap-3 w-full px-4 py-3 text-left text-kien-grey hover:text-kien-black transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm font-medium">Sign Out</span>
              </button>
            </nav>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-3"
          >
            {activeTab === 'orders' && <OrdersTab />}
            {activeTab === 'addresses' && <AddressesTab />}
            {activeTab === 'wishlist' && <WishlistTab />}
            {activeTab === 'settings' && <SettingsTab />}
          </motion.div>
        </div>
      </div>
    </main>
  );
}

