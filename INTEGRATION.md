# Frontend / Backend Integration Notes

The frontend no longer contains any mock, demo, or hard-coded application
data. Every product, price, stock level, category, cart, order, review,
wishlist item and account detail is loaded from the live KIEN Sports backend.

## Environment configuration

| File | Purpose |
|---|---|
| `.env.example` | Documentation template (safe placeholders only) |
| `.env.development` | Local dev: `VITE_API_BASE_URL=http://localhost:3000/api/v1` |
| `.env.production` | Production: `VITE_API_BASE_URL=https://api.kiensports.com/api/v1` |
| `.env.local`, `.env.*.local` | Personal overrides — git-ignored, never commit |

Rules:
- Only `VITE_*` variables reach the browser. **Never** put API secrets, DB URLs
  or payment secret keys in `VITE_*` variables.
- Auth (access token) is kept **in memory only**. Sessions persist across
  reloads via the backend's httpOnly `kien_refresh` cookie (`POST /auth/refresh`).
- Carts persist via the backend's httpOnly `kien_cart` cookie (guest-friendly,
  merged on login). The server re-resolves all prices/stock on every read.

## API client

`src/services/api.ts` is the single typed client:
- Validates HTTP status, parses the `{ data }` / `{ error: { code, message } }`
  envelopes, and maps failures to user-safe messages.
- Handles network errors and invalid JSON.
- `credentials: 'include'` on every call (cross-site cookies).
- One transparent access-token refresh + retry on 401 for authenticated calls.
- Supports `AbortSignal` for cancellable requests (product pages, search).
- No secrets, tokens or customer data are ever logged.

## Endpoints integrated

- `GET /products` (list, filter by category/subcategory/featured/new/bestseller,
  search, sort, pagination)
- `GET /products/:slug`
- `GET /products/:productId/reviews` + `POST /products/:productId/reviews`
- `GET /categories?world=sport|lifestyle`
- `GET /collections`
- `GET /search?q=...` (SearchOverlay)
- Cart: `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:id`, `DELETE /cart/items/:id`
- Orders: `POST /orders`, `GET /orders/:orderNumber/status`
- Auth: `POST /auth/register|login|logout|refresh`, `POST /auth/password/forgot`
- Account: `GET|PATCH /account`, `GET|POST|PATCH|DELETE /account/addresses`,
  `GET /account/orders`, `GET|POST|DELETE /account/wishlist`
- Contact: `POST /contact`

## Checkout behavior

- Totals (subtotal, shipping, tax, total) are **always** the server's numbers
  (`GET /cart` re-prices every read; `POST /orders` re-prices transactionally).
- The frontend never marks an order as paid. Payment confirmation comes only
  from the backend's verified webhook; after the Razorpay modal closes the
  frontend polls `GET /orders/:orderNumber/status` for the authoritative state.
- COD is handled as a backend "cod" provider session (confirmed operationally).
- With the backend's `mock` payment provider (development only), the order is
  created and the UI polls for status — no fake payment success is ever shown.

## Not yet available in the frontend

- Newsletter subscription UI (backend `POST /newsletter/subscribe` exists; the
  Footer has no newsletter form yet).
- Shipping tracking UI (`GET /shipping/track/:orderNumber` exists; order
  tracking per item is shown in Account > Orders as carrier + tracking number).
- Returns request UI (`POST /returns` exists; not surfaced yet).
- Password reset UI (`POST /auth/password/forgot|reset` exist; Account settings
  points users to support for now).

If a feature is unsupported or the catalog is empty, the UI shows accurate
loading / error / empty states — it never falls back to mock data.
