import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShiprocketPanel } from './ShiprocketPanel';
import { OrderDocuments } from './OrderDocuments';
import { adminApi } from '../../services/adminApi';
import type { AdminOrderDetail } from '../types';
import { Card, CardHeader, ErrorBlock, LoadingBlock, StatusBadge, Table, Td, Th, cn, errorMessage, formatINR, formatDateTime, useConfirm } from '../ui';

/**
 * Permitted next statuses (UX hint only - the backend independently validates
 * every transition, including the rule that unpaid orders cannot move into
 * fulfilment states).
 */
const TRANSITIONS: Record<string, string[]> = {
  PENDING_PAYMENT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED: [],
};

interface AddressSnapshot {
  firstName?: string;
  lastName?: string;
  line1?: string;
  line2?: string | null;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
}

export function AdminOrderDetailPage() {
  const { orderNumber = '' } = useParams<{ orderNumber: string }>();
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [toStatus, setToStatus] = useState('');
  const [note, setNote] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { confirm, confirmDialog } = useConfirm();

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      adminApi.orders
        .detail(orderNumber, signal)
        .then((o) => {
          setOrder(o);
          setToStatus('');
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err);
        })
        .finally(() => setLoading(false));
    },
    [orderNumber],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const onSubmitTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !toStatus) return;
    const ok = await confirm({
      title: `Change order status to ${toStatus.replaceAll('_', ' ')}?`,
      message:
        toStatus === 'CANCELLED'
          ? 'Cancelling this order will release its reserved stock. This action is audit-logged and cannot be undone.'
          : 'This change is recorded in the order history and audit log. Please confirm.',
      confirmLabel: 'Change status',
      danger: toStatus === 'CANCELLED',
    });
    if (!ok) return;
    setActionError(null);
    setBusy(true);
    try {
      await adminApi.orders.transition(order.orderNumber, { toStatus, note: note.trim() || undefined });
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !order) return <LoadingBlock label="Loading order…" />;
  if (error) return <ErrorBlock err={error} onRetry={() => load()} />;
  if (!order) return null;

  const addr = (order.shippingAddress ?? {}) as AddressSnapshot;
  const nextStatuses = TRANSITIONS[order.status] ?? [];
  const canPrint = order.items.length > 0;

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/studio/orders" className="text-sm text-neutral-500 hover:text-neutral-900">← Orders</Link>
            <h1 className="text-xl font-semibold text-neutral-900">{order.orderNumber}</h1>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.paymentStatus} />
          </div>
          <p className="mt-1 text-sm text-neutral-500">
            Placed {formatDateTime(order.placedAt ?? order.createdAt)} · {order.email}
          </p>
        </div>
        {canPrint && (
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50 print:hidden"
          >
            Print packing slip
          </button>
        )}
      </div>

      {actionError && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700 print:hidden">{actionError}</div>}

      <OrderDocuments key={order.id} order={order} reload={() => load()} />
      <div className="print:hidden"><ShiprocketPanel key={order.id} order={order} reload={() => load()} /></div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 print:hidden">
        <Card className="xl:col-span-2">
          <CardHeader title="Items" />
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>SKU</Th>
                <Th>Variant</Th>
                <Th className="text-right">Qty</Th>
                <Th className="text-right">Unit</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <Td>
                    {item.productName}
                    <div className="text-xs text-neutral-500">{item.productSlug}</div>
                  </Td>
                  <Td>{item.sku}</Td>
                  <Td>{item.colorName}{item.size ? ` · ${item.size}` : ''}</Td>
                  <Td className="text-right">{item.quantity}</Td>
                  <Td className="text-right">{formatINR(item.unitPricePaise / 100)}</Td>
                  <Td className="text-right font-medium">{formatINR(item.lineTotalPaise / 100)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="space-y-1 border-t border-neutral-200 px-4 py-3 text-sm">
            <div className="flex justify-between text-neutral-600"><span>Subtotal</span><span>{formatINR(order.subtotalPaise / 100)}</span></div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between text-neutral-600"><span>Discount</span><span>−{formatINR(order.discountPaise / 100)}</span></div>
            )}
            <div className="flex justify-between text-neutral-600"><span>Shipping</span><span>{formatINR(order.shippingPaise / 100)}</span></div>
            {(order.codChargePaise ?? 0) > 0 && <div className="flex justify-between text-neutral-600"><span>COD charge</span><span>{formatINR((order.codChargePaise ?? 0) / 100)}</span></div>}
            {order.taxPaise > 0 && (
              <div className="flex justify-between text-neutral-600"><span>Tax</span><span>{formatINR(order.taxPaise / 100)}</span></div>
            )}
            <div className="flex justify-between pt-1 text-base font-semibold text-neutral-900"><span>Total</span><span>{formatINR(order.totalPaise / 100)}</span></div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Delivery Address" />
            <div className="space-y-1 px-5 py-4 text-sm text-neutral-700">
              <div className="font-medium text-neutral-900">{addr.firstName} {addr.lastName}</div>
              <div>{addr.line1}</div>
              {addr.line2 && <div>{addr.line2}</div>}
              <div>{addr.city}, {addr.state} {addr.pincode}</div>
              <div className="pt-1 text-neutral-600">Phone: {addr.phone ?? '—'}</div>
              <div className="pt-1 text-neutral-600">Email: {order.email}</div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Payments" />
            {order.payments.length === 0 ? (
              <p className="px-5 py-4 text-sm text-neutral-500">No payment records. Payment status changes only via the verified payment workflow (webhook), never from this panel.</p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {order.payments.map((p) => (
                  <li key={p.id} className="px-5 py-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{formatINR(p.amountPaise / 100)}</span>
                      <StatusBadge status={p.status} />
                    </div>
                    <div className="mt-1 text-xs text-neutral-500">
                      {p.provider} · {p.method}
                      {p.providerPaymentId ? ` · ${p.providerPaymentId}` : ''}
                    </div>
                    <div className="text-xs text-neutral-400">{formatDateTime(p.createdAt)}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Shipments" />
            {order.shipments.length === 0 ? (
              <p className="px-5 py-4 text-sm text-neutral-500">No shipments yet. Update carrier and tracking in the Shipping module.</p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {order.shipments.map((s) => (
                  <li key={s.id} className="px-5 py-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{s.carrier ?? 'Carrier not set'}</span>
                      <StatusBadge status={s.status} />
                    </div>
                    <div className="mt-1 text-xs text-neutral-500">{s.trackingNumber ?? 'No tracking number'}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 print:hidden">
        <Card>
          <CardHeader title="Update Status" />
          <div className="px-5 py-4">
            {nextStatuses.length === 0 ? (
              <p className="text-sm text-neutral-500">
                This order is in a terminal state ({order.status.replaceAll('_', ' ')}). No further transitions are permitted.
              </p>
            ) : (
              <form onSubmit={onSubmitTransition} className="space-y-3">
                <p className="text-xs text-neutral-500">
                  Invalid transitions are rejected by the server. Fulfilment states require a PAID order.
                </p>
                <div className="flex flex-wrap gap-2">
                  {nextStatuses.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setToStatus(s)}
                      className={cn(
                        'rounded-md px-3 py-1.5 text-xs font-medium',
                        toStatus === s ? 'bg-neutral-900 text-white' : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-50',
                      )}
                    >
                      {s.replaceAll('_', ' ')}
                    </button>
                  ))}
                </div>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Note (optional, recorded in history)"
                  maxLength={500}
                  className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
                />
                <button
                  type="submit"
                  disabled={!toStatus || busy}
                  className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-40"
                >
                  {busy ? 'Applying…' : 'Apply transition'}
                </button>
              </form>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Status History" />
          {order.statusEvents.length === 0 ? (
            <p className="px-5 py-4 text-sm text-neutral-500">No status changes recorded yet.</p>
          ) : (
            <ol className="divide-y divide-neutral-100">
              {order.statusEvents.map((ev) => (
                <li key={ev.id} className="flex items-start justify-between gap-4 px-5 py-3 text-sm">
                  <div>
                    <span className="text-neutral-500">{ev.fromStatus.replaceAll('_', ' ')}</span>
                    <span className="mx-2">→</span>
                    <span className="font-medium text-neutral-900">{ev.toStatus.replaceAll('_', ' ')}</span>
                    {ev.note && <div className="text-xs text-neutral-500">{ev.note}</div>}
                  </div>
                  <span className="whitespace-nowrap text-xs text-neutral-400">{formatDateTime(ev.createdAt)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      {/* Packing slip (print only) */}
      <div className="packing-slip-print hidden">
        <div className="mb-6 flex items-center justify-between border-b border-neutral-300 pb-4">
          <span className="text-2xl font-bold tracking-[0.3em]">KIEN</span>
          <span className="text-sm">Packing slip · {order.orderNumber}</span>
        </div>
        <div className="mb-6 text-sm">
          <div className="font-semibold">Deliver to:</div>
          <div>{addr.firstName} {addr.lastName}</div>
          <div>{addr.line1}{addr.line2 ? ', ' + addr.line2 : ''}</div>
          <div>{addr.city}, {addr.state} {addr.pincode}</div>
          <div>Phone: {addr.phone ?? '—'}</div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-300 text-left">
              <th className="py-2">Product</th>
              <th>SKU</th>
              <th>Variant</th>
              <th className="text-right">Qty</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-neutral-200">
                <td className="py-2">{item.productName}</td>
                <td>{item.sku}</td>
                <td>{item.colorName}{item.size ? ' · ' + item.size : ''}</td>
                <td className="text-right">{item.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-6 text-xs text-neutral-600">
          Placed {formatDateTime(order.placedAt ?? order.createdAt)} · Payment: {order.paymentStatus} · Order value {formatINR(order.totalPaise / 100)}
        </div>
      </div>
    </div>
  );
}
