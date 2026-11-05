import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../services/adminApi';
import type { AdminNotificationHistory, AdminSettings, AdminSystemHealth } from '../types';
import {
  Badge,
  Card,
  CardHeader,
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
  cn,
  errorMessage,
  formatDateTime,
  useConfirm,
} from '../ui';

/**
 * Settings: the e-commerce administration configuration centre. All values
 * live in the backend `BusinessSetting` store (never localStorage), are
 * validated server-side with strict schemas and every change is audit-logged.
 * Credentials never appear here: integrations report configured/not-configured
 * flags only, and secrets continue to live in environment variables.
 *
 * Guardrails preserved by design:
 *  - No setting can mark an unpaid prepaid order as paid or bypass payment
 *    verification (that path is webhook-only, in order.service).
 *  - The COD / prepaid lifecycle distinction is untouched.
 */

type SectionKey = 'general' | 'orders' | 'inventory' | 'checkout' | 'shippingReturns' | 'notifications';

const SECTIONS: { key: SectionKey; label: string; hint: string }[] = [
  { key: 'general', label: 'General', hint: 'Brand, contact & business identity' },
  { key: 'orders', label: 'Orders & Fulfilment', hint: 'Confirmation, dispatch, returns processing' },
  { key: 'inventory', label: 'Inventory', hint: 'Thresholds, alerts & adjustment rules' },
  { key: 'checkout', label: 'Payments & Checkout', hint: 'COD availability, shipping fees' },
  { key: 'shippingReturns', label: 'Shipping & Returns', hint: 'Policies, windows & refunds' },
  { key: 'notifications', label: 'Notifications & Email', hint: 'Alerts, test email, history' },
];

const inputCls = 'mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900';
const labelCls = 'block text-xs font-medium uppercase tracking-wider text-neutral-500';

/** Editable draft of a deep-cloned settings object. */
const clone = (s: AdminSettings): AdminSettings => JSON.parse(JSON.stringify(s));

export function AdminSettingsPage() {
  const { user } = useAuth();
  const { confirm, confirmDialog } = useConfirm();
  const [saved, setSaved] = useState<AdminSettings | null>(null);
  const [draft, setDraft] = useState<AdminSettings | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [tab, setTab] = useState<'business' | SectionKey | 'security' | 'system'>('general');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'ok' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [health, setHealth] = useState<AdminSystemHealth | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const healthRequestId = useRef(0);

  const [history, setHistory] = useState<AdminNotificationHistory | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [testEmailTo, setTestEmailTo] = useState('');
  const [testEmailMsg, setTestEmailMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = (signal?: AbortSignal) => {
    adminApi.settings
      .get(signal)
      .then((s) => { setSaved(s); setDraft(clone(s)); })
      .catch((err) => { if (!(err instanceof DOMException && err.name === 'AbortError')) setError(err); });
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, []);

  const refreshSystemHealth = useCallback(async (signal?: AbortSignal) => {
  const requestId = ++healthRequestId.current;

  setHealthLoading(true);
  setHealthError(null);

  try {
    const result = await adminApi.settings.systemHealth(signal);

    if (!signal?.aborted && requestId === healthRequestId.current) {
      setHealth(result);
    }
  } catch (err) {
    if (!signal?.aborted && requestId === healthRequestId.current) {
      setHealthError(errorMessage(err));
    }
  } finally {
    if (!signal?.aborted && requestId === healthRequestId.current) {
      setHealthLoading(false);
    }
  }
}, []);

useEffect(() => {
  if (tab !== 'system') return;

  const controller = new AbortController();

  void refreshSystemHealth(controller.signal);

  setHistoryError(null);

  adminApi.settings
    .notificationHistory({ limit: 25 }, controller.signal)
    .then((result) => {
      if (!controller.signal.aborted) setHistory(result);
    })
    .catch((err) => {
      if (!controller.signal.aborted) {
        setHistoryError(errorMessage(err));
      }
    });

  return () => {
    controller.abort();
    healthRequestId.current += 1;
  };
}, [tab, refreshSystemHealth]);

  const dirty = !!saved && !!draft && JSON.stringify(saved) !== JSON.stringify(draft);

  const set = <K extends SectionKey>(section: K, patch: Partial<AdminSettings[K]>) => {
    setDraft((d) => (d ? { ...d, [section]: { ...d[section], ...patch } } : d));
    setSaveState('idle');
    setSaveMessage(null);
  };

  const save = async () => {
    if (!saved || !draft) return;
    const changed: Record<string, unknown> = {};
    for (const section of Object.keys(saved) as SectionKey[]) {
      if (JSON.stringify(saved[section]) !== JSON.stringify(draft[section])) {
        changed[section] = draft[section];
      }
    }
    if (Object.keys(changed).length === 0) return;
    setBusy(true);
    setSaveState('saving');
    try {
      const updated = await adminApi.settings.update(changed as Partial<AdminSettings>);
      setSaved(updated);
      setDraft(clone(updated));
      setSaveState('ok');
      setSaveMessage('Settings saved. Changes take effect on the backend immediately.');
    } catch (err) {
      setSaveState('error');
      setSaveMessage(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    if (saved) setDraft(clone(saved));
    setSaveState('idle');
    setSaveMessage(null);
  };

  const sendTestEmail = async () => {
    setTestEmailMsg(null);
    if (!testEmailTo.trim()) return;
    const ok = await confirm({
      title: 'Send a test email?',
      message: `A real email will be sent to ${testEmailTo.trim()} through the configured Resend service.`,
      confirmLabel: 'Send test email',
    });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await adminApi.settings.sendTestEmail(testEmailTo.trim());
      setTestEmailMsg(r.accepted ? 'Test email accepted by the email provider — check the inbox.' : `The email was not accepted: ${r.error ?? 'provider not configured (no Resend API key set).'}`);
    } catch (err) {
      setTestEmailMsg(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return <ErrorBlock err={error} onRetry={() => load()} />;
  }
  if (!draft || !saved) {
    return <LoadingBlock label="Loading settings…" />;
  }

  const TABS: { key: typeof tab; label: string }[] = [
    ...SECTIONS.map((s) => ({ key: s.key as typeof tab, label: s.label })),
    { key: 'security', label: 'Users & Security' },
    { key: 'system', label: 'Integrations & Health' },
  ];

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Settings</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Business configuration for KIEN Sports. Values are stored securely on the backend, validated server-side
            and audit-logged; the frontend is never the source of truth.
          </p>
        </div>
        {saveState === 'ok' && <Badge tone="success">Saved</Badge>}
        {dirty && <Badge tone="warning">Unsaved changes</Badge>}
      </div>

      {/* Sticky save bar */}
      <div className="sticky top-0 z-20 -mx-1 flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex-1 text-xs text-neutral-500">
          {saveMessage ?? 'Edits apply only after you save. Sensitive changes are audit-logged.'}
        </div>
        <button type="button" onClick={cancel} disabled={!dirty || busy} className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-40">Cancel</button>
        <button type="button" onClick={() => void save()} disabled={!dirty || busy} className={cn('rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-40', saveState === 'error' ? 'bg-red-700' : 'bg-neutral-900 hover:bg-neutral-800')}>
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]">
        {/* Section nav */}
        <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="Settings sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                'whitespace-nowrap rounded-md px-3 py-2 text-left text-sm font-medium',
                tab === t.key ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100',
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="space-y-6">
          {/* ---- General ---- */}
          {tab === 'general' && (
            <Card>
              <CardHeader title="General Business Settings" />
              <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
                <label className={labelCls}>Brand name
                  <input value={draft.general.brandName} onChange={(e) => set('general', { brandName: e.target.value })} className={inputCls} maxLength={80} />
                </label>
                <label className={labelCls}>Registered company name
                  <input value={draft.general.registeredCompanyName} onChange={(e) => set('general', { registeredCompanyName: e.target.value })} className={inputCls} maxLength={160} placeholder="Verify with the business before publishing" />
                </label>
                <label className={labelCls}>Business logo URL
                  <input value={draft.general.logoUrl} onChange={(e) => set('general', { logoUrl: e.target.value })} className={inputCls} maxLength={500} />
                </label>
                <label className={labelCls}>Support email
                  <input type="email" value={draft.general.supportEmail} onChange={(e) => set('general', { supportEmail: e.target.value })} className={inputCls} />
                </label>
                <label className={labelCls}>Customer service phone
                  <input value={draft.general.supportPhone} onChange={(e) => set('general', { supportPhone: e.target.value })} className={inputCls} maxLength={30} />
                </label>
                <label className={labelCls}>Website URL
                  <input value={draft.general.websiteUrl} onChange={(e) => set('general', { websiteUrl: e.target.value })} className={inputCls} />
                </label>
                <label className={labelCls}>Currency
                  <input value={draft.general.currency} onChange={(e) => set('general', { currency: e.target.value })} className={inputCls} maxLength={8} />
                </label>
                <label className={labelCls}>Time zone
                  <input value={draft.general.timezone} onChange={(e) => set('general', { timezone: e.target.value })} className={inputCls} maxLength={60} />
                </label>
                <label className={cn(labelCls, 'sm:col-span-2')}>Business address
                  <textarea value={draft.general.businessAddress} onChange={(e) => set('general', { businessAddress: e.target.value })} className={cn(inputCls, 'h-20 resize-none')} maxLength={400} />
                </label>
                <label className={cn(labelCls, 'sm:col-span-2')}>Tax registration details (GSTIN, etc.)
                  <input value={draft.general.taxRegistration} onChange={(e) => set('general', { taxRegistration: e.target.value })} className={inputCls} maxLength={120} placeholder="Enter only verified registration details" />
                </label>
              </div>
            </Card>
          )}

          {/* ---- Orders ---- */}
          {tab === 'orders' && (
            <Card>
              <CardHeader title="Order & Fulfilment Settings" />
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className={labelCls}>Order preparation time (days)
                    <input type="number" min={0} max={90} value={draft.orders.orderPrepTimeDays} onChange={(e) => set('orders', { orderPrepTimeDays: Number(e.target.value) })} className={inputCls} />
                  </label>
                  <label className={labelCls}>Return processing (days)
                    <input type="number" min={0} max={180} value={draft.orders.returnProcessingDays} onChange={(e) => set('orders', { returnProcessingDays: Number(e.target.value) })} className={inputCls} />
                  </label>
                </div>
                <div className="space-y-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                  <Toggle label="Customer order confirmation emails" checked={draft.orders.sendOrderConfirmationEmails} onChange={(v) => set('orders', { sendOrderConfirmationEmails: v })} />
                  <Toggle label="Business new-order alerts" checked={draft.orders.sendBusinessOrderAlerts} onChange={(v) => set('orders', { sendBusinessOrderAlerts: v })} />
                  <Toggle label="Dispatch (shipped) emails" checked={draft.orders.sendDispatchEmails} onChange={(v) => set('orders', { sendDispatchEmails: v })} />
                </div>
                <label className={labelCls}>Order cancellation policy note
                  <textarea value={draft.orders.cancellationPolicyNote} onChange={(e) => set('orders', { cancellationPolicyNote: e.target.value })} className={cn(inputCls, 'h-20 resize-none')} maxLength={1000} placeholder="Describe the business's approved cancellation policy." />
                </label>
                <p className="text-xs text-neutral-400">
                  Payment verification can never be bypassed by these settings: prepaid orders are only confirmed by the
                  verified payment-gateway webhook, and COD orders only become PAID through the recorded cash-collection step.
                </p>
              </div>
            </Card>
          )}

          {/* ---- Inventory ---- */}
          {tab === 'inventory' && (
            <Card>
              <CardHeader title="Inventory Settings" />
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className={labelCls}>Low-stock threshold default (for new products)
                    <input type="number" min={0} value={draft.inventory.lowStockThresholdDefault} onChange={(e) => set('inventory', { lowStockThresholdDefault: Number(e.target.value) })} className={inputCls} />
                  </label>
                  <label className={labelCls}>Inventory alert recipient email
                    <input type="email" value={draft.inventory.alertRecipientsEmail} onChange={(e) => set('inventory', { alertRecipientsEmail: e.target.value })} className={inputCls} placeholder="Falls back to the business notification email" />
                  </label>
                </div>
                <div className="space-y-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                  <Toggle label="Low-stock email alerts (on stock adjustments)" checked={draft.inventory.lowStockEmailAlerts} onChange={(v) => set('inventory', { lowStockEmailAlerts: v })} />
                  <Toggle label="Out-of-stock purchase restriction" checked={draft.inventory.outOfStockPurchaseRestricted} onChange={(v) => set('inventory', { outOfStockPurchaseRestricted: v })} hint="When on, out-of-stock variants cannot be added to the bag." />
                  <Toggle label="Require a reason for every stock adjustment" checked={draft.inventory.adjustmentReasonRequired} onChange={(v) => set('inventory', { adjustmentReasonRequired: v })} hint="The Inventory page always asks for a reason; this enforces it server-side too." />
                </div>
                <p className="text-xs text-neutral-400">
                  Actual stock quantities and SKU-level adjustments stay in the Inventory section; all stock changes remain
                  transactional with movement history.
                </p>
              </div>
            </Card>
          )}

          {/* ---- Checkout ---- */}
          {tab === 'checkout' && (
            <Card>
              <CardHeader title="Payments & Checkout" />
              <div className="space-y-4 p-5">
                <div className="space-y-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                  <Toggle label="Cash on Delivery available" checked={draft.checkout.codEnabled} onChange={(v) => set('checkout', { codEnabled: v })} />
                  <Toggle label="Prepaid (online payment) available" checked={draft.checkout.prepaidEnabled} onChange={(v) => set('checkout', { prepaidEnabled: v })} />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className={labelCls}>Minimum COD order value (₹, 0 = none)
                    <input type="number" min={0} value={draft.checkout.codMinOrderRupees} onChange={(e) => set('checkout', { codMinOrderRupees: Number(e.target.value) })} className={inputCls} />
                  </label>
                  <label className={labelCls}>Maximum COD order value (₹, 0 = none)
                    <input type="number" min={0} value={draft.checkout.codMaxOrderRupees} onChange={(e) => set('checkout', { codMaxOrderRupees: Number(e.target.value) })} className={inputCls} />
                  </label>
                  <label className={labelCls}>Flat shipping fee (₹)
                    <input type="number" min={0} value={draft.checkout.flatShippingRupees} onChange={(e) => set('checkout', { flatShippingRupees: Number(e.target.value) })} className={inputCls} />
                  </label>
                  <label className={labelCls}>Free shipping threshold (₹)
                    <input type="number" min={0} value={draft.checkout.freeShippingThresholdRupees} onChange={(e) => set('checkout', { freeShippingThresholdRupees: Number(e.target.value) })} className={inputCls} />
                  </label>
                </div>
                <p className="text-xs text-neutral-400">
                  Shipping is calculated on the pre-discount merchandise subtotal and enforced by the backend; the storefront
                  displays exactly what the backend charges. Payment amounts are always computed server-side — the browser
                  never supplies a price, discount or payment amount.
                </p>
              </div>
            </Card>
          )}

          {/* ---- Shipping & Returns ---- */}
          {tab === 'shippingReturns' && (
            <Card>
              <CardHeader title="Shipping & Returns" />
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className={labelCls}>Default handling time (days)
                    <input type="number" min={0} max={90} value={draft.shippingReturns.handlingTimeDays} onChange={(e) => set('shippingReturns', { handlingTimeDays: Number(e.target.value) })} className={inputCls} />
                  </label>
                  <label className={labelCls}>Return window (days)
                    <input type="number" min={0} max={365} value={draft.shippingReturns.returnWindowDays} onChange={(e) => set('shippingReturns', { returnWindowDays: Number(e.target.value) })} className={inputCls} />
                  </label>
                  <label className={labelCls}>Refund processing (days)
                    <input type="number" min={0} max={180} value={draft.shippingReturns.refundProcessingDays} onChange={(e) => set('shippingReturns', { refundProcessingDays: Number(e.target.value) })} className={inputCls} />
                  </label>
                </div>
                <Toggle label="Customer return-request notifications" checked={draft.shippingReturns.sendReturnRequestNotifications} onChange={(v) => set('shippingReturns', { sendReturnRequestNotifications: v })} />
                <label className={labelCls}>Shipping policy
                  <textarea value={draft.shippingReturns.shippingPolicy} onChange={(e) => set('shippingReturns', { shippingPolicy: e.target.value })} className={cn(inputCls, 'h-24 resize-none')} maxLength={4000} placeholder="Enter the business-approved shipping policy. Nothing is invented by default." />
                </label>
                <label className={labelCls}>Return eligibility rules
                  <textarea value={draft.shippingReturns.returnEligibilityRules} onChange={(e) => set('shippingReturns', { returnEligibilityRules: e.target.value })} className={cn(inputCls, 'h-24 resize-none')} maxLength={4000} placeholder="Enter the approved return eligibility rules." />
                </label>
              </div>
            </Card>
          )}

          {/* ---- Notifications ---- */}
          {tab === 'notifications' && (
            <>
              <Card>
                <CardHeader title="Notifications & Email" />
                <div className="space-y-4 p-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className={labelCls}>Business notification email
                      <input type="email" value={draft.notifications.businessNotificationEmail} onChange={(e) => set('notifications', { businessNotificationEmail: e.target.value })} className={inputCls} placeholder="ops@kiensports.com" />
                    </label>
                    <label className={labelCls}>Customer support email
                      <input type="email" value={draft.notifications.supportEmail} onChange={(e) => set('notifications', { supportEmail: e.target.value })} className={inputCls} />
                    </label>
                  </div>
                  <div className="space-y-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                    <Toggle label="New order notifications" checked={draft.notifications.notifyNewOrder} onChange={(v) => set('notifications', { notifyNewOrder: v })} />
                    <Toggle label="Payment failure notifications" checked={draft.notifications.notifyPaymentFailure} onChange={(v) => set('notifications', { notifyPaymentFailure: v })} />
                    <Toggle label="Low stock notifications" checked={draft.notifications.notifyLowStock} onChange={(v) => set('notifications', { notifyLowStock: v })} />
                    <Toggle label="Contact form notifications" checked={draft.notifications.notifyContactForm} onChange={(v) => set('notifications', { notifyContactForm: v })} />
                    <Toggle label="Return request notifications" checked={draft.notifications.notifyReturnRequest} onChange={(v) => set('notifications', { notifyReturnRequest: v })} />
                    <Toggle label="Customer confirmation emails" checked={draft.notifications.sendCustomerOrderEmails} onChange={(v) => set('notifications', { sendCustomerOrderEmails: v })} />
                  </div>
                  <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                    <Toggle
                      label="Cart activity notifications (privacy-conscious)"
                      checked={draft.notifications.notifyCartActivity}
                      onChange={(v) => set('notifications', { notifyCartActivity: v })}
                      hint="One aggregate notification per variant per window — never per add-to-cart, and guests never get invented identities."
                    />
                    <label className={cn(labelCls, 'mt-3 max-w-xs')}>
                      Cart activity window (minutes)
                      <input type="number" min={5} max={1440} value={draft.notifications.cartActivityWindowMinutes} onChange={(e) => set('notifications', { cartActivityWindowMinutes: Number(e.target.value) })} className={inputCls} />
                    </label>
                  </div>
                  <div className="rounded-lg border border-neutral-200 p-4">
                    <span className={labelCls}>Test email</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <input type="email" value={testEmailTo} onChange={(e) => setTestEmailTo(e.target.value)} placeholder="recipient@example.com" className={cn(inputCls, 'max-w-xs')} />
                      <button type="button" disabled={busy || !testEmailTo.trim()} onClick={() => void sendTestEmail()} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-40">
                        Send test email
                      </button>
                    </div>
                    {testEmailMsg && <p className="mt-2 text-xs text-neutral-600">{testEmailMsg}</p>}
                    <p className="mt-2 text-xs text-neutral-400">Sent through the configured Resend service via a secure, rate-limited admin endpoint.</p>
                  </div>
                </div>
              </Card>
              <Card>
                <CardHeader title="Notification Event History" />
                {historyError ? (
                  <div className="p-5">
                    <p className="text-sm text-red-600">
                      Unable to load notification history: {historyError}
                    </p>
                  </div>
                ) : history ? (
                  <div className="p-5">
                    <div className="mb-4 flex flex-wrap gap-4 text-xs text-neutral-500">
                      <span>Last successful send: <strong className="text-neutral-700">{history.summary.lastSuccessfulSendAt ? formatDateTime(history.summary.lastSuccessfulSendAt) : 'never'}</strong></span>
                      {history.summary.lastError && <span className="text-red-600">Last error ({history.summary.lastError.type}): {history.summary.lastError.error}</span>}
                    </div>
                    {history.data.length === 0 ? (
                      <EmptyBlock title="No notification events yet" />
                    ) : (
                      <ul className="divide-y divide-neutral-100">
                        {history.data.map((e) => (
                          <li key={e.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                            <Badge tone={e.status === 'SENT' ? 'success' : e.status === 'PENDING' ? 'warning' : 'danger'}>{e.status}</Badge>
                            <span className="font-medium">{e.type}</span>
                            <span className="text-xs text-neutral-500">{formatDateTime(e.createdAt)} · {e.attempts} attempt(s)</span>
                            {e.lastError && <span className="truncate text-xs text-red-600">{e.lastError}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <LoadingBlock />
                )}
              </Card>
            </>
          )}

          {/* ---- Users & Security ---- */}
          {tab === 'security' && (
            <>
              <Card>
                <CardHeader title="Your Account" />
                <div className="space-y-2 px-5 py-4 text-sm">
                  <div className="flex justify-between"><span className="text-neutral-500">Name</span><span className="font-medium">{user?.firstName} {user?.lastName}</span></div>
                  <div className="flex justify-between"><span className="text-neutral-500">Email</span><span className="font-medium">{user?.email}</span></div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500">Roles</span>
                    <span className="flex gap-1">{user?.roles.map((r) => <Badge key={r} tone={r === 'ADMIN' ? 'dark' : 'neutral'}>{r}</Badge>)}</span>
                  </div>
                  <p className="pt-2 text-xs text-neutral-500">
                    Profile details and password are managed in the <Link to="/account" className="underline">customer account area</Link> (existing
                    authentication flows: password reset via the verified email flow).
                  </p>
                </div>
              </Card>
              <Card>
                <CardHeader title="Security Model" />
                <ul className="list-inside list-disc space-y-1.5 px-5 py-4 text-sm text-neutral-600">
                  <li>Admin access requires the ADMIN role, verified by the server on every request — not just hidden navigation.</li>
                  <li>The access token lives in memory only; refresh uses the httpOnly cookie set by the backend.</li>
                  <li>Sensitive administrative operations ask for confirmation and are audit-logged (see the Audit Logs section).</li>
                  <li>Role management is not exposed as a UI feature: roles are an explicitly authorized backend operation, and the admin UI never claims otherwise.</li>
                  <li>Payment status changes are only possible through the verified payment webhook workflow.</li>
                  <li>Inventory changes are transactional, recorded as movements, and can never make stock negative.</li>
                </ul>
              </Card>
            </>
          )}

          {/* ---- Integrations & Health ---- */}
          {tab === 'system' && (
            <>
              <Card>
                <CardHeader title="Integrations & System Health" />

                <div className="space-y-3 p-5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-neutral-500">
                      Configuration and health checks reported by the backend.
                    </p>

                    <button
                      type="button"
                      onClick={() => void refreshSystemHealth()}
                      disabled={healthLoading}
                      className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50 disabled:opacity-50"
                    >
                      {healthLoading ? 'Refreshing…' : 'Refresh'}
                    </button>
                  </div>

                  {healthError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                      <p className="font-medium text-red-700">
                        Unable to load system health
                      </p>
                      <p className="mt-1 text-xs text-red-600">{healthError}</p>
                      <button
                        type="button"
                        onClick={() => void refreshSystemHealth()}
                        className="mt-3 rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {healthLoading && !health && <LoadingBlock />}

                  {health && (
                    <>
                      <HealthRow
                        name="Backend API"
                        status={health.api.status}
                        note={`Environment: ${health.api.environment}`}
                      />

                      <HealthRow
                        name="Database"
                        status={health.database.status}
                      />

                      <HealthRow
                        name="Resend transactional email"
                        status={health.email.status}
                        note={health.email.note}
                      />

                      {health.email.issues.length > 0 && (
                        <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                          <p className="font-medium">Email configuration issues</p>
                          <ul className="mt-1 list-inside list-disc">
                            {health.email.issues.map((issue) => (
                              <li key={issue}>{issue}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {health.email.lastSuccessfulSendAt && (
                        <p className="text-xs text-neutral-500">
                          Last successful email:{' '}
                          {formatDateTime(health.email.lastSuccessfulSendAt)}
                        </p>
                      )}

                      <HealthRow
                        name={`Payments (${health.payments.provider})`}
                        status={health.payments.status}
                        note={health.payments.note}
                      />

                      <HealthRow
                        name="Product media storage"
                        status={health.productMediaStorage.status}
                        note={health.productMediaStorage.note}
                      />

                      <HealthRow
                        name="Shipping provider (Shiprocket)"
                        status={health.shippingProvider.status}
                        note={health.shippingProvider.note}
                      />

                      <HealthRow
                        name="Backups"
                        status={health.backups.status}
                        note={health.backups.note}
                      />

                      <HealthRow
                        name="Business notification email"
                        status={health.businessNotificationEmail.status}
                        note={`Configuration source: ${health.businessNotificationEmail.source}`}
                      />

                      <p className="border-t border-neutral-100 pt-3 text-xs text-neutral-400">
                        CONFIGURED means credentials or settings are present. It does not
                        confirm live connectivity. No credentials or secrets are returned
                        to the browser.
                      </p>
                    </>
                  )}
                </div>
              </Card>
              <Card>
                <CardHeader title="Panel Configuration" />
                <div className="space-y-2 px-5 py-4 text-sm">
                  <p className="text-xs text-neutral-500">
                    No server-side secrets (database credentials, JWT signing keys, payment keys) are present in the
                    frontend environment. Authorization for every admin operation is enforced by the backend.
                  </p>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex items-start gap-2.5 text-sm text-neutral-700">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4" />
      <span>
        {label}
        {hint && <span className="block text-xs text-neutral-400">{hint}</span>}
      </span>
    </label>
  );
}

function HealthRow({
  name,
  status,
  note,
}: {
  name: string;
  status: string;
  note?: string;
}) {
  const tones: Record<string, string> = {
    CONNECTED: 'bg-emerald-500',
    CONFIGURED: 'bg-blue-500',
    HISTORICAL_SUCCESS: 'bg-blue-500',
    DISABLED: 'bg-neutral-400',
    NOT_CONFIGURED: 'bg-amber-500',
    CONFIGURATION_REQUIRED: 'bg-amber-500',
    UNKNOWN: 'bg-neutral-400',
    ERROR: 'bg-red-500',
  };

  const tone = tones[status] ?? 'bg-neutral-400';

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-neutral-200 px-4 py-3">
      <div className="min-w-0">
        <span className="font-medium text-neutral-700">{name}</span>

        {note && (
          <span className="mt-1 block text-xs text-neutral-500">
            {note}
          </span>
        )}
      </div>

      <span className="flex shrink-0 items-center gap-2">
        <span className={cn('h-2 w-2 rounded-full', tone)} />
        <span className="text-xs font-medium text-neutral-600">
          {status.replace(/_/g, ' ').toLowerCase()}
        </span>
      </span>
    </div>
  );
}
