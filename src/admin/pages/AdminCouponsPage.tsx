import { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import type {
  AdminCoupon,
  AdminCouponCreateInput,
  AdminCouponRedemption,
  AdminCouponReport,
  AdminCouponStatus,
  AdminCouponUpdateInput,
  AdminPaged,
  AdminProduct,
} from '../types';
import {
  Badge,
  Card,
  CardHeader,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  Pagination,
  SearchInput,
  StatusBadge,
  Table,
  Td,
  Th,
  cn,
  errorMessage,
  formatDateTime,
  useConfirm,
} from '../ui';

/**
 * Coupon management. Every action goes through the audited backend admin
 * endpoints; codes are normalised (uppercased/trimmed) server-side and
 * duplicates are rejected with a 409 from the database unique constraint.
 *
 * Discount conventions (mirrored from the backend):
 *  - PERCENT: whole percent, optional maximum discount cap in rupees.
 *  - FIXED: rupees off.
 *  - FREE_SHIPPING: zeroes the shipping charge.
 *  - Minimum order value is evaluated against the PRE-DISCOUNT eligible
 *    subtotal (backend-documented rule).
 */

type CouponFormState = {
  code: string;
  internalName: string;
  publicDescription: string;
  promoHeadline: string;
  discountType: 'PERCENT' | 'FIXED' | 'FREE_SHIPPING';
  discountValue: string;
  minimumOrderRupees: string;
  maximumDiscountRupees: string;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
  isPublic: boolean;
  displayPriority: string;
  totalUsageLimit: string;
  perCustomerUsageLimit: string;
  firstOrderOnly: boolean;
  productSearch: string;
};

const emptyForm: CouponFormState = {
  code: '',
  internalName: '',
  publicDescription: '',
  promoHeadline: '',
  discountType: 'PERCENT',
  discountValue: '10',
  minimumOrderRupees: '0',
  maximumDiscountRupees: '',
  startsAt: '',
  expiresAt: '',
  isActive: true,
  isPublic: false,
  displayPriority: '0',
  totalUsageLimit: '',
  perCustomerUsageLimit: '',
  firstOrderOnly: false,
  productSearch: '',
};

const STATUS_TONE: Record<AdminCouponStatus, 'success' | 'warning' | 'danger' | 'neutral'> = {
  ACTIVE: 'success',
  SCHEDULED: 'warning',
  EXPIRED: 'danger',
  DISABLED: 'neutral',
};

const toLocalInput = (value: string): string => {
  const d = new Date(value);
  return isNaN(d.getTime()) ? value : d.toISOString().slice(0, 16);
};

export function AdminCouponsPage() {
  const [result, setResult] = useState<AdminPaged<AdminCoupon> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'ALL' | AdminCouponStatus>('ALL');
  const [sort, setSort] = useState<'createdAt' | 'code' | 'usage' | 'expiresAt'>('createdAt');
  const [page, setPage] = useState(1);
  const limit = 25;

  const [editing, setEditing] = useState<AdminCoupon | 'new' | null>(null);
  const [form, setForm] = useState<CouponFormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  const [usage, setUsage] = useState<{ coupon: AdminCoupon; rows: AdminCouponRedemption[]; report: AdminCouponReport | null } | null>(null);
  const [usageError, setUsageError] = useState<unknown>(null);
  const { confirm, confirmDialog } = useConfirm();

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    adminApi.coupons
      .list({ search: search || undefined, status: status === 'ALL' ? undefined : status, sort, page, limit }, signal)
      .then(setResult)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, sort, page]);

  // Product picker options for eligibility restrictions.
  useEffect(() => {
    if (!editing) return;
    adminApi.products
      .list({ limit: 100 })
      .then((r) => setProducts(r.data))
      .catch(() => undefined);
  }, [editing]);

  const openCreate = () => {
    const now = new Date();
    const inAMonth = new Date(Date.now() + 30 * 24 * 3600_000);
    setForm({ ...emptyForm, startsAt: toLocalInput(now.toISOString()), expiresAt: toLocalInput(inAMonth.toISOString()) });
    setSelectedProductIds([]);
    setFormError(null);
    setEditing('new');
  };

  const openEdit = (coupon: AdminCoupon) => {
    setForm({
      code: coupon.code,
      internalName: coupon.internalName,
      publicDescription: coupon.publicDescription ?? '',
      promoHeadline: coupon.promoHeadline ?? '',
      discountType: coupon.discountType,
      discountValue: String(coupon.discountValue),
      minimumOrderRupees: String(coupon.minimumOrderRupees),
      maximumDiscountRupees: coupon.maximumDiscountRupees !== null ? String(coupon.maximumDiscountRupees) : '',
      startsAt: toLocalInput(coupon.startsAt),
      expiresAt: coupon.expiresAt ? toLocalInput(coupon.expiresAt) : '',
      isActive: coupon.isActive,
      isPublic: coupon.isPublic,
      displayPriority: String(coupon.displayPriority),
      totalUsageLimit: coupon.totalUsageLimit !== null ? String(coupon.totalUsageLimit) : '',
      perCustomerUsageLimit: coupon.perCustomerUsageLimit !== null ? String(coupon.perCustomerUsageLimit) : '',
      firstOrderOnly: coupon.firstOrderOnly,
      productSearch: '',
    });
    setSelectedProductIds(coupon.products.map((p) => p.productId));
    setFormError(null);
    setEditing(coupon);
  };

  const submitForm = async () => {
    setFormError(null);
    if (!form.code.trim() || !form.internalName.trim()) {
      setFormError('Coupon code and internal name are required.');
      return;
    }
    if (form.discountType !== 'FREE_SHIPPING' && !form.discountValue.trim()) {
      setFormError('A discount value is required.');
      return;
    }
    if (form.startsAt && form.expiresAt && new Date(form.expiresAt) <= new Date(form.startsAt)) {
      setFormError('Expiry must be after the start date.');
      return;
    }
    const num = (v: string): number | null => (v.trim() === '' ? null : Number(v));
    const discountValue = form.discountType === 'FREE_SHIPPING' ? 0 : num(form.discountValue);
    if (discountValue === null || !Number.isInteger(discountValue) || discountValue < 0) {
      setFormError('Discount values must be whole numbers (percent or rupees).');
      return;
    }
    const body: AdminCouponCreateInput & AdminCouponUpdateInput = {
      code: form.code.trim(),
      internalName: form.internalName.trim(),
      publicDescription: form.publicDescription.trim() || null,
      promoHeadline: form.promoHeadline.trim() || null,
      discount: { discountType: form.discountType, discountValue },
      minimumOrderRupees: num(form.minimumOrderRupees) ?? 0,
      maximumDiscountRupees: num(form.maximumDiscountRupees),
      startsAt: new Date(form.startsAt).toISOString(),
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      isActive: form.isActive,
      isPublic: form.isPublic,
      displayPriority: num(form.displayPriority) ?? 0,
      totalUsageLimit: num(form.totalUsageLimit),
      perCustomerUsageLimit: num(form.perCustomerUsageLimit),
      firstOrderOnly: form.firstOrderOnly,
      productIds: selectedProductIds,
    };
    setBusy(true);
    try {
      if (editing === 'new') {
        await adminApi.coupons.create(body);
      } else if (editing) {
        // Code is immutable after creation (history integrity).
        await adminApi.coupons.update(editing.id, { ...body, code: undefined });
      }
      setEditing(null);
      load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleActivation = async (coupon: AdminCoupon) => {
    const to = !coupon.isActive;
    const ok = await confirm({
      title: `${to ? 'Enable' : 'Disable'} coupon ${coupon.code}?`,
      message: to
        ? 'Customers will be able to apply this coupon again immediately.'
        : 'The coupon stops being accepted at checkout immediately. Existing order discounts are never changed retroactively.',
      confirmLabel: to ? 'Enable' : 'Disable',
      danger: !to,
    });
    if (!ok) return;
    try {
      await adminApi.coupons.setActivation(coupon.id, to);
      load();
    } catch (err) {
      setError(err);
    }
  };

  const openUsage = async (coupon: AdminCoupon) => {
    setUsage(null);
    setUsageError(null);
    try {
      const [rows, report] = await Promise.all([
        adminApi.coupons.usage(coupon.id, { limit: 50 }),
        adminApi.coupons.report(coupon.id).catch(() => null),
      ]);
      setUsage({ coupon, rows: rows.data, report });
    } catch (err) {
      setUsageError(err);
      setUsage({ coupon, rows: [], report: null });
    }
  };

  const inputCls = 'mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900';
  const labelCls = 'block text-xs font-medium uppercase tracking-wider text-neutral-500';

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Coupons</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Promotional codes with backend-enforced validation, caps and usage limits. Discounts are always calculated
            server-side; the browser never supplies an amount.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Create coupon
        </button>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-4">
          <SearchInput placeholder="Search by code or internal name…" onSearch={(v) => { setSearch(v); setPage(1); }} className="max-w-xs" />
          <select value={status} onChange={(e) => { setStatus(e.target.value as 'ALL' | AdminCouponStatus); setPage(1); }} className="rounded-md border border-neutral-300 px-3 py-2 text-sm" aria-label="Filter by status">
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="EXPIRED">Expired</option>
            <option value="DISABLED">Disabled</option>
          </select>
          <select value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setPage(1); }} className="rounded-md border border-neutral-300 px-3 py-2 text-sm" aria-label="Sort by">
            <option value="createdAt">Newest first</option>
            <option value="code">Code (A–Z)</option>
            <option value="usage">Most used</option>
            <option value="expiresAt">Expiring soon</option>
          </select>
        </div>
        {loading && !result ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => load()} />
        ) : !result || result.data.length === 0 ? (
          <EmptyBlock title="No coupons found" hint="Create your first promotional coupon with the button above." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Code</Th>
                  <Th>Discount</Th>
                  <Th className="text-right">Min order</Th>
                  <Th className="text-right">Max cap</Th>
                  <Th>Validity</Th>
                  <Th className="text-right">Usage</Th>
                  <Th>Visible</Th>
                  <Th>Status</Th>
                  <Th>Created</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {result.data.map((c) => (
                  <tr key={c.id} className="hover:bg-neutral-50">
                    <Td>
                      <span className="font-mono font-semibold">{c.code}</span>
                      <div className="text-xs text-neutral-500">{c.internalName}</div>
                    </Td>
                    <Td>
                      {c.discountType === 'PERCENT'
                        ? `${c.discountValue}%`
                        : c.discountType === 'FIXED'
                          ? `₹${c.discountValue} off`
                          : 'Free shipping'}
                    </Td>
                    <Td className="text-right">{c.minimumOrderRupees > 0 ? `₹${c.minimumOrderRupees}` : '—'}</Td>
                    <Td className="text-right">{c.maximumDiscountRupees ? `₹${c.maximumDiscountRupees}` : '—'}</Td>
                    <Td>
                      <div className="text-xs">{formatDateTime(c.startsAt)}</div>
                      <div className="text-xs text-neutral-500">{c.expiresAt ? formatDateTime(c.expiresAt) : 'no expiry'}</div>
                    </Td>
                    <Td className="text-right">
                      {c.timesUsed}{c.totalUsageLimit !== null ? ` / ${c.totalUsageLimit}` : ''}
                      {c.perCustomerUsageLimit !== null && <div className="text-xs text-neutral-500">{c.perCustomerUsageLimit}/customer</div>}
                    </Td>
                    <Td>{c.isPublic ? <Badge tone="info">Website</Badge> : <Badge tone="neutral">Hidden</Badge>}</Td>
                    <Td><StatusBadge status={c.status} /></Td>
                    <Td className="text-xs text-neutral-500">{formatDateTime(c.createdAt)}</Td>
                    <Td>
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => openEdit(c)} className="rounded-md border border-neutral-300 px-2.5 py-1.5 text-xs font-medium hover:bg-neutral-50">Edit</button>
                        <button type="button" onClick={() => void openUsage(c)} className="rounded-md border border-neutral-300 px-2.5 py-1.5 text-xs font-medium hover:bg-neutral-50">Usage</button>
                        <button
                          type="button"
                          onClick={() => void toggleActivation(c)}
                          className={cn('rounded-md px-2.5 py-1.5 text-xs font-medium', c.isActive ? 'border border-red-200 text-red-700 hover:bg-red-50' : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50')}
                        >
                          {c.isActive ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={result.page} limit={result.limit} total={result.total} onPage={setPage} />
          </>
        )}
      </Card>

      {/* ---- Create / edit modal ---- */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-neutral-900">
              {editing === 'new' ? 'Create coupon' : `Edit coupon · ${form.code}`}
            </h3>
            <p className="mt-1 text-xs text-neutral-500">
              Codes are normalised to UPPERCASE and trimmed. The minimum order value is checked against the pre-discount
              eligible subtotal. Percentage discounts may carry a maximum cap.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className={labelCls}>
                Coupon code *
                <input value={form.code} disabled={editing !== 'new'} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={cn(inputCls, 'font-mono', editing !== 'new' && 'bg-neutral-100')} maxLength={40} placeholder="KIEN10" />
              </label>
              <label className={labelCls}>
                Internal name * <span className="normal-case text-neutral-400">(never shown to customers)</span>
                <input value={form.internalName} onChange={(e) => setForm({ ...form, internalName: e.target.value })} className={inputCls} maxLength={120} placeholder="Launch 10% campaign" />
              </label>
              <label className={labelCls}>
                Discount type
                <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as CouponFormState['discountType'] })} className={inputCls}>
                  <option value="PERCENT">Percentage off</option>
                  <option value="FIXED">Fixed amount off (₹)</option>
                  <option value="FREE_SHIPPING">Free shipping</option>
                </select>
              </label>
              {form.discountType === 'PERCENT' && (
                <label className={labelCls}>
                  Discount percent (1–90)
                  <input type="number" min={1} max={90} value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} className={inputCls} />
                </label>
              )}
              {form.discountType === 'FIXED' && (
                <label className={labelCls}>
                  Discount amount (₹)
                  <input type="number" min={0} value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} className={inputCls} />
                </label>
              )}
              <label className={labelCls}>
                Minimum order value (₹, pre-discount)
                <input type="number" min={0} value={form.minimumOrderRupees} onChange={(e) => setForm({ ...form, minimumOrderRupees: e.target.value })} className={inputCls} />
              </label>
              {form.discountType === 'PERCENT' && (
                <label className={labelCls}>
                  Maximum discount cap (₹, optional)
                  <input type="number" min={0} value={form.maximumDiscountRupees} onChange={(e) => setForm({ ...form, maximumDiscountRupees: e.target.value })} className={inputCls} placeholder="No cap" />
                </label>
              )}
              <label className={labelCls}>
                Start date &amp; time
                <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className={inputCls} />
              </label>
              <label className={labelCls}>
                Expiry date &amp; time (optional)
                <input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className={inputCls} />
              </label>
              <label className={labelCls}>
                Total usage limit (optional)
                <input type="number" min={1} value={form.totalUsageLimit} onChange={(e) => setForm({ ...form, totalUsageLimit: e.target.value })} className={inputCls} placeholder="Unlimited" />
              </label>
              <label className={labelCls}>
                Per-customer usage limit (optional)
                <input type="number" min={1} value={form.perCustomerUsageLimit} onChange={(e) => setForm({ ...form, perCustomerUsageLimit: e.target.value })} className={inputCls} placeholder="Unlimited" />
              </label>
            </div>

            <div className="mt-4 space-y-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
              <label className="flex items-center gap-2.5 text-sm text-neutral-700">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4" />
                Active (accepted at checkout immediately)
              </label>
              <label className="flex items-center gap-2.5 text-sm text-neutral-700">
                <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} className="h-4 w-4" />
                Display this coupon on the website (public offers section / product pages)
              </label>
              <label className="flex items-center gap-2.5 text-sm text-neutral-700">
                <input type="checkbox" checked={form.firstOrderOnly} onChange={(e) => setForm({ ...form, firstOrderOnly: e.target.checked })} className="h-4 w-4" />
                First order only (customers with a previous paid order are rejected)
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={labelCls}>
                  Promotional headline (customer-facing)
                  <input value={form.promoHeadline} onChange={(e) => setForm({ ...form, promoHeadline: e.target.value })} className={inputCls} maxLength={120} placeholder="GET 10% OFF" />
                </label>
                <label className={labelCls}>
                  Display priority (higher shows first)
                  <input type="number" min={0} max={1000} value={form.displayPriority} onChange={(e) => setForm({ ...form, displayPriority: e.target.value })} className={inputCls} />
                </label>
              </div>
              <label className={labelCls}>
                Public description (customer-facing)
                <textarea value={form.publicDescription} onChange={(e) => setForm({ ...form, publicDescription: e.target.value })} className={cn(inputCls, 'h-16 resize-none')} maxLength={500} placeholder="Save on eligible orders above ₹1,499." />
              </label>

              <div>
                <span className={labelCls}>Applicable products (empty = all products)</span>
                <input
                  value={form.productSearch}
                  onChange={(e) => setForm({ ...form, productSearch: e.target.value })}
                  className={cn(inputCls, 'sm:max-w-xs')}
                  placeholder="Filter products…"
                />
                <div className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded border border-neutral-200 bg-white p-2">
                  {products
                    .filter((p) => !form.productSearch || p.name.toLowerCase().includes(form.productSearch.toLowerCase()))
                    .map((p) => (
                      <label key={p.id} className="flex items-center gap-2 text-sm text-neutral-700">
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedProductIds(e.target.checked ? [...selectedProductIds, p.id] : selectedProductIds.filter((id) => id !== p.id))
                          }
                          className="h-4 w-4"
                        />
                        {p.name} <span className="text-xs text-neutral-400">({p.slug})</span>
                      </label>
                    ))}
                  {products.length === 0 && <p className="p-2 text-xs text-neutral-500">Loading products…</p>}
                </div>
              </div>
            </div>

            {formError && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setEditing(null)} className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50">Cancel</button>
              <button type="button" disabled={busy} onClick={() => void submitForm()} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50">
                {busy ? 'Saving…' : editing === 'new' ? 'Create coupon' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---- Usage drawer ---- */}
      {usage && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setUsage(null)}>
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-neutral-900">Usage · {usage.coupon.code}</h3>
                <p className="mt-1 text-xs text-neutral-500">
                  Redemptions are recorded when an order is created; released when a payment fails, an attempt expires or an
                  admin cancels the order.
                </p>
              </div>
              <button type="button" onClick={() => setUsage(null)} className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50">Close</button>
            </div>
            {usage.report && (
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg border border-neutral-200 p-3"><div className="text-xs text-neutral-500">Total redemptions</div><div className="text-lg font-semibold">{usage.report.totalRedemptions}</div></div>
                <div className="rounded-lg border border-neutral-200 p-3"><div className="text-xs text-neutral-500">Active (kept)</div><div className="text-lg font-semibold">{usage.report.activeRedemptions}</div></div>
                <div className="rounded-lg border border-neutral-200 p-3"><div className="text-xs text-neutral-500">Discount given</div><div className="text-lg font-semibold">₹{usage.report.totalDiscountGivenRupees}</div></div>
                <div className="rounded-lg border border-neutral-200 p-3"><div className="text-xs text-neutral-500">Paid orders / revenue</div><div className="text-lg font-semibold">{usage.report.paidOrders} · ₹{usage.report.revenueFromPaidOrdersRupees}</div></div>
              </div>
            )}
            {usageError ? (
              <div className="mt-4"><ErrorBlock err={usageError} onRetry={() => void openUsage(usage.coupon)} /></div>
            ) : usage.rows.length === 0 ? (
              <div className="mt-4"><EmptyBlock title="No redemptions yet" hint="Usage appears here the first time an order is placed with this coupon." /></div>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Order</Th>
                    <Th>Email</Th>
                    <Th className="text-right">Discount</Th>
                    <Th>When</Th>
                    <Th>State</Th>
                  </tr>
                </thead>
                <tbody>
                  {usage.rows.map((r) => (
                    <tr key={r.id}>
                      <Td className="font-medium">{r.orderNumber}</Td>
                      <Td className="text-xs text-neutral-500">{r.email}</Td>
                      <Td className="text-right">₹{r.discountRupees}</Td>
                      <Td className="text-xs text-neutral-500">{formatDateTime(r.createdAt)}</Td>
                      <Td>
                        {r.status === 'RELEASED'
                          ? <Badge tone="neutral" >Released{r.releasedReason ? ` · ${r.releasedReason}` : ''}</Badge>
                          : <Badge tone="success">Redeemed</Badge>}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
