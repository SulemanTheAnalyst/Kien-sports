import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminPaged, AdminPaymentRecord } from '../types';
import { Card, EmptyBlock, ErrorBlock, LoadingBlock, Pagination, StatusBadge, Table, Td, Th, cn, formatINR, formatDateTime } from '../ui';

const STATUS_FILTERS = ['ALL', 'CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED'] as const;

/**
 * Payment records (read-only). Payment status is written exclusively by the
 * verified provider workflow/webhook on the backend; this panel never marks
 * orders paid, and provider secrets stay server-side. Refunds are processed
 * through the Returns & Refunds module, which follows the backend's
 * return-to-refund flow.
 */
export function AdminPaymentsPage() {
  const [result, setResult] = useState<AdminPaged<AdminPaymentRecord> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>('ALL');
  const [page, setPage] = useState(1);
  const limit = 25;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    adminApi.payments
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
        <h1 className="text-xl font-semibold text-neutral-900">Payments</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Records from the payment provider integration. Transaction references are operational IDs only; no secret
          keys are ever exposed to this panel.
        </p>
      </div>

      <Card>
        <div className="flex flex-wrap gap-1 border-b border-neutral-200 p-4">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setStatus(s); setPage(1); }}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium',
                status === s ? 'bg-neutral-900 text-white' : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-50',
              )}
            >
              {s === 'ALL' ? 'All' : s}
            </button>
          ))}
        </div>
        {loading && !result ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => setPage(page)} />
        ) : !result || result.data.length === 0 ? (
          <EmptyBlock title="No payments found" hint="Payment records are created when customers check out." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Provider</Th>
                  <Th>Method</Th>
                  <Th className="text-right">Amount</Th>
                  <Th>Status</Th>
                  <Th>Transaction ref</Th>
                  <Th>Created</Th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((p) => (
                  <tr key={p.id} className="hover:bg-neutral-50">
                    <Td>
                      <Link to={`/studio/orders/${encodeURIComponent(p.orderNumber)}`} className="font-medium text-neutral-900 hover:underline">
                        {p.orderNumber}
                      </Link>
                    </Td>
                    <Td>{p.orderEmail}</Td>
                    <Td>{p.provider}</Td>
                    <Td>{p.method}</Td>
                    <Td className="text-right font-medium">{formatINR(p.amount)}</Td>
                    <Td><StatusBadge status={p.status} /></Td>
                    <Td className="text-xs text-neutral-500">{p.providerPaymentId ?? p.providerOrderId ?? '—'}</Td>
                    <Td>{formatDateTime(p.createdAt)}</Td>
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
