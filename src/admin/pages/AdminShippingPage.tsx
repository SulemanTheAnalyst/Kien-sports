import {useEffect, useState} from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminPaged, AdminShipmentRecord } from '../types';
import { Card, EmptyBlock, ErrorBlock, LoadingBlock, Pagination, StatusBadge, Table, Td, Th, cn, errorMessage, useConfirm } from '../ui';

const SHIPMENT_STATUSES = ['PENDING', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'EXCEPTION'] as const;

/**
 * Shipment management. Carrier and tracking are stored as data; KIEN's
 * carrier integrations plug into these records. Updating a shipment to
 * IN_TRANSIT / OUT_FOR_DELIVERY / DELIVERED also advances the order status
 * (server-side, with status events).
 */
export function AdminShippingPage() {
  const [result, setResult] = useState<AdminPaged<AdminShipmentRecord> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminShipmentRecord | null>(null);
  const [carrier, setCarrier] = useState('');
  const [tracking, setTracking] = useState('');
  const [newStatus, setNewStatus] = useState<string>('PENDING');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { confirm, confirmDialog } = useConfirm();
  const limit = 25;

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    adminApi.shipments
      .list({ status: statusFilter === 'ALL' ? undefined : statusFilter, page, limit }, signal)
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
  }, [statusFilter, page]);

  const openEdit = (s: AdminShipmentRecord) => {
    setEditing(s);
    setCarrier(s.carrier ?? '');
    setTracking(s.trackingNumber ?? '');
    setNewStatus(s.status);
    setActionError(null);
  };

  const submitEdit = async () => {
    if (!editing) return;
    const ok = await confirm({
      title: 'Update shipment?',
      message:
        newStatus === 'DELIVERED'
          ? 'Marking this shipment DELIVERED also marks the order DELIVERED (recorded in the order history).'
          : newStatus === 'IN_TRANSIT' || newStatus === 'OUT_FOR_DELIVERY'
            ? 'This also moves the order to SHIPPED (recorded in the order history).'
            : 'The shipment record will be updated.',
      confirmLabel: 'Save shipment',
    });
    if (!ok) return;
    setBusy(true);
    setActionError(null);
    try {
      await adminApi.shipments.update(editing.id, {
        carrier: carrier.trim() || undefined,
        trackingNumber: tracking.trim() || undefined,
        status: newStatus,
      });
      setEditing(null);
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Shipping</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Fulfilment tracking per order. Delivery status changes cascade to the order via the backend's transactional
          workflow.
        </p>
      </div>

      <Card>
        <div className="flex flex-wrap gap-1 border-b border-neutral-200 p-4">
          {['ALL', ...SHIPMENT_STATUSES].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium',
                statusFilter === s ? 'bg-neutral-900 text-white' : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-50',
              )}
            >
              {s === 'ALL' ? 'All' : s.replaceAll('_', ' ')}
            </button>
          ))}
        </div>
        {loading && !result ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => load()} />
        ) : !result || result.data.length === 0 ? (
          <EmptyBlock title="No shipments found" hint="Shipments are created by the order fulfilment workflow." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Carrier</Th>
                  <Th>Tracking</Th>
                  <Th>Status</Th>
                  <Th>Shipped</Th>
                  <Th>Delivered</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {result.data.map((s) => (
                  <tr key={s.id} className="hover:bg-neutral-50">
                    <Td>
                      <Link to={`/studio/orders/${encodeURIComponent(s.order.orderNumber)}`} className="font-medium text-neutral-900 hover:underline">
                        {s.order.orderNumber}
                      </Link>
                    </Td>
                    <Td>{s.order.email}</Td>
                    <Td>{s.carrier ?? '—'}</Td>
                    <Td className="text-xs text-neutral-600">{s.trackingNumber ?? '—'}</Td>
                    <Td><StatusBadge status={s.status} /></Td>
                    <Td className="text-xs text-neutral-500">{s.shippedAt ?? '—'}</Td>
                    <Td className="text-xs text-neutral-500">{s.deliveredAt ?? '—'}</Td>
                    <Td>
                      {s.provider ? <Link to={`/studio/orders/${encodeURIComponent(s.order.orderNumber)}`} className="underline text-xs">Manage shipment</Link> : <button type="button" onClick={() => openEdit(s)} className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50">Update</button>}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={result.page} limit={result.limit} total={result.total} onPage={setPage} />
          </>
        )}
      </Card>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-neutral-900">Update shipment · {editing.order.orderNumber}</h3>
            <div className="mt-4 space-y-3">
              <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500">
                Carrier
                <input value={carrier} onChange={(e) => setCarrier(e.target.value)} maxLength={80} placeholder="e.g. Delhivery, Bluedart" className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900" />
              </label>
              <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500">
                Tracking number
                <input value={tracking} onChange={(e) => setTracking(e.target.value)} maxLength={80} className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900" />
              </label>
              <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500">
                Shipment status
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900">
                  {SHIPMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>
                  ))}
                </select>
              </label>
              {actionError && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50">Cancel</button>
                <button type="button" disabled={busy} onClick={() => void submitEdit()} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50">
                  {busy ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
