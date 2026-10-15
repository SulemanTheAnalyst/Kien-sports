import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminReturnRecord } from '../types';
import { Badge, Card, EmptyBlock, ErrorBlock, LoadingBlock, StatusBadge, Table, Td, Th, cn, errorMessage, formatINR, formatDate, useConfirm } from '../ui';

const RETURN_FILTERS = ['ALL', 'REQUESTED', 'APPROVED', 'RECEIVED', 'INSPECTED', 'REJECTED', 'COMPLETED'] as const;

/** Permitted next states per the backend return workflow. */
const NEXT: Record<string, string[]> = {
  REQUESTED: ['APPROVED', 'REJECTED'],
  APPROVED: ['RECEIVED'],
  RECEIVED: ['INSPECTED'],
  INSPECTED: ['COMPLETED'],
  REJECTED: [],
  COMPLETED: [],
};

/**
 * Returns & refunds. Marking a return COMPLETED creates the durable Refund
 * record server-side. Provider refund execution is a payment-provider
 * operation that the backend performs outside this panel; status is shown
 * from the recorded Refund rows.
 */
export function AdminReturnsPage() {
  const [items, setItems] = useState<AdminReturnRecord[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<(typeof RETURN_FILTERS)[number]>('REQUESTED');
  const [actionError, setActionError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    adminApi.returns
      .list({ status: statusFilter === 'ALL' ? undefined : statusFilter }, signal)
      .then(setItems)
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
  }, [statusFilter]);

  const applyStatus = async (rr: AdminReturnRecord, next: string) => {
    const ok = await confirm({
      title: `Set return to ${next}?`,
      message:
        next === 'COMPLETED'
          ? 'Completing this return creates a refund record of ' + formatINR(rr.refundAmountPaise / 100) + ' for this item. This is recorded permanently.'
          : next === 'REJECTED'
            ? 'Rejecting this request closes it. The decision is recorded on the return.'
            : 'The return status will be updated and recorded.',
      confirmLabel: 'Update return',
      danger: next === 'REJECTED',
    });
    if (!ok) return;
    setActionError(null);
    try {
      await adminApi.returns.update(rr.id, { status: next });
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Returns & Refunds</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Each request follows the backend-controlled workflow: request → approve → receive → inspect → complete.
          Completing a return creates the refund record; refund execution follows the payment provider's process.
        </p>
      </div>

      <Card>
        <div className="flex flex-wrap gap-1 border-b border-neutral-200 p-4">
          {RETURN_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium',
                statusFilter === s ? 'bg-neutral-900 text-white' : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-50',
              )}
            >
              {s === 'ALL' ? 'All' : s}
            </button>
          ))}
        </div>
        {actionError && <div className="mx-4 mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</div>}
        {loading && !items ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => load()} />
        ) : !items || items.length === 0 ? (
          <EmptyBlock title="No return requests" hint="Customers can request returns after delivery." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Return</Th>
                <Th>Order</Th>
                <Th>Item</Th>
                <Th>Reason</Th>
                <Th className="text-right">Refund</Th>
                <Th>Status</Th>
                <Th>Refund records</Th>
                <Th>Next step</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((rr) => {
                const item = rr.order.items.find((i) => i.id === rr.orderItemId);
                const next = NEXT[rr.status] ?? [];
                return (
                  <tr key={rr.id} className="hover:bg-neutral-50">
                    <Td>
                      <span className="text-xs text-neutral-500">Requested</span>
                      <div>{formatDate(rr.createdAt)}</div>
                    </Td>
                    <Td>
                      <Link to={`/studio/orders/${encodeURIComponent(rr.order.orderNumber)}`} className="font-medium text-neutral-900 hover:underline">
                        {rr.order.orderNumber}
                      </Link>
                    </Td>
                    <Td>
                      {item ? (
                        <>
                          {item.productName}
                          <div className="text-xs text-neutral-500">{item.sku} · {item.colorName} · qty {item.quantity}</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td className="max-w-xs"><span className="line-clamp-2">{rr.reason}</span></Td>
                    <Td className="text-right font-medium">{formatINR(rr.refundAmountPaise / 100)}</Td>
                    <Td><StatusBadge status={rr.status} /></Td>
                    <Td>
                      {rr.refunds.length === 0 ? (
                        <span className="text-xs text-neutral-500">None yet</span>
                      ) : (
                        rr.refunds.map((r) => (
                          <div key={r.id} className="text-xs">
                            {formatINR(r.amountPaise / 100)} · {r.provider} · <Badge tone={r.status === 'PROCESSED' ? 'success' : 'warning'}>{r.status}</Badge>
                          </div>
                        ))
                      )}
                    </Td>
                    <Td>
                      {next.length === 0 ? (
                        <span className="text-xs text-neutral-400">Closed</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {next.map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => void applyStatus(rr, n)}
                              className={cn(
                                'rounded-md px-3 py-1.5 text-xs font-medium',
                                n === 'REJECTED' ? 'border border-red-200 text-red-700 hover:bg-red-50' : 'bg-neutral-900 text-white hover:bg-neutral-800',
                              )}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
