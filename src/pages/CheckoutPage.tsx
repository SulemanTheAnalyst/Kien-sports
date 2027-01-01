import { useEffect, useRef, useState } from 'react';
import './CommercePages.css';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  CreditCard,
  Truck,
  Shield,
  Lock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { kienApi, ApiError } from '../services/api';
import type { CouponValidation } from '../types';

type CheckoutPhase =
  | 'form'
  | 'processing'
  | 'confirming'
  | 'done'
  | 'failed';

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
    Razorpay?: new (options: RazorpayCheatSheet) => {
      open: () => void;
    };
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

// Validation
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

// Fallback product image
const KIEN_FALLBACK_IMG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='100'><rect width='100%' height='100%' fill='%23EDECEA'/><text x='50%' y='52%' text-anchor='middle' fill='%238A8A8A' font-family='sans-serif' font-size='11' letter-spacing='2'>KIEN</text></svg>";

function ItemThumb({
  src,
  alt,
}: {
  src: string | null;
  alt: string;
}) {
  return (
    <img
      src={src || KIEN_FALLBACK_IMG}
      alt={alt}
      onError={e => {
        const img = e.currentTarget;

        if (img.src !== KIEN_FALLBACK_IMG) {
          img.src = KIEN_FALLBACK_IMG;
        }
      }}
      className="w-full h-full object-cover"
    />
  );
}

function FieldError({
  id,
  message,
}: {
  id: string;
  message?: string;
}) {
  if (!message) return null;

  return (
    <p
      id={id}
      role="alert"
      className="text-xs text-kien-black bg-kien-stone px-2 py-1.5 mt-1.5"
    >
      {message}
    </p>
  );
}

const inputClass = (hasError: boolean) =>
  `w-full px-4 py-3 border text-sm focus:outline-none ${
    hasError
      ? 'border-kien-black bg-kien-stone/40'
      : 'border-kien-light-grey focus:border-kien-black'
  }`;

export function CheckoutPage() {
  const {
    items,
    subtotal,
    shipping,
    total,
    loading,
    refresh,
  } = useCart();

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

  const [deliveryCheck, setDeliveryCheck] = useState<{ pincode: string; cod: boolean; message: string; ok: boolean } | null>(null);
  const [deliveryBusy, setDeliveryBusy] = useState(false);
  const verifyDelivery = async () => {
    const pincode = formData.pincode.trim();
    if (!PIN_RE.test(pincode) || deliveryBusy) return;
    const cod = formData.paymentMethod === 'cod';
    setDeliveryBusy(true);
    try {
      const result = await kienApi.shipping.availability(pincode, cod);
      setDeliveryCheck({ pincode, cod, ok: result.serviceable === true, message: !result.checked ? 'Live delivery check is not enabled yet.' : result.serviceable ? 'Delivery available for this payment method.' : 'Delivery unavailable for this PIN and payment method.' });
    } catch (err) { setDeliveryCheck({ pincode, cod, ok: false, message: err instanceof Error ? err.message : 'Unable to verify delivery.' }); }
    finally { setDeliveryBusy(false); }
  };
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<CheckoutPhase>('form');

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  const [, setOrderStatus] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);

  const [codOrder, setCodOrder] = useState(false);

  // Coupon
  const [coupon, setCoupon] = useState<CouponValidation | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);

  const pollRef = useRef<number | null>(null);
  const submittingRef = useRef(false);

  // Populate customer details
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        email: prev.email || user.email || '',
        firstName: prev.firstName || user.firstName || '',
        lastName: prev.lastName || user.lastName || '',
        phone: prev.phone || (user.verifiedPhone ?? user.phone ?? '').replace(/^\+91/, ''),
      }));
    }
  }, [user]);

  // Authentication gate
  useEffect(() => {
    if (!initializing && !user) {
      navigate('/account', {
        state: { from: '/checkout' },
      });
    }
  }, [initializing, user, navigate]);

  // Clear polling interval
  useEffect(() => {
    return () => {
      if (pollRef.current) {
        window.clearInterval(pollRef.current);
      }
    };
  }, []);

  // Preload Razorpay
  useEffect(() => {
    if (step === 3) {
      void loadRazorpayScript();
    }
  }, [step]);

  // Coupon handling
  const cartSignature = items
    .map(i => `${i.id}:${i.quantity}`)
    .join(',');

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();

    if (!code || couponBusy) return;

    setCouponBusy(true);
    setCouponError(null);

    try {
      const validation = await kienApi.coupons.validate(code, EMAIL_RE.test(formData.email) ? formData.email : undefined);

      setCoupon(validation);
      setCouponInput('');
    } catch (err) {
      setCoupon(null);

      setCouponError(
        err instanceof ApiError
          ? err.message
          : 'That coupon could not be applied.'
      );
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

    kienApi.coupons
      .validate(coupon.coupon.code, EMAIL_RE.test(formData.email) ? formData.email : undefined)
      .then(v => {
        if (!cancelled) {
          setCoupon(v);
        }
      })
      .catch(() => {
        if (cancelled) return;

        setCoupon(null);
        setCouponError(
          'Your coupon no longer applies to the current bag.'
        );
      });

    return () => {
      cancelled = true;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartSignature, loading, formData.email, user?.id]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0, maximumFractionDigits: 2,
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

  // Contact validation
  const validateStep1 = (): boolean => {
    const errors: FieldErrors = {};

    const email = formData.email.trim();

    if (!email) {
      errors.email = 'Email is required.';
    } else if (!EMAIL_RE.test(email) || email.length > 254) {
      errors.email = 'Enter a valid email address.';
    }

    const firstName = formData.firstName.trim();

    if (!firstName) {
      errors.firstName = 'First name is required.';
    } else if (firstName.length > 80) {
      errors.firstName =
        'First name must be 80 characters or fewer.';
    }

    const lastName = formData.lastName.trim();

    if (!lastName) {
      errors.lastName = 'Last name is required.';
    } else if (lastName.length > 80) {
      errors.lastName =
        'Last name must be 80 characters or fewer.';
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      focusFirstError([
        'checkout-email',
        'checkout-firstName',
        'checkout-lastName',
      ]);

      return false;
    }

    return true;
  };

  // Address validation
  const validateStep2 = (): boolean => {
    const errors: FieldErrors = {};

    const address = formData.address.trim();

    if (!address) {
      errors.address = 'Street address is required.';
    } else if (address.length < 3 || address.length > 200) {
      errors.address = 'Enter your full street address.';
    }

    const city = formData.city.trim();

    if (!city) {
      errors.city = 'City is required.';
    } else if (city.length < 2 || city.length > 80) {
      errors.city = 'Enter a valid city.';
    }

    const state = formData.state.trim();

    if (!state) {
      errors.state = 'State is required.';
    } else if (state.length < 2 || state.length > 80) {
      errors.state = 'Enter a valid state.';
    }

    const pincode = formData.pincode.trim();

    if (!pincode) {
      errors.pincode = 'PIN code is required.';
    } else if (!PIN_RE.test(pincode)) {
      errors.pincode =
        'Enter a valid 6-digit Indian PIN code.';
    }

    const phone = formData.phone.trim();

    if (!phone) {
      errors.phone = 'Phone number is required.';
    } else if (!PHONE_RE.test(phone)) {
      errors.phone =
        'Enter a valid Indian mobile number, e.g. 9876543210.';
    }

    if (formData.apartment.trim().length > 200) {
      errors.apartment =
        'Apartment must be 200 characters or fewer.';
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      focusFirstError([
        'checkout-address',
        'checkout-apartment',
        'checkout-city',
        'checkout-state',
        'checkout-pincode',
        'checkout-phone',
      ]);

      return false;
    }

    return true;
  };

  // Poll backend order status
  const pollOrderStatus = (
    orderNum: string,
    onSettled: () => void
  ) => {
    setPhase('confirming');

    let attempts = 0;

    pollRef.current = window.setInterval(async () => {
      attempts += 1;

      try {
        const status = await kienApi.orders.status(orderNum);

        setOrderStatus(status.status);
        setPaymentStatus(status.paymentStatus);

        if (
          status.paymentStatus === 'PAID' ||
          status.paymentStatus === 'COD_PENDING' ||
          attempts >= 10
        ) {
          if (status.paymentStatus === 'COD_PENDING') {
            setCodOrder(true);
          }

          if (pollRef.current) {
            window.clearInterval(pollRef.current);
          }

          onSettled();
        }
      } catch {
        if (attempts >= 10) {
          if (pollRef.current) {
            window.clearInterval(pollRef.current);
          }

          onSettled();
        }
      }
    }, 3000);
  };

  // Submit order
  const submitOrder = async () => {
    if (
      submittingRef.current ||
      phase === 'processing' ||
      phase === 'confirming'
    ) {
      return;
    }

    setFieldErrors({});

    if (!validateStep1()) {
      setStep(1);
      setSubmitError(
        'Please complete your contact information before placing the order.'
      );
      return;
    }

    if (!validateStep2()) {
      setStep(2);
      setSubmitError(
        'Please complete your shipping address before placing the order.'
      );
      return;
    }

    submittingRef.current = true;

    setSubmitError(null);
    setPhase('processing');

    const paymentMode =
      formData.paymentMethod === 'cod' ? 'COD' : 'PREPAID';
    // COD orders still collect the refundable ₹200 deposit online.
    // The backend paymentMethod enum therefore remains CARD or UPI.
    const paymentMethod =
      formData.paymentMethod === 'upi' ? 'UPI' : 'CARD';

    let response;

    try {
      response = await kienApi.orders.create({
        email: formData.email.trim(),

        address: {
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          line1: formData.address.trim(),

          ...(formData.apartment.trim()
            ? { line2: formData.apartment.trim() }
            : {}),

          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          phone: formData.phone.trim(),
        },

        paymentMode,
        paymentMethod,

        ...(coupon
          ? { couponCode: coupon.coupon.code }
          : {}),
      });
    } catch (err) {
      submittingRef.current = false;
      setPhase('form');

      if (err instanceof ApiError) {
        if (
          err.code === 'CART_INVALID' &&
          Array.isArray(err.details)
        ) {
          const problems = err.details as {
            sku: string;
            requested: number;
            available: number;
          }[];

          setSubmitError(
            'Some items in your bag are no longer available: ' +
              problems
                .map(p => `${p.sku} (only ${p.available} left)`)
                .join(', ') +
              '. Please update your bag and try again.'
          );
        } else if (
          err.code === 'VALIDATION_ERROR' &&
          Array.isArray(err.details)
        ) {
          const details = err.details as {
            path: string;
            message: string;
          }[];

          setSubmitError(
            'Please check your details: ' +
              details
                .map(
                  d =>
                    `${fieldLabel(d.path)} — ${d.message}`
                )
                .join(' ')
          );
        } else {
          setSubmitError(err.message);
        }

        void refresh();
      } else {
        setSubmitError(
          'We could not place your order. Please try again.'
        );
      }

      return;
    }

    const { order, payment } = response;

    setOrderNumber(order.orderNumber);

    // COD
    if (
      payment.provider === 'cod' ||
      payment.method === 'COD'
    ) {
      setOrderStatus(order.status);
      setPaymentStatus(order.paymentStatus);
      setCodOrder(true);
      setPhase('done');

      void refresh();
      return;
    }

    // Razorpay
    if (payment.provider === 'razorpay') {
      const payload = payment.checkoutPayload as {
        keyId?: string;
        orderId?: string;
        amount?: number;
        currency?: string;
      };

      const loaded = await loadRazorpayScript();

      if (
        !loaded ||
        !payload.keyId ||
        !payload.orderId
      ) {
        setPhase('failed');

        setSubmitError(
          'The payment window could not be opened. Your order has been created and is awaiting payment.'
        );

        return;
      }

      const RazorpayCtor = window.Razorpay;

      if (!RazorpayCtor) {
        setPhase('failed');

        setSubmitError(
          'The payment window could not be opened. Your order has been created and is awaiting payment.'
        );

        return;
      }

      const rzp = new RazorpayCtor({
        key: payload.keyId,
        order_id: payload.orderId,
        amount: payload.amount ?? 0,
        currency: payload.currency ?? 'INR',
        name: 'KIEN Sports',

        handler: () => {
          pollOrderStatus(order.orderNumber, () => {
            setPhase('done');
          });
        },

        modal: {
          ondismiss: () => {
            setPhase('failed');

            setSubmitError(
              'Payment was cancelled. Your order has been created and is awaiting payment.'
            );

            void refresh();
          },
        },
      });

      rzp.open();
      return;
    }

    // Sandbox / mock provider
    pollOrderStatus(order.orderNumber, () => {
      setPhase('done');
    });
  };

  // =====================================================
  // AUTHENTICATION LOADING
  // =====================================================

  if (initializing) {
    return (
      <main className="checkout-page kien-commerce-checkout kien-checkout-redesign min-h-screen">
        <div className="kien-container">
          <div className="kien-checkout-state-card">
            <p>Loading secure checkout...</p>
          </div>
        </div>
      </main>
    );
  }

  // =====================================================
  // EMPTY CART
  // =====================================================

  if (!loading && items.length === 0 && phase === 'form') {
    return (
      <main className="checkout-page kien-commerce-checkout kien-checkout-redesign min-h-screen">
        <div className="kien-container">
          <div className="kien-checkout-state-card text-center">
            <h1>Your Bag Is Empty</h1>

            <p>
              Add products to your bag before checking out.
            </p>

            <Link to="/sport">
              <Button variant="primary">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // =====================================================
  // ORDER SUCCESS
  // =====================================================

  if (phase === 'done') {
    const paid =
      paymentStatus === 'PAID' || codOrder;

    const message = codOrder
      ? 'Your COD order has been placed. The ₹200 advance is paid online, and the remaining balance is payable to the delivery agent when your order arrives.'
      : paid
        ? 'Your payment has been verified. Thank you for shopping with KIEN.'
        : 'Your order has been received. You will get an email once the payment is confirmed.';

    return (
      <main className="checkout-page kien-commerce-checkout kien-checkout-redesign min-h-screen">
        <div className="kien-container">
          <div className="kien-checkout-state-card text-center">
            <CheckCircle2
              className={`w-14 h-14 mx-auto mb-5 ${
                paid ? 'text-green-500' : 'text-kien-grey'
              }`}
            />

            <p className="kien-checkout-eyebrow">
              KIEN / ORDER STATUS
            </p>

            <h1>
              {paid ? 'Order Confirmed' : 'Order Placed'}
            </h1>

            <p className="kien-checkout-order-number">
              Order {orderNumber}
            </p>

            <p className="kien-checkout-state-message">
              {message}
            </p>

            <div className="flex flex-wrap gap-3 justify-center">
              {user && (
                <Link to="/account">
                  <Button variant="primary">
                    View My Orders
                  </Button>
                </Link>
              )}

              <Link to="/">
                <Button variant="secondary">
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // =====================================================
  // PAYMENT FAILURE
  // =====================================================

  if (phase === 'failed') {
    return (
      <main className="checkout-page kien-commerce-checkout kien-checkout-redesign min-h-screen">
        <div className="kien-container">
          <div className="kien-checkout-state-card text-center">
            <AlertCircle className="w-14 h-14 mx-auto mb-5 text-red-400" />

            <p className="kien-checkout-eyebrow">
              KIEN / PAYMENT STATUS
            </p>

            <h1>Payment Not Completed</h1>

            <p className="kien-checkout-state-message">
              {submitError}
            </p>

            <p className="kien-checkout-state-message">
              {orderNumber && (
                <>
                  Order <strong>{orderNumber}</strong> is saved.
                </>
              )}

              {' '}Contact support@kiensports.com if you need help completing this order.
            </p>

            <Link to="/">
              <Button variant="secondary">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // =====================================================
  // MAIN CHECKOUT
  // =====================================================

  return (
    <main className="checkout-page kien-commerce-checkout kien-checkout-redesign min-h-screen">

      <div className="kien-container">

        {/* Breadcrumb */}

        <nav className="kien-checkout-breadcrumb">
          <Link to="/">Home</Link>

          <ChevronRight />

          <button
            type="button"
            onClick={() => navigate(-1)}
          >
            Bag
          </button>

          <ChevronRight />

          <span>Checkout</span>
        </nav>

        <div className="kien-checkout-shell">

          {/* Heading */}

          <header className="kien-checkout-heading">
            <p>KIEN / SECURE CHECKOUT</p>

            <h1>Checkout</h1>

            <span>
              Complete your order in a few simple steps.
            </span>
          </header>

          <div className="kien-checkout-layout">

            {/* =========================================
                LEFT: CHECKOUT FORM
            ========================================= */}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="kien-checkout-form-card">

                {/* Progress */}

                <div className="kien-checkout-progress">

                  <div className="kien-checkout-progress-line">

                    <div
                      className={`kien-checkout-progress-step ${
                        step >= 1 ? 'is-active' : ''
                      }`}
                    >
                      <span>1</span>
                      <small>Contact</small>
                    </div>

                    <div
                      className={`kien-checkout-progress-connector ${
                        step >= 2 ? 'is-active' : ''
                      }`}
                    />

                    <div
                      className={`kien-checkout-progress-step ${
                        step >= 2 ? 'is-active' : ''
                      }`}
                    >
                      <span>2</span>
                      <small>Address</small>
                    </div>

                    <div
                      className={`kien-checkout-progress-connector ${
                        step >= 3 ? 'is-active' : ''
                      }`}
                    />

                    <div
                      className={`kien-checkout-progress-step ${
                        step >= 3 ? 'is-active' : ''
                      }`}
                    >
                      <span>3</span>
                      <small>Payment</small>
                    </div>

                  </div>
                </div>

                {/* Error */}

                {submitError && (
                  <div
                    className="kien-checkout-error"
                    role="alert"
                  >
                    <AlertCircle />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* =====================================
                    STEP 1: CONTACT
                ===================================== */}

                {step === 1 && (
                  <div>

                    <div className="kien-checkout-section-heading">
                      <span>01 / YOUR DETAILS</span>

                      <h2>Contact Information</h2>

                      <p>
                        We’ll use this to send you order updates.
                      </p>
                    </div>

                    <div className="space-y-5">

                      {/* Email */}

                      <div>
                        <label htmlFor="checkout-email">
                          Email Address
                        </label>

                        <input
                          id="checkout-email"
                          type="email"
                          value={formData.email}
                          onChange={e =>
                            setFormData({
                              ...formData,
                              email: e.target.value,
                            })
                          }
                          aria-invalid={!!fieldErrors.email}
                          aria-describedby={
                            fieldErrors.email
                              ? 'checkout-email-error'
                              : undefined
                          }
                          className={inputClass(
                            !!fieldErrors.email
                          )}
                          placeholder="your@email.com"
                          maxLength={254}
                        />

                        <FieldError
                          id="checkout-email-error"
                          message={fieldErrors.email}
                        />
                      </div>

                      {/* Name */}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                        <div>
                          <label htmlFor="checkout-firstName">
                            First Name
                          </label>

                          <input
                            id="checkout-firstName"
                            type="text"
                            value={formData.firstName}
                            onChange={e =>
                              setFormData({
                                ...formData,
                                firstName: e.target.value,
                              })
                            }
                            aria-invalid={!!fieldErrors.firstName}
                            className={inputClass(
                              !!fieldErrors.firstName
                            )}
                            maxLength={80}
                          />

                          <FieldError
                            id="checkout-firstName-error"
                            message={fieldErrors.firstName}
                          />
                        </div>

                        <div>
                          <label htmlFor="checkout-lastName">
                            Last Name
                          </label>

                          <input
                            id="checkout-lastName"
                            type="text"
                            value={formData.lastName}
                            onChange={e =>
                              setFormData({
                                ...formData,
                                lastName: e.target.value,
                              })
                            }
                            aria-invalid={!!fieldErrors.lastName}
                            className={inputClass(
                              !!fieldErrors.lastName
                            )}
                            maxLength={80}
                          />

                          <FieldError
                            id="checkout-lastName-error"
                            message={fieldErrors.lastName}
                          />
                        </div>

                      </div>
                    </div>

                    <Button
                      variant="primary"
                      className="w-full mt-7"
                      onClick={() => {
                        setSubmitError(null);

                        if (validateStep1()) {
                          setStep(2);
                        }
                      }}
                    >
                      Continue to Shipping
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>

                  </div>
                )}

                {/* =====================================
                    STEP 2: ADDRESS
                ===================================== */}

                {step === 2 && (
                  <div>

                    <div className="kien-checkout-section-heading">
                      <span>02 / DELIVERY DETAILS</span>

                      <h2>Shipping Address</h2>

                      <p>
                        Enter the address where you want to receive your order.
                      </p>
                    </div>

                    <div className="space-y-5">

                      {/* Address */}

                      <div>
                        <label htmlFor="checkout-address">
                          Street Address
                        </label>

                        <input
                          id="checkout-address"
                          type="text"
                          value={formData.address}
                          onChange={e =>
                            setFormData({
                              ...formData,
                              address: e.target.value,
                            })
                          }
                          aria-invalid={!!fieldErrors.address}
                          className={inputClass(
                            !!fieldErrors.address
                          )}
                          placeholder="House number, street name"
                          maxLength={200}
                        />

                        <FieldError
                          id="checkout-address-error"
                          message={fieldErrors.address}
                        />
                      </div>

                      {/* Apartment */}

                      <div>
                        <label htmlFor="checkout-apartment">
                          Apartment, Suite, etc. (Optional)
                        </label>

                        <input
                          id="checkout-apartment"
                          type="text"
                          value={formData.apartment}
                          onChange={e =>
                            setFormData({
                              ...formData,
                              apartment: e.target.value,
                            })
                          }
                          className={inputClass(
                            !!fieldErrors.apartment
                          )}
                          placeholder="Apartment, floor, landmark"
                          maxLength={200}
                        />

                        <FieldError
                          id="checkout-apartment-error"
                          message={fieldErrors.apartment}
                        />
                      </div>

                      {/* City and State */}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                        <div>
                          <label htmlFor="checkout-city">
                            City
                          </label>

                          <input
                            id="checkout-city"
                            type="text"
                            value={formData.city}
                            onChange={e =>
                              setFormData({
                                ...formData,
                                city: e.target.value,
                              })
                            }
                            aria-invalid={!!fieldErrors.city}
                            className={inputClass(
                              !!fieldErrors.city
                            )}
                            maxLength={80}
                          />

                          <FieldError
                            id="checkout-city-error"
                            message={fieldErrors.city}
                          />
                        </div>

                        <div>
                          <label htmlFor="checkout-state">
                            State
                          </label>

                          <input
                            id="checkout-state"
                            type="text"
                            value={formData.state}
                            onChange={e =>
                              setFormData({
                                ...formData,
                                state: e.target.value,
                              })
                            }
                            aria-invalid={!!fieldErrors.state}
                            className={inputClass(
                              !!fieldErrors.state
                            )}
                            maxLength={80}
                          />

                          <FieldError
                            id="checkout-state-error"
                            message={fieldErrors.state}
                          />
                        </div>

                      </div>

                      {/* PIN and Phone */}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                        <div>
                          <label htmlFor="checkout-pincode">
                            PIN Code
                          </label>

                          <input
                            id="checkout-pincode"
                            type="text"
                            value={formData.pincode}
                            onChange={e =>
                              setFormData({
                                ...formData,
                                pincode: e.target.value,
                              })
                            }
                            aria-invalid={!!fieldErrors.pincode}
                            className={inputClass(
                              !!fieldErrors.pincode
                            )}
                            inputMode="numeric"
                            placeholder="6-digit PIN"
                            maxLength={6}
                          />

                          <FieldError
                            id="checkout-pincode-error"
                            message={fieldErrors.pincode}
                          />
                          <button type="button" disabled={deliveryBusy || !PIN_RE.test(formData.pincode.trim())} onClick={() => void verifyDelivery()} className="text-xs underline mt-2 disabled:opacity-50">{deliveryBusy ? 'Checking…' : 'Check delivery availability'}</button>
                          {deliveryCheck?.pincode === formData.pincode.trim() && deliveryCheck.cod === (formData.paymentMethod === 'cod') && <p role="status" className={deliveryCheck.ok ? 'text-xs text-green-700' : 'text-xs text-kien-grey'}>{deliveryCheck.message}</p>}
                        </div>

                        <div>
                          <label htmlFor="checkout-phone">
                            Mobile Number
                          </label>

                          <input
                            id="checkout-phone"
                            type="tel"
                            value={formData.phone}
                            onChange={e =>
                              setFormData({
                                ...formData,
                                phone: e.target.value,
                              })
                            }
                            aria-invalid={!!fieldErrors.phone}
                            className={inputClass(
                              !!fieldErrors.phone
                            )}
                            placeholder="9876543210"
                          />

                          <FieldError
                            id="checkout-phone-error"
                            message={fieldErrors.phone}
                          />
                        </div>

                      </div>

                    </div>

                    <div className="flex gap-3 mt-7">

                      <Button
                        variant="secondary"
                        onClick={() => {
                          setSubmitError(null);
                          setStep(1);
                        }}
                      >
                        Back
                      </Button>

                      <Button
                        variant="primary"
                        className="flex-1"
                        onClick={() => {
                          setSubmitError(null);

                          if (validateStep2()) {
                            setStep(3);
                          }
                        }}
                      >
                        Continue to Payment
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </Button>

                    </div>

                  </div>
                )}

                {/* =====================================
                    STEP 3: PAYMENT
                ===================================== */}

                {step === 3 && (
                  <div>

                    <div className="kien-checkout-section-heading">
                      <span>03 / FINAL STEP</span>

                      <h2>Payment Method</h2>

                      <p>
                        Choose your preferred secure payment option.
                      </p>
                    </div>

                    <div className="space-y-3">

                      {[
                        {
                          id: 'card',
                          label: 'Credit / Debit Card',
                          description: 'Pay securely using your card',
                          icon: CreditCard,
                        },
                        {
                          id: 'upi',
                          label: 'UPI',
                          description: 'Google Pay, PhonePe, Paytm and more',
                          icon: CreditCard,
                        },
                        {
                          id: 'cod',
                          label: 'Cash on Delivery',
                          description: 'Pay the remaining balance on delivery',
                          icon: Truck,
                        },
                      ].map(method => (
                        <label
                          key={method.id}
                          className={`kien-checkout-payment-option ${
                            formData.paymentMethod === method.id
                              ? 'is-selected'
                              : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            value={method.id}
                            checked={
                              formData.paymentMethod === method.id
                            }
                            onChange={e =>
                              setFormData({
                                ...formData,
                                paymentMethod: e.target.value,
                              })
                            }
                          />

                          <span className="kien-checkout-radio" />

                          <method.icon />

                          <span className="kien-checkout-payment-text">
                            <strong>{method.label}</strong>
                            <small>{method.description}</small>
                          </span>
                        </label>
                      ))}

                    </div>

                    {formData.paymentMethod === 'cod' && (
                      <div
                        className="kien-checkout-cod-note"
                        role="note"
                      >
                        <strong>
                          Cash on Delivery with advance payment
                        </strong>

                        <p>
                          Pay ₹200 online now to confirm your order.
                          The remaining balance is payable to the
                          delivery agent when your order arrives.
                        </p>
                      </div>
                    )}

                    <div className="flex gap-3 mt-7">

                      <Button
                        variant="secondary"
                        onClick={() => {
                          setSubmitError(null);
                          setStep(2);
                        }}
                        disabled={
                          phase === 'processing' ||
                          phase === 'confirming'
                        }
                      >
                        Back
                      </Button>

                      <Button
                        variant="primary"
                        className="flex-1"
                        disabled={
                          phase === 'processing' ||
                          phase === 'confirming'
                        }
                        onClick={submitOrder}
                      >
                        <Lock className="w-4 h-4 mr-2" />

                        {phase === 'processing'
                          ? 'Placing Order...'
                          : phase === 'confirming'
                            ? 'Confirming Payment...'
                            : formData.paymentMethod === 'cod'
                              ? 'Pay ₹200 COD advance'
                              : `Pay ${formatPrice(
                                  coupon ? coupon.total : total
                                )}`}
                      </Button>

                    </div>

                  </div>
                )}

                {/* Trust indicators */}

                <div className="kien-checkout-benefits">

                  <div className="kien-checkout-benefit">
                    <Truck />
                    <strong>Free Shipping</strong>
                    <span>Across India</span>
                  </div>

                  <div className="kien-checkout-benefit">
                    <Shield />
                    <strong>Secure Payments</strong>
                    <span>Protected Checkout</span>
                  </div>

                  <div className="kien-checkout-benefit">
                    <CheckCircle2 />
                    <strong>Quality Assured</strong>
                    <span>KIEN Standards</span>
                  </div>

                  <div className="kien-checkout-benefit">
                    <Lock />
                    <strong>Safe Checkout</strong>
                    <span>Secure Transactions</span>
                  </div>

                </div>

              </div>
            </motion.div>

            {/* =========================================
                RIGHT: ORDER SUMMARY
            ========================================= */}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: 0.1,
              }}
            >
              <div className="kien-checkout-summary">

                <div className="kien-checkout-summary-heading">
                  <div>
                    <p>YOUR ORDER</p>
                    <h2>Order Summary</h2>
                    <span>Your selected items</span>
                  </div>

                  <div className="kien-checkout-summary-count">
                    {items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    )}
                  </div>
                </div>

                {/* Products */}

                <div className="kien-checkout-products">

                  {items.map(item => (
                    <div
                      key={item.id}
                      className="kien-checkout-product"
                    >

                      <div className="kien-checkout-item-image">
                        <ItemThumb
                          src={item.image}
                          alt={item.name}
                        />
                      </div>

                      <div className="kien-checkout-product-info">

                        <h3>{item.name}</h3>

                        <p>
                          {item.color}
                          {item.size ? ` / ${item.size}` : ''}
                        </p>

                        <span>Quantity: {item.quantity}</span>

                      </div>

                      <strong>
                        {formatPrice(
                          item.unitPrice * item.quantity
                        )}
                      </strong>

                    </div>
                  ))}

                </div>

                {/* Coupon */}

                {coupon ? (
                  <div className="kien-checkout-coupon-applied">

                    <div>
                      <strong>{coupon.coupon.code}</strong>
                      <span>{coupon.coupon.description}</span>
                    </div>

                    <button
                      type="button"
                      onClick={removeCoupon}
                    >
                      Remove
                    </button>

                  </div>
                ) : (
                  <div className="kien-checkout-coupon">

                    <label htmlFor="coupon-code">
                      DISCOUNT CODE
                    </label>

                    <div className="kien-checkout-coupon-input">

                      <input
                        id="coupon-code"
                        value={couponInput}
                        onChange={e =>
                          setCouponInput(
                            e.target.value.toUpperCase()
                          )
                        }
                        placeholder="Enter coupon code"
                        maxLength={40}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void applyCoupon();
                          }
                        }}
                      />

                      <button
                        type="button"
                        onClick={() => void applyCoupon()}
                        disabled={
                          couponBusy || !couponInput.trim()
                        }
                      >
                        {couponBusy ? '...' : 'Apply'}
                      </button>

                    </div>

                    {couponError && (
                      <p className="kien-checkout-coupon-error">
                        {couponError}
                      </p>
                    )}

                  </div>
                )}

                {/* Price breakdown */}

                <div className="kien-checkout-totals">

                  <div>
                    <span>Subtotal</span>

                    <strong>
                      {formatPrice(
                        coupon ? coupon.subtotal : subtotal
                      )}
                    </strong>
                  </div>

                  {coupon && coupon.discount > 0 && (
                    <div className="kien-checkout-discount">
                      <span>
                        Discount ({coupon.coupon.code})
                      </span>

                      <strong>
                        -{formatPrice(coupon.discount)}
                      </strong>
                    </div>
                  )}

                  <div>
                    <span>Shipping</span>

                    <strong>
                      {(coupon ? coupon.shipping : shipping) === 0
                        ? 'FREE'
                        : formatPrice(
                            coupon ? coupon.shipping : shipping
                          )}
                    </strong>
                  </div>

                  {formData.paymentMethod === "cod" && (
                    <div><span>COD charge</span><strong>{formatPrice(100)}</strong></div>
                  )}
                  <div className="kien-checkout-total">

                    <span>Total</span>

                    <strong>
                      {formatPrice(
                        (coupon ? coupon.total : total) + (formData.paymentMethod === "cod" ? 100 : 0)
                      )}
                    </strong>

                  </div>
                  {formData.paymentMethod === "cod" && <>
                    <div><span>Pay now</span><strong>{formatPrice(200)}</strong></div>
                    <div><span>Pay on delivery</span><strong>{formatPrice(Math.max(0, (coupon ? coupon.total : total) + 100 - 200))}</strong></div>
                  </>}

                </div>

                {/* Security */}

                <div className="kien-checkout-secure">

                  <Shield />

                  <div>
                    <strong>Secure Checkout</strong>

                    <span>
                      Your payment information is protected
                      through secure payment processing.
                    </span>
                  </div>

                </div>

              </div>
            </motion.div>

          </div>
        </div>
      </div>
    </main>
  );
}