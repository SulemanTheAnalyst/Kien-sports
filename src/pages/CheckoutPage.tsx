import { useEffect, useRef, useState } from 'react';
import './CommercePages.css';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, CreditCard, Truck, Shield, Lock, CheckCircle2, AlertCircle, ShoppingBag, UserRound, RefreshCw, Headphones } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { kienApi, ApiError } from '../services/api';
import type { CouponValidation } from '../types';

type CheckoutPhase = 'form' | 'processing' | 'confirming' | 'done' | 'failed';

interface RazorpayCheatSheet {
  key: string;
  order_id: string;
  amount?: number;
  currency?: string;
  name: string;
  handler: (response: { razorpay_payment_id: string }) => void;
  modal?: { ondismiss?: () => void };
  theme?: Record<string, string>;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheatSheet) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise(resolve => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// ---- Validation (mirrors the backend zod contract exactly) ----
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PIN_RE = /^[1-9][0-9]{5}$/;
const PHONE_RE = /^(\+91)?[6-9][0-9]{9}$/;

type FieldErrors = Record<string, string>;

const fieldLabel = (path: string): string => {
  const labels: Record<string, string> = {
    email: 'Email',
    'address.firstName': 'First name',
    'address.lastName': 'Last name',
    'address.line1': 'Street address',
    'address.line2': 'Apartment',
    'address.city': 'City',
    'address.state': 'State',
    'address.pincode': 'PIN code',
    'address.phone': 'Phone',
    paymentMethod: 'Payment method',
  };
  return labels[path] ?? path;
};

// Branded fallback thumbnail (never a broken-image icon), shared by the
// order summary. Stateless: on error the src is swapped once to this SVG.
const KIEN_FALLBACK_IMG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='100'><rect width='100%' height='100%' fill='%23EDECEA'/><text x='50%' y='52%' text-anchor='middle' fill='%238A8A8A' font-family='sans-serif' font-size='11' letter-spacing='2'>KIEN</text></svg>";

function ItemThumb({ src, alt }: { src: string | null; alt: string }) {
  return (
    <img
      src={src || KIEN_FALLBACK_IMG}
      alt={alt}
      onError={e => {
        const img = e.currentTarget;
        if (img.src !== KIEN_FALLBACK_IMG) img.src = KIEN_FALLBACK_IMG;
      }}
      className="w-full h-full object-cover"
    />
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-kien-black bg-kien-stone px-2 py-1.5 mt-1.5">
      {message}
    </p>
  );
}

const inputClass = (hasError: boolean) =>
  `w-full px-4 py-3 border text-sm focus:outline-none ${
    hasError ? 'border-kien-black bg-kien-stone/40' : 'border-kien-light-grey focus:border-kien-black'
  }`;

export function CheckoutPage() {
  const { items, subtotal, shipping, total, loading, refresh } = useCart();
  const { user, initializing } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    address: '',
    apartment: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
    paymentMethod: 'card',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<CheckoutPhase>('form');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [, setOrderStatus] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  // True when the placed order is a Cash on Delivery order (confirmed
  // without an online payment; cash is collected on delivery).
  const [codOrder, setCodOrder] = useState(false);
  // ---- Coupon (server-authoritative; the browser only ever sends the code) ----
  const [coupon, setCoupon] = useState<CouponValidation | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const pollRef = useRef<number | null>(null);
  // Duplicate-submit guard: exactly one order per customer intent, even with
  // rapid double clicks (the backend also enforces stock/price integrity).
  const submittingRef = useRef(false);

  useEffect(() => {
    if (user?.email) {
      setFormData(prev => (prev.email ? prev : { ...prev, email: user.email }));
      setFormData(prev => ({
        ...prev,
        firstName: prev.firstName || user.firstName || '',
        lastName: prev.lastName || user.lastName || '',
      }));
    }
  }, [user]);

  // Orders require a verified customer session (enforced on the backend).
  // Unauthenticated visitors are sent to sign in and returned to checkout
  // afterwards; the cart lives server-side in an httpOnly cookie, so it is
  // preserved across the redirect.
  useEffect(() => {
    if (!initializing && !user) {
      navigate('/account', { state: { from: '/checkout' } });
    }
  }, [initializing, user, navigate]);

  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  // Warm the Razorpay checkout script as soon as the customer reaches the
  // payment step, so clicking "Pay" opens the window immediately instead of
  // waiting for the script to download (several seconds on slow mobile
  // connections). loadRazorpayScript is idempotent: the later call at submit
  // time resolves instantly when the script is already present.
  useEffect(() => {
    if (step === 3) void loadRazorpayScript();
  }, [step]);

  // ---- Coupon: apply / remove / revalidate on cart changes ----
  // The backend is the only authority on the discount and totals; this UI
  // merely displays what POST /coupons/validate computes against the real
  // server-side cart. When the bag changes, the coupon is revalidated and
  // removed with a message if it no longer applies.
  const cartSignature = items.map(i => `${i.id}:${i.quantity}`).join(',');

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || couponBusy) return;
    setCouponBusy(true);
    setCouponError(null);
    try {
      const validation = await kienApi.coupons.validate(code);
      setCoupon(validation);
      setCouponInput('');
    } catch (err) {
      setCoupon(null);
      setCouponError(err instanceof ApiError ? err.message : 'That coupon could not be applied.');
    } finally {
      setCouponBusy(false);
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    setCouponError(null);
  };

  useEffect(() => {
    if (!coupon || loading || items.length === 0) return;
    let cancelled = false;
    kienApi.coupons.validate(coupon.coupon.code)
      .then((v) => { if (!cancelled) setCoupon(v); })
      .catch(() => {
        if (cancelled) return;
        setCoupon(null);
        setCouponError('Your coupon no longer applies to the current bag.');
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartSignature, loading]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const focusFirstError = (ids: string[]) => {
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) {
        el.focus();
        el.scrollIntoView({ block: 'center' });
        return;
      }
    }
  };

  const validateStep1 = (): boolean => {
    const errors: FieldErrors = {};
    const email = formData.email.trim();
    if (!email) errors.email = 'Email is required.';
    else if (!EMAIL_RE.test(email) || email.length > 254) errors.email = 'Enter a valid email address.';
    const firstName = formData.firstName.trim();
    if (!firstName) errors.firstName = 'First name is required.';
    else if (firstName.length > 80) errors.firstName = 'First name must be 80 characters or fewer.';
    const lastName = formData.lastName.trim();
    if (!lastName) errors.lastName = 'Last name is required.';
    else if (lastName.length > 80) errors.lastName = 'Last name must be 80 characters or fewer.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstError(['checkout-email', 'checkout-firstName', 'checkout-lastName']);
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    const errors: FieldErrors = {};
    const address = formData.address.trim();
    if (!address) errors.address = 'Street address is required.';
    else if (address.length < 3 || address.length > 200) errors.address = 'Enter your full street address.';
    const city = formData.city.trim();
    if (!city) errors.city = 'City is required.';
    else if (city.length < 2 || city.length > 80) errors.city = 'Enter a valid city.';
    const state = formData.state.trim();
    if (!state) errors.state = 'State is required.';
    else if (state.length < 2 || state.length > 80) errors.state = 'Enter a valid state.';
    const pincode = formData.pincode.trim();
    if (!pincode) errors.pincode = 'PIN code is required.';
    else if (!PIN_RE.test(pincode)) errors.pincode = 'Enter a valid 6-digit Indian PIN code.';
    const phone = formData.phone.trim();
    if (!phone) errors.phone = 'Phone number is required.';
    else if (!PHONE_RE.test(phone)) errors.phone = 'Enter a valid Indian mobile number, e.g. 9876543210.';
    if (formData.apartment.trim().length > 200) errors.apartment = 'Apartment must be 200 characters or fewer.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      focusFirstError([
        'checkout-address', 'checkout-apartment', 'checkout-city', 'checkout-state', 'checkout-pincode', 'checkout-phone',
      ]);
      return false;
    }
    return true;
  };

  // The ONLY source of "payment succeeded" is the backend's order status
  // (set exclusively by the verified provider webhook). We poll it after
  // the provider flow completes; we never mark an order paid from the browser.
  const pollOrderStatus = (orderNum: string, onSettled: () => void) => {
    setPhase('confirming');
    let attempts = 0;
    pollRef.current = window.setInterval(async () => {
      attempts += 1;
      try {
        const status = await kienApi.orders.status(orderNum);
        setOrderStatus(status.status);
        setPaymentStatus(status.paymentStatus);
        if (status.paymentStatus === 'PAID' || attempts >= 10) {
          if (pollRef.current) window.clearInterval(pollRef.current);
          onSettled();
        }
      } catch {
        if (attempts >= 10) {
          if (pollRef.current) window.clearInterval(pollRef.current);
          onSettled();
        }
      }
    }, 3000);
  };

  const submitOrder = async () => {
    if (submittingRef.current || phase === 'processing' || phase === 'confirming') return;
    // Frontend pre-checks must pass before anything is sent. The backend
    // re-validates everything; these just keep the customer on the right step.
    setFieldErrors({});
    if (!validateStep1()) {
      setStep(1);
      setSubmitError('Please complete your contact information before placing the order.');
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      setSubmitError('Please complete your shipping address before placing the order.');
      return;
    }
    submittingRef.current = true;
    setSubmitError(null);
    setPhase('processing');

    const paymentMethod =
      formData.paymentMethod === 'upi' ? 'UPI' : formData.paymentMethod === 'cod' ? 'COD' : 'CARD';

    let response;
    try {
      response = await kienApi.orders.create({
        email: formData.email.trim(),
        address: {
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          line1: formData.address.trim(),
          ...(formData.apartment.trim() ? { line2: formData.apartment.trim() } : {}),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          phone: formData.phone.trim(),
        },
        paymentMethod,
        // The backend re-validates the coupon transactionally and computes
        // every amount itself; only the code travels from the browser.
        ...(coupon ? { couponCode: coupon.coupon.code } : {}),
      });
    } catch (err) {
      submittingRef.current = false;
      setPhase('form');
      if (err instanceof ApiError) {
        if (err.code === 'CART_INVALID' && Array.isArray(err.details)) {
          const problems = err.details as { sku: string; requested: number; available: number }[];
          setSubmitError(
            'Some items in your bag are no longer available: ' +
              problems.map(p => `${p.sku} (only ${p.available} left)`).join(', ') +
              '. Please update your bag and try again.'
          );
        } else if (err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
          // Surface the backend's per-field reasons instead of a generic message.
          const details = err.details as { path: string; message: string }[];
          setSubmitError(
            'Please check your details: ' +
            details.map(d => `${fieldLabel(d.path)} — ${d.message}`).join(' ')
          );
        } else {
          setSubmitError(err.message);
        }
        void refresh();
      } else {
        setSubmitError('We could not place your order. Please try again.');
      }
      return;
    }

    const { order, payment } = response;
    setOrderNumber(order.orderNumber);

    // ---- Provider flows ----
    if (payment.provider === 'cod' || payment.method === 'COD') {
      // COD is confirmed operationally, not by a gateway: the order is valid
      // as soon as the backend accepts it (CONFIRMED / COD_PENDING).
      setOrderStatus(order.status);
      setPaymentStatus(order.paymentStatus);
      setCodOrder(true);
      setPhase('done');
      void refresh();
      return;
    }

    if (payment.provider === 'razorpay') {
      const payload = payment.checkoutPayload as {
        keyId?: string;
        orderId?: string;
        amount?: number;
        currency?: string;
      };
      const loaded = await loadRazorpayScript();
      if (!loaded || !payload.keyId || !payload.orderId) {
        setPhase('failed');
        setSubmitError('The payment window could not be opened. Your order has been created and is awaiting payment.');
        return;
      }
      const RazorpayCtor = window.Razorpay;
      if (!RazorpayCtor) {
        setPhase('failed');
        setSubmitError('The payment window could not be opened. Your order has been created and is awaiting payment.');
        return;
      }
      const rzp = new RazorpayCtor({
        key: payload.keyId, // public key id only; no secrets reach the browser
        order_id: payload.orderId,
        amount: payload.amount ?? 0,
        currency: payload.currency ?? 'INR',
        name: 'KIEN Sports',
        handler: () => {
          // Razorpay's client callback is NOT payment confirmation.
          // Confirmation comes from the server-side verified webhook;
          // here we only poll the authoritative order status.
          pollOrderStatus(order.orderNumber, () => setPhase('done'));
        },
        modal: {
          ondismiss: () => {
            setPhase('failed');
            setSubmitError('Payment was cancelled. Your order has been created and is awaiting payment.');
            void refresh();
          },
        },
      });
      rzp.open();
      return;
    }

    // Mock/sandbox provider: the order exists, payment is pending. There is no
    // real gateway in this mode; we poll until an external sandbox/webhook
    // confirms the payment. No fake success is ever shown.
    pollOrderStatus(order.orderNumber, () => setPhase('done'));
  };

  // ---- Authentication gate ----
  if (initializing) {
    return (
      <main className="checkout-page kien-commerce-checkout kien-checkout-redesign bg-kien-stone min-h-screen py-8">
        <div className="kien-container">
          <div className="bg-white p-8 text-center max-w-md mx-auto">
            <p className="text-sm text-kien-grey">Loading checkout…</p>
          </div>
        </div>
      </main>
    );
  }

  // ---- Empty cart ----
  if (!loading && items.length === 0 && phase === 'form') {
    return (
      <main className="checkout-page kien-commerce-checkout kien-checkout-redesign bg-kien-stone min-h-screen py-8">
        <div className="kien-container">
          <div className="bg-white p-8 text-center max-w-md mx-auto">
            <h1 className="text-lg font-bold mb-2">Your bag is empty</h1>
            <p className="text-sm text-kien-grey mb-6">Add products to your bag before checking out.</p>
            <Link to="/sport">
              <Button variant="primary">Continue Shopping</Button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // ---- Confirmation views ----
  if (phase === 'done') {
    const paid = paymentStatus === 'PAID' || codOrder;
    const message = codOrder
      ? 'Your COD order has been placed. The ₹200 advance is paid online, and the remaining balance is payable to the delivery agent when your order arrives.'
      : paid
        ? 'Your payment has been verified. Thank you for shopping with KIEN.'
        : 'Your order has been received. You will get an email once the payment is confirmed.';
    return (
      <main className="checkout-page kien-commerce-checkout kien-checkout-redesign bg-kien-stone min-h-screen py-8">
        <div className="kien-container">
          <div className="bg-white p-8 max-w-lg mx-auto text-center">
            <CheckCircle2 className={`w-12 h-12 mx-auto mb-4 ${paid ? 'text-green-600' : 'text-kien-grey'}`} />
            <h1 className="text-xl font-bold mb-2">
              {paid ? 'Order Confirmed' : 'Order Placed'}
            </h1>
            <p className="text-sm text-kien-grey mb-1">
              Order <span className="font-bold text-kien-black">{orderNumber}</span>
            </p>
            <p className="text-sm text-kien-grey mb-6">{message}</p>
            <div className="flex flex-wrap gap-4 justify-center">
              {user ? (
                <Link to="/account">
                  <Button variant="primary">View My Orders</Button>
                </Link>
              ) : null}
              <Link to="/">
                <Button variant="secondary">Back to Home</Button>
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (phase === 'failed') {
    return (
      <main className="checkout-page kien-commerce-checkout kien-checkout-redesign bg-kien-stone min-h-screen py-8">
        <div className="kien-container">
          <div className="bg-white p-8 max-w-lg mx-auto text-center">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-kien-grey" />
            <h1 className="text-xl font-bold mb-2">Payment Not Completed</h1>
            <p className="text-sm text-kien-grey mb-6">{submitError}</p>
            <p className="text-xs text-kien-grey mb-6">
              {orderNumber && <>Order <span className="font-bold text-kien-black">{orderNumber}</span> is saved. </>}
              Contact support@kiensports.com if you need help completing this order.
            </p>
            <Link to="/">
              <Button variant="secondary">Back to Home</Button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page kien-commerce-checkout kien-checkout-redesign bg-kien-stone min-h-screen py-8">
      <div className="kien-container">
        <nav className="flex items-center gap-2 text-xs text-kien-grey mb-8">
          <Link to="/" className="hover:text-kien-black transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(-1)} className="hover:text-kien-black transition-colors">Bag</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-kien-black font-medium">Checkout</span>
        </nav>

        <div className="kien-checkout-shell"><header className="kien-checkout-heading"><p>KIEN / SECURE CHECKOUT</p><h1>Checkout</h1><span>Complete your order in a few simple steps.</span></header><div className="kien-checkout-layout">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="kien-checkout-form-card bg-white p-6 lg:p-8">
              <div className="kien-checkout-progress" aria-label="Checkout progress">
                {[
                  { number: 1, label: 'Contact' },
                  { number: 2, label: 'Address' },
                  { number: 3, label: 'Payment' },
                ].map((item, index) => (
                  <div className={`kien-checkout-step ${step >= item.number ? 'is-active' : ''} ${step > item.number ? 'is-complete' : ''}`} key={item.number}>
                    <div className="kien-checkout-step-marker">{step > item.number ? <CheckCircle2 size={18} /> : item.number}</div>
                    <span>{item.label}</span>
                    {index < 2 && <div className="kien-checkout-step-connector" />}
                  </div>
                ))}
              </div>

              {submitError && (
                <div className="mb-6 px-4 py-3 bg-kien-stone text-sm text-kien-black">{submitError}</div>
              )}

              {step === 1 && (
                <div>
                  <div className="kien-checkout-section-heading"><div className="kien-checkout-heading-icon"><UserRound size={27} /></div><div><span>01 / YOUR DETAILS</span><h2>Contact Information</h2><p>We’ll use this to send you order updates.</p></div></div>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="checkout-email" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Email</label>
                      <input
                        id="checkout-email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        aria-invalid={!!fieldErrors.email}
                        aria-describedby={fieldErrors.email ? 'checkout-email-error' : undefined}
                        className={inputClass(!!fieldErrors.email)}
                        placeholder="your@email.com"
                        maxLength={254}
                      />
                      <FieldError id="checkout-email-error" message={fieldErrors.email} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="checkout-firstName" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">First Name</label>
                        <input
                          id="checkout-firstName"
                          type="text"
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          aria-invalid={!!fieldErrors.firstName}
                          className={inputClass(!!fieldErrors.firstName)}
                          maxLength={80}
                        />
                        <FieldError id="checkout-firstName-error" message={fieldErrors.firstName} />
                      </div>
                      <div>
                        <label htmlFor="checkout-lastName" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Last Name</label>
                        <input
                          id="checkout-lastName"
                          type="text"
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          aria-invalid={!!fieldErrors.lastName}
                          className={inputClass(!!fieldErrors.lastName)}
                          maxLength={80}
                        />
                        <FieldError id="checkout-lastName-error" message={fieldErrors.lastName} />
                      </div>
                    </div>
                  </div>
                  <Button variant="primary" className="w-full mt-6" onClick={() => { if (validateStep1()) setStep(2); }}>
                    Continue to Shipping
                  </Button>
                </div>
              )}

              {step === 2 && (
                <div>
                  <div className="kien-checkout-section-heading"><span>02 / DELIVERY DETAILS</span><h2>Shipping Address</h2><p>Enter the address where you want to receive your order.</p></div>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="checkout-address" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Address</label>
                      <input
                        id="checkout-address"
                        type="text"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        aria-invalid={!!fieldErrors.address}
                        className={inputClass(!!fieldErrors.address)}
                        placeholder="Street address"
                        maxLength={200}
                      />
                      <FieldError id="checkout-address-error" message={fieldErrors.address} />
                    </div>
                    <div>
                      <label htmlFor="checkout-apartment" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Apartment, suite, etc. (optional)</label>
                      <input
                        id="checkout-apartment"
                        type="text"
                        value={formData.apartment}
                        onChange={(e) => setFormData({ ...formData, apartment: e.target.value })}
                        className={inputClass(!!fieldErrors.apartment)}
                        maxLength={200}
                      />
                      <FieldError id="checkout-apartment-error" message={fieldErrors.apartment} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="checkout-city" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">City</label>
                        <input
                          id="checkout-city"
                          type="text"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          aria-invalid={!!fieldErrors.city}
                          className={inputClass(!!fieldErrors.city)}
                          maxLength={80}
                        />
                        <FieldError id="checkout-city-error" message={fieldErrors.city} />
                      </div>
                      <div>
                        <label htmlFor="checkout-state" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">State</label>
                        <input
                          id="checkout-state"
                          type="text"
                          value={formData.state}
                          onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                          aria-invalid={!!fieldErrors.state}
                          className={inputClass(!!fieldErrors.state)}
                          maxLength={80}
                        />
                        <FieldError id="checkout-state-error" message={fieldErrors.state} />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="checkout-pincode" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">PIN Code</label>
                        <input
                          id="checkout-pincode"
                          type="text"
                          value={formData.pincode}
                          onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                          aria-invalid={!!fieldErrors.pincode}
                          className={inputClass(!!fieldErrors.pincode)}
                          inputMode="numeric"
                          maxLength={6}
                        />
                        <FieldError id="checkout-pincode-error" message={fieldErrors.pincode} />
                      </div>
                      <div>
                        <label htmlFor="checkout-phone" className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Phone</label>
                        <input
                          id="checkout-phone"
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          aria-invalid={!!fieldErrors.phone}
                          className={inputClass(!!fieldErrors.phone)}
                          placeholder="+919876543210"
                        />
                        <FieldError id="checkout-phone-error" message={fieldErrors.phone} />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-6">
                    <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
                    <Button variant="primary" className="flex-1" onClick={() => { if (validateStep2()) setStep(3); }}>
                      Continue to Payment
                    </Button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <div className="kien-checkout-section-heading"><span>03 / FINAL STEP</span><h2>Payment Method</h2><p>Choose a secure payment option.</p></div>
                  <div className="space-y-3">
                    {[
                      { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
                      { id: 'upi', label: 'UPI', icon: CreditCard },
                      { id: 'cod', label: 'Cash on Delivery', icon: Truck },
                    ].map((method) => (
                      <label
                        key={method.id}
                        className={`flex items-center gap-4 p-4 border cursor-pointer transition-colors ${formData.paymentMethod === method.id ? 'border-kien-black' : 'border-kien-light-grey'}`}
                      >
                        <input
                          type="radio"
                          name="payment"
                          value={method.id}
                          checked={formData.paymentMethod === method.id}
                          onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                          className="sr-only"
                        />
                        <div className={`w-4 h-4 rounded-full border-2 ${formData.paymentMethod === method.id ? 'border-kien-black bg-kien-black' : 'border-kien-grey'}`}>
                          {formData.paymentMethod === method.id && <div className="w-full h-full flex items-center justify-center"><div className="w-1.5 h-1.5 bg-white rounded-full" /></div>}
                        </div>
                        <method.icon className="w-5 h-5" />
                        <span className="text-sm font-medium">{method.label}</span>
                      </label>
                    ))}
                  </div>
                  {formData.paymentMethod === 'cod' && (
                    <div className="kien-checkout-cod-note" role="note">
                      <strong>Cash on Delivery with advance payment</strong>
                      <p>A ₹100 COD charge is added to your order total. Pay ₹200 online now to confirm your order, then pay the remaining balance to the delivery agent.</p>
                    </div>
                  )}
                  <div className="flex gap-4 mt-6">
                    <Button variant="secondary" onClick={() => setStep(2)} disabled={phase !== 'form'}>Back</Button>
                    <Button
                      variant="primary"
                      className="flex-1"
                      disabled={phase === 'processing' || phase === 'confirming'}
                      onClick={submitOrder}
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      {phase === 'processing' ? 'Placing Order…' : phase === 'confirming' ? 'Confirming Payment…' : formData.paymentMethod === 'cod' ? 'Place COD Order' : `Pay ${formatPrice(total)}`}
                    </Button>
                  </div>
                </div>
              )}
              <div className="kien-checkout-benefits" aria-label="Shopping benefits">
                <div><Truck /><strong>Free Shipping</strong><span>on Prepaid Orders</span></div>
                <div><Shield /><strong>Secure Payments</strong><span>Powered by Razorpay</span></div>
                <div><RefreshCw /><strong>7-Day Returns</strong><span>Easy return support</span></div>
                <div><Headphones /><strong>Dedicated</strong><span>Customer Support</span></div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="kien-checkout-summary bg-white p-6 lg:p-8 sticky top-24">
              <div className="kien-checkout-summary-heading"><ShoppingBag size={34} /><div><h2 className="text-lg font-bold mb-2">Order Summary</h2><p className="kien-checkout-summary-caption">Your selected items</p></div><span className="kien-checkout-item-count">{items.reduce((count, item) => count + item.quantity, 0)}</span></div>
              <div className="space-y-4 mb-6">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="kien-checkout-item-image w-16 h-20 bg-kien-stone flex-shrink-0 overflow-hidden">
                      <ItemThumb src={item.image} alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold truncate">{item.name}</h3>
                      <p className="text-xs text-kien-grey">
                        {item.color}
                        {item.size ? ` — ${item.size}` : ''}
                      </p>
                      <p className="text-xs text-kien-grey">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-bold">{formatPrice(item.unitPrice * item.quantity)}</p>
                  </div>
                ))}
              </div>
              {/* Coupon: applied state, or the apply input. All numbers below
                  come from the backend's validation response (authoritative). */}
              {coupon ? (
                <div className="border-t border-kien-light-grey pt-4">
                  <div className="flex items-center justify-between gap-2 rounded border border-kien-black/20 bg-kien-stone/60 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tracking-wider">{coupon.coupon.code}</p>
                      <p className="text-xs text-kien-grey">{coupon.coupon.description}</p>
                    </div>
                    <button type="button" onClick={removeCoupon} className="text-xs font-medium underline text-kien-grey hover:text-kien-black">Remove</button>
                  </div>
                </div>
              ) : (
                <div className="border-t border-kien-light-grey pt-4">
                  <label htmlFor="coupon-code" className="text-xs font-medium uppercase tracking-wider text-kien-grey">Coupon code</label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="coupon-code"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="e.g. KIEN10"
                      maxLength={40}
                      className="flex-1 min-w-0 px-3 py-2 border border-kien-light-grey text-sm focus:outline-none focus:border-kien-black"
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void applyCoupon(); } }}
                    />
                    <button
                      type="button"
                      onClick={() => void applyCoupon()}
                      disabled={couponBusy || !couponInput.trim()}
                      className="kien-button-primary px-4 py-2 text-sm font-semibold disabled:opacity-40"
                    >
                      {couponBusy ? '…' : 'Apply'}
                    </button>
                  </div>
                  {couponError && <p className="mt-1.5 text-xs text-red-600">{couponError}</p>}
                </div>
              )}
              <div className="border-t border-kien-light-grey pt-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-kien-grey">Subtotal</span>
                  <span>{formatPrice(coupon ? coupon.subtotal : subtotal)}</span>
                </div>
                {coupon && coupon.discount > 0 && (
                  <div className="flex justify-between text-sm text-emerald-700">
                    <span>Coupon ({coupon.coupon.code})</span>
                    <span>−{formatPrice(coupon.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-kien-grey">Shipping</span>
                  <span>
                    {(coupon ? coupon.shipping : shipping) === 0 ? 'Free' : formatPrice(coupon ? coupon.shipping : shipping)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold pt-3 border-t border-kien-light-grey">
                  <span>Total</span>
                  <span>{formatPrice(coupon ? coupon.total : total)}</span>
                </div>
              </div>
              <div className="kien-checkout-secure mt-6 flex items-center gap-2 text-xs text-kien-grey">
                <Shield className="w-4 h-4" />
                <span>Secure checkout powered by industry-leading encryption</span>
              </div>
            </div>
          </motion.div>
        </div></div>
      </div>
    </main>
  );
}
