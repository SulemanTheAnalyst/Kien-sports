import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminOrderRecord, AdminPaged } from '../types';
import { Card, EmptyBlock, ErrorBlock, LoadingBlock, Pagination, StatusBadge, Table, Td, Th, cn, formatINR, formatDateTime } from '../ui';

const ORDER_STATUSES = ['ALL', 'PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'] as const;

export function AdminOrdersPage() {
  const navigate = useNavigate();
  const [result, setResult] = useState<AdminPaged<AdminOrderRecord> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<(typeof ORDER_STATUSES)[number]>('ALL');
  const [page, setPage] = useState(1);
  const [orderNumber, setOrderNumber] = useState('');
  const limit = 25;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    adminApi.orders
      .list({ status: status === 'ALL' ? undefined : status, page, limit }, controller.signal)
      .then(setResult)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [status, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Orders</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Status transitions are validated by the backend; payment status can only be changed by the verified payment
          workflow.
        </p>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (orderNumber.trim()) navigate(`/studio/orders/${encodeURIComponent(orderNumber.trim())}`);
            }}
            className="flex gap-2"
          >
            <input
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="Open order by number…"
              className="w-56 rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900"
            />
            <button type="submit" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
              Open
            </button>
          </form>
          <div className="flex flex-wrap gap-1">
            {ORDER_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { setStatus(s); setPage(1); }}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium',
                  status === s ? 'bg-neutral-900 text-white' : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-50',
                )}
              >
                {s === 'ALL' ? 'All' : s.replaceAll('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {loading && !result ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => setPage(page)} />
        ) : !result || result.data.length === 0 ? (
          <EmptyBlock title="No orders found" hint="Orders appear here as customers check out." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Status</Th>
                  <Th>Payment</Th>
                  <Th className="text-right">Items</Th>
                  <Th className="text-right">Total</Th>
                  <Th>Placed</Th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((o) => (
                  <tr key={o.id} className="hover:bg-neutral-50">
                    <Td>
                      <Link to={`/studio/orders/${encodeURIComponent(o.orderNumber)}`} className="font-medium text-neutral-900 hover:underline">
                        {o.orderNumber}
                      </Link>
                    </Td>
                    <Td>{o.email}</Td>
                    <Td><StatusBadge status={o.status} /></Td>
                    <Td><StatusBadge status={o.paymentStatus} /></Td>
                    <Td className="text-right">{o.items.reduce((a, i) => a + i.quantity, 0)}</Td>
                    <Td className="text-right font-medium">{formatINR(o.totalPaise / 100)}</Td>
                    <Td>{formatDateTime(o.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={result.page} limit={result.limit} total={result.total} onPage={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
