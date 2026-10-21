import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, CreditCard, Truck, Shield, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { kienApi, ApiError } from '../services/api';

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

export function CheckoutPage() {
  const { items, subtotal, shipping, total, loading, refresh } = useCart();
  const { user } = useAuth();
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
  const [phase, setPhase] = useState<CheckoutPhase>('form');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [, setOrderStatus] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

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

  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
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
      });
    } catch (err) {
      setPhase('form');
      if (err instanceof ApiError) {
        if (err.code === 'CART_INVALID' && Array.isArray(err.details)) {
          const problems = err.details as { sku: string; requested: number; available: number }[];
          setSubmitError(
            'Some items in your bag are no longer available: ' +
              problems.map(p => `${p.sku} (only ${p.available} left)`).join(', ') +
              '. Please update your bag and try again.'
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
      // COD is confirmed operationally, not by a gateway.
      setOrderStatus(order.status);
      setPaymentStatus(order.paymentStatus);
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

  // ---- Empty cart ----
  if (!loading && items.length === 0 && phase === 'form') {
    return (
      <main className="bg-kien-stone min-h-screen py-8">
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
    const paid = paymentStatus === 'PAID';
    return (
      <main className="bg-kien-stone min-h-screen py-8">
        <div className="kien-container">
          <div className="bg-white p-8 max-w-lg mx-auto text-center">
            <CheckCircle2 className={`w-12 h-12 mx-auto mb-4 ${paid ? 'text-green-600' : 'text-kien-grey'}`} />
            <h1 className="text-xl font-bold mb-2">
              {paid ? 'Order Confirmed' : 'Order Placed'}
            </h1>
            <p className="text-sm text-kien-grey mb-1">
              Order <span className="font-bold text-kien-black">{orderNumber}</span>
            </p>
            <p className="text-sm text-kien-grey mb-6">
              {paid
                ? 'Your payment has been verified. Thank you for shopping with KIEN.'
                : 'Your order has been received. You will get an email once the payment is confirmed.'}
            </p>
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
      <main className="bg-kien-stone min-h-screen py-8">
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
    <main className="bg-kien-stone min-h-screen py-8">
      <div className="kien-container">
        <nav className="flex items-center gap-2 text-xs text-kien-grey mb-8">
          <Link to="/" className="hover:text-kien-black transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(-1)} className="hover:text-kien-black transition-colors">Bag</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-kien-black font-medium">Checkout</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="bg-white p-6 lg:p-8">
              <div className="flex items-center gap-4 mb-8">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${step >= s ? 'bg-kien-black text-white' : 'bg-kien-light-grey text-kien-grey'}`}>
                      {s}
                    </div>
                    {s < 3 && <div className={`w-12 lg:w-20 h-0.5 ${step > s ? 'bg-kien-black' : 'bg-kien-light-grey'}`} />}
                  </div>
                ))}
              </div>

              {submitError && (
                <div className="mb-6 px-4 py-3 bg-kien-stone text-sm text-kien-black">{submitError}</div>
              )}

              {step === 1 && (
                <div>
                  <h2 className="text-lg font-bold mb-6">Contact Information</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Email</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                        placeholder="your@email.com"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">First Name</label>
                        <input
                          type="text"
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Last Name</label>
                        <input
                          type="text"
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                  <Button variant="primary" className="w-full mt-6" onClick={() => setStep(2)}>
                    Continue to Shipping
                  </Button>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h2 className="text-lg font-bold mb-6">Shipping Address</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Address</label>
                      <input
                        type="text"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                        placeholder="Street address"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Apartment, suite, etc. (optional)</label>
                      <input
                        type="text"
                        value={formData.apartment}
                        onChange={(e) => setFormData({ ...formData, apartment: e.target.value })}
                        className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">City</label>
                        <input
                          type="text"
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">State</label>
                        <input
                          type="text"
                          value={formData.state}
                          onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                          className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">PIN Code</label>
                        <input
                          type="text"
                          value={formData.pincode}
                          onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                          className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                          inputMode="numeric"
                          maxLength={6}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold uppercase tracking-wider text-kien-grey block mb-2">Phone</label>
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
                          placeholder="+919876543210"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-6">
                    <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
                    <Button variant="primary" className="flex-1" onClick={() => setStep(3)}>
                      Continue to Payment
                    </Button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <h2 className="text-lg font-bold mb-6">Payment Method</h2>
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
                  <div className="flex gap-4 mt-6">
                    <Button variant="secondary" onClick={() => setStep(2)} disabled={phase !== 'form'}>Back</Button>
                    <Button
                      variant="primary"
                      className="flex-1"
                      disabled={phase === 'processing' || phase === 'confirming'}
                      onClick={submitOrder}
                    >
                      <Lock className="w-4 h-4 mr-2" />
                      {phase === 'processing' ? 'Placing Order…' : phase === 'confirming' ? 'Confirming Payment…' : `Pay ${formatPrice(total)}`}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="bg-white p-6 lg:p-8 sticky top-24">
              <h2 className="text-lg font-bold mb-6">Order Summary</h2>
              <div className="space-y-4 mb-6">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="w-16 h-20 bg-kien-stone flex-shrink-0 overflow-hidden">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="w-full h-full flex items-center justify-center text-[9px] uppercase tracking-wider text-kien-grey">KIEN</span>
                      )}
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
              <div className="border-t border-kien-light-grey pt-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-kien-grey">Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-kien-grey">Shipping</span>
                  <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                </div>
                <div className="flex justify-between text-base font-bold pt-3 border-t border-kien-light-grey">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>
              <div className="mt-6 flex items-center gap-2 text-xs text-kien-grey">
                <Shield className="w-4 h-4" />
                <span>Secure checkout powered by industry-leading encryption</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
