import type {
  Address,
  Cart,
  Category,
  Collection,
  CouponValidation,
  CustomerReturn,
  Order,
  Paginated,
  Product,
  PublicCoupon,
  ReviewSummary,
  User,
  WishlistItem,
} from '../types';

/**
 * KIEN Sports API client.
 *
 * - Base URL comes from VITE_API_BASE_URL (see .env.example).
 * - Success envelope: { data: ... } ; failure envelope: { error: { code, message } }.
 * - Cookies (kien_cart, kien_refresh) are httpOnly and cross-origin, so every
 *   request is sent with credentials: 'include'.
 * - The short-lived access token is kept in memory only (never localStorage).
 */

// In development a missing VITE_API_BASE_URL is a real misconfiguration:
// fail fast so it is fixed before anything else runs. In a PRODUCTION
// build, however, throwing at module scope would prevent the entire
// application from ever mounting - a completely blank white page - if the
// hosting build environment does not define the variable. The production
// API base is public information (the same URL every browser receives and
// the one committed in .env.example; no secrets), so a production build
// falls back to it and warns in the console instead of taking the whole
// storefront down.
const FALLBACK_PROD_API_BASE_URL = 'https://api.kiensports.com/api/v1';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
if (!rawBaseUrl && !import.meta.env.PROD) {
  throw new Error('VITE_API_BASE_URL is not configured. Copy .env.example to .env.development or .env.production and set it.');
}
if (!rawBaseUrl && import.meta.env.PROD) {
  // eslint-disable-next-line no-console
  console.warn(
    '[KIEN] VITE_API_BASE_URL was not set at build time; falling back to ' +
      FALLBACK_PROD_API_BASE_URL +
      '. Set it in the hosting build environment to keep this explicit.',
  );
}
export const API_BASE_URL = (rawBaseUrl || (import.meta.env.PROD ? FALLBACK_PROD_API_BASE_URL : '')).replace(/\/+$/, '');

export type OtpChallenge = { challengeId: string; expiresIn: number; resendAfter: number };
export type OtpProof = { challengeId: string; code: string };
export type AuthSession = { accessToken: string; user: User };
export type ConnectProduct = { id: string; name: string; slug: string; reviewed: boolean };

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isAuthError(): boolean {
    return this.status === 401;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

const statusMessage = (status: number): string => {
  switch (status) {
    case 400:
      return 'That request could not be processed. Please check the details and try again.';
    case 401:
      return 'Please sign in to continue.';
    case 403:
      return 'You do not have access to this.';
    case 404:
      return 'We could not find what you were looking for.';
    case 409:
      return 'This is no longer available. Please refresh and try again.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    case 500:
    case 502:
    case 503:
    case 504:
      return 'Something went wrong on our side. Please try again shortly.';
    default:
      return 'Something went wrong. Please try again.';
  }
};

// ---- Access token (in memory only) ----

let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

let refreshInFlight: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        if (!res.ok) return false;
        const body = await res.json();
        const token: string | undefined = body?.data?.accessToken;
        accessToken = token ?? null;
        return Boolean(token);
      } catch {
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();
  }
  return refreshInFlight;
}

// ---- Core request ----

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  /** Requires an authenticated session; transparently refreshes once on 401. */
  auth?: boolean;
}

const buildUrl = (path: string, params?: RequestOptions['params']): string => {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
};

const toApiError = (status: number, body: unknown): ApiError => {
  const envelope = body as { error?: { code?: string; message?: string; details?: unknown } } | null;
  return new ApiError(
    status,
    envelope?.error?.code ?? `HTTP_${status}`,
    envelope?.error?.message ?? statusMessage(status),
    envelope?.error?.details,
  );
};

const performRequest = async (path: string, opts: RequestOptions): Promise<{ res: Response; body: unknown }> => {
  const doFetch = (): Promise<Response> =>
    fetch(buildUrl(path, opts.params), {
      method: opts.method ?? 'GET',
      credentials: 'include',
      headers: {
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(opts.auth && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });

  let res: Response;
  try {
    res = await doFetch();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK', 'We could not reach the KIEN server. Please check your connection and try again.');
  }

  if (res.status === 401 && opts.auth) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      res = await doFetch();
    }
  }

  let body: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  return { res, body };
};

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { res, body } = await performRequest(path, opts);
  if (!res.ok) throw toApiError(res.status, body);
  const envelope = body as { data?: unknown } | null;
  if (envelope === null || typeof envelope !== 'object' || !('data' in envelope)) {
    throw new ApiError(res.status, 'BAD_RESPONSE', 'The server returned an unexpected response.');
  }
  return envelope.data as T;
}

/**
 * Same request layer, error handling and token refresh as apiRequest, but
 * returns the complete response body. Used by the admin API for list
 * endpoints whose pagination fields (page/limit/total) sit alongside the
 * data envelope instead of inside it.
 */
export async function apiRequestEnvelope<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { res, body } = await performRequest(path, opts);
  if (!res.ok) throw toApiError(res.status, body);
  if (body === null || typeof body !== 'object') {
    throw new ApiError(res.status, 'BAD_RESPONSE', 'The server returned an unexpected response.');
  }
  return body as T;
}


// ---- Binary upload (XHR for progress events) ----

export interface UploadOptions {
  params?: Record<string, string | number | boolean | undefined | null>;
  /** Progress callback while the body is being sent. */
  onProgress?: (loaded: number, total: number) => void;
}

/**
 * Raw binary upload (application/octet-stream) with the same envelope
 * handling, ApiError parsing, in-memory access token and single transparent
 * refresh-on-401 as apiRequest. Used by admin image uploads, where fetch's
 * missing upload progress requires XMLHttpRequest.
 */
export function apiUpload<T>(path: string, file: Blob, opts: UploadOptions = {}): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let retried = false;
    const attempt = () => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', buildUrl(path, opts.params));
      xhr.withCredentials = true;
      if (accessToken) xhr.setRequestHeader('Authorization', 'Bearer ' + accessToken);
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      xhr.upload.onprogress = (e) => opts.onProgress?.(e.loaded, e.total);
      xhr.onerror = () => reject(new ApiError(0, 'NETWORK', 'We could not reach the KIEN server. Please check your connection and try again.'));
      xhr.onload = async () => {
        if (xhr.status === 401 && !retried) {
          retried = true;
          const refreshed = await tryRefresh();
          if (refreshed) {
            attempt();
            return;
          }
          reject(new ApiError(401, 'HTTP_401', statusMessage(401)));
          return;
        }
        let body: unknown = null;
        try { body = xhr.responseText ? JSON.parse(xhr.responseText) : null; } catch { body = null; }
        if (xhr.status < 200 || xhr.status >= 300) {
          reject(toApiError(xhr.status, body));
          return;
        }
        const envelope = body as { data?: unknown } | null;
        if (envelope === null || typeof envelope !== 'object' || !('data' in envelope)) {
          reject(new ApiError(xhr.status, 'BAD_RESPONSE', 'The server returned an unexpected response.'));
          return;
        }
        resolve(envelope.data as T);
      };
      xhr.send(file);
    };
    attempt();
  });
}

// ---- Catalog ----

export interface ProductQuery {
  category?: 'sport' | 'lifestyle';
  subcategory?: string;
  collection?: string;
  featured?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
  search?: string;
  sort?: 'newest' | 'price-asc' | 'price-desc' | 'name';
  page?: number;
  limit?: number;
}

export const kienApi = {
  products: {
    list: (query: ProductQuery = {}, signal?: AbortSignal) =>
      apiRequest<Paginated<Product>>('/products', {
        params: { ...query } as unknown as Record<string, string | number | boolean | undefined | null>,
        signal,
      }),
    bySlug: (slug: string, signal?: AbortSignal) =>
      apiRequest<Product>(`/products/${encodeURIComponent(slug)}`, { signal }),
    reviews: (productId: string, signal?: AbortSignal) =>
      apiRequest<ReviewSummary>(`/products/${encodeURIComponent(productId)}/reviews`, { signal }),
    addReview: (productId: string, body: { rating: number; title?: string; body: string }) =>
      apiRequest<{ ok?: boolean }>(`/products/${encodeURIComponent(productId)}/reviews`, {
        method: 'POST',
        auth: true,
        body,
      }),
  },
  categories: (world?: 'sport' | 'lifestyle', signal?: AbortSignal) =>
    apiRequest<Category[]>('/categories', { params: { world }, signal }),
  collections: (signal?: AbortSignal) => apiRequest<Collection[]>('/collections', { signal }),
  search: (q: string, limit = 8, signal?: AbortSignal) =>
    apiRequest<Product[]>('/search', { params: { q, limit }, signal }),

  // ---- Cart ----
  cart: {
    get: (signal?: AbortSignal) => apiRequest<Cart>('/cart', { signal }),
    addItem: (variantId: string, quantity = 1) =>
      apiRequest<Cart>('/cart/items', { method: 'POST', body: { variantId, quantity } }),
    updateItem: (itemId: string, quantity: number) =>
      apiRequest<Cart>(`/cart/items/${encodeURIComponent(itemId)}`, { method: 'PATCH', body: { quantity } }),
    removeItem: (itemId: string) =>
      apiRequest<Cart>(`/cart/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' }),
    quote: (signal?: AbortSignal) =>
      apiRequest<{ subtotal: number; shipping: number; total: number; freeShippingThreshold: number }>('/cart/quote', { signal }),
  },

  // ---- Orders ----
  orders: {
    create: (body: {
      email: string;
      address: {
        firstName: string;
        lastName: string;
        line1?: string;
        city: string;
        state: string;
        pincode: string;
        phone: string;
      };
      paymentMode: 'PREPAID' | 'COD';
      paymentMethod: 'CARD' | 'UPI';
      /** Optional coupon code. The backend re-validates the coupon and
       *  recomputes every total server-side; the browser never supplies an amount. */
      couponCode?: string;
    }) =>
      apiRequest<{
        order: Order;
        payment: {
          method: string;
          provider: string;
          checkoutPayload: Record<string, unknown>;
        };
      }>('/orders', { method: 'POST', auth: true, body }),
    status: (orderNumber: string, signal?: AbortSignal) =>
      apiRequest<{ orderNumber: string; status: string; paymentStatus: string }>(
        `/orders/${encodeURIComponent(orderNumber)}/status`,
        { signal },
      ),
  },

  // ---- Auth ----
  auth: {
    methods: (signal?: AbortSignal) => apiRequest<{ otpEnabled: boolean; otpReady: boolean }>('/auth/methods', { signal }),
    mobileStart: (phone: string) => apiRequest<OtpChallenge>('/auth/otp/mobile/start', { method: 'POST', body: { phone } }),
    mobileVerify: (body: OtpProof) => apiRequest<AuthSession | { registrationRequired: true; signupToken: string }>('/auth/otp/mobile/verify', { method: 'POST', body }),
    mobileRegister: (signupToken: string, name: string) => apiRequest<AuthSession>('/auth/otp/mobile/register', { method: 'POST', body: { signupToken, name } }),
    emailLoginStart: (email: string, password: string) => apiRequest<OtpChallenge>('/auth/otp/email/login/start', { method: 'POST', body: { email, password } }),
    emailLoginVerify: (body: OtpProof) => apiRequest<AuthSession>('/auth/otp/email/login/verify', { method: 'POST', body }),
    emailRegisterStart: (email: string) => apiRequest<OtpChallenge>('/auth/otp/email/register/start', { method: 'POST', body: { email } }),
    emailRegisterVerify: (body: OtpProof & { password: string; firstName: string; lastName: string }) => apiRequest<AuthSession>('/auth/otp/email/register/verify', { method: 'POST', body }),
    linkMobileStart: (phone: string) => apiRequest<OtpChallenge>('/auth/otp/mobile/link/start', { method: 'POST', auth: true, body: { phone } }),
    linkMobileVerify: (body: OtpProof) => apiRequest<{ verifiedPhone: string }>('/auth/otp/mobile/link/verify', { method: 'POST', auth: true, body }),
    register: (body: { email: string; password: string; firstName: string; lastName: string; phone?: string }) =>
      apiRequest<{ accessToken: string; user: User }>('/auth/register', { method: 'POST', body }),
    login: (body: { email: string; password: string }) =>
      apiRequest<{ accessToken: string; user: User }>('/auth/login', { method: 'POST', body }),
    logout: () => apiRequest<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
    forgotPassword: (email: string) =>
      apiRequest<{ ok?: boolean }>('/auth/password/forgot', { method: 'POST', body: { email } }),
    resetPassword: (token: string, password: string) =>
      apiRequest<{ ok?: boolean }>('/auth/password/reset', { method: 'POST', body: { token, password } }),
  },

  connect: {
    start: (phone: string, orderNumber: string) => apiRequest<OtpChallenge>('/connect/start', { method: 'POST', body: { phone, orderNumber } }),
    verify: (body: OtpProof) => apiRequest<{ reviewToken: string; orderNumber: string; products: ConnectProduct[] }>('/connect/verify', { method: 'POST', body }),
    review: (body: { reviewToken: string; productId: string; rating: number; title?: string; body: string }) =>
      apiRequest<{ id: string; moderationStatus: string }>('/connect/reviews', { method: 'POST', body }),
  },

  // ---- Account ----
  account: {
    get: (signal?: AbortSignal) => apiRequest<User>('/account', { auth: true, signal }),
    update: (body: { firstName?: string; lastName?: string; phone?: string }) =>
      apiRequest<User>('/account', { method: 'PATCH', auth: true, body }),
    addresses: {
      list: (signal?: AbortSignal) => apiRequest<Address[]>('/account/addresses', { auth: true, signal }),
      create: (body: Omit<Address, 'id'>) =>
        apiRequest<Address>('/account/addresses', { method: 'POST', auth: true, body }),
      update: (id: string, body: Partial<Omit<Address, 'id'>>) =>
        apiRequest<Address>(`/account/addresses/${encodeURIComponent(id)}`, { method: 'PATCH', auth: true, body }),
      remove: (id: string) =>
        apiRequest<{ ok?: boolean }>(`/account/addresses/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true }),
    },
    orders: (signal?: AbortSignal) => apiRequest<Order[]>('/account/orders', { auth: true, signal }),
    wishlist: {
      list: (signal?: AbortSignal) => apiRequest<WishlistItem[]>('/account/wishlist', { auth: true, signal }),
      add: (productId: string) =>
        apiRequest<{ ok?: boolean }>(`/account/wishlist/${encodeURIComponent(productId)}`, { method: 'POST', auth: true }),
      remove: (productId: string) =>
        apiRequest<{ ok?: boolean }>(`/account/wishlist/${encodeURIComponent(productId)}`, { method: 'DELETE', auth: true }),
    },
  },

  shipping: {
    availability: (pincode: string, cod: boolean, signal?: AbortSignal) =>
      apiRequest<{ checked: boolean; serviceable: boolean | null }>('/shipping/availability', { method: 'POST', auth: true, body: { pincode, cod }, signal }),
  },
  returns: {
    list: (signal?: AbortSignal) => apiRequest<CustomerReturn[]>('/returns', { auth: true, signal }),
    request: (body: { orderNumber: string; orderItemId: string; quantity: number; reason: string }) =>
      apiRequest<{ id: string; status: string; refundAmount: number }>('/returns', { method: 'POST', auth: true, body }),
  },

  // ---- Coupons (public) ----
  coupons: {
    /** Public, active, valid offers for the storefront promo sections.
     *  Only safe fields; private campaigns are never listed. */
    list: (params: { productId?: string; limit?: number } = {}, signal?: AbortSignal) =>
      apiRequest<PublicCoupon[]>('/coupons', { params, signal }),
    /** Validate a code against the caller's real cart. Returns the
     *  backend-computed discount and authoritative totals. */
    validate: (code: string, email?: string) =>
      apiRequest<CouponValidation>('/coupons/validate', { method: 'POST', auth: true, body: { code, ...(email ? { email } : {}) } }),
  },

  // ---- Contact ----
  contact: (body: {
    name: string;
    email: string;
    subject: 'order' | 'product' | 'return' | 'partnership' | 'press' | 'other';
    message: string;
  }) => apiRequest<{ ok?: boolean }>('/contact', { method: 'POST', body }),
};
