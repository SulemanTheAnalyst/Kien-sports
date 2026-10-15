import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminDashboardSummary } from '../types';
import { Card, CardHeader, EmptyBlock, ErrorBlock, LoadingBlock, StatCard, Table, Td, Th, formatINR } from '../ui';

/**
 * Business reports from real aggregated backend data.
 * - Revenue figures: PAID, non-cancelled orders only.
 * - Refunds: PROCESSED refund records.
 * - Sales by day: last 30 days of paid, non-cancelled orders.
 */
export function AdminReportsPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    adminApi.dashboard
      .summary(controller.signal)
      .then(setSummary)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading && !summary) return <LoadingBlock label="Building reports…" />;
  if (error) return <ErrorBlock err={error} />;
  if (!summary) return null;

  const maxRevenue = Math.max(1, ...summary.salesByDay.map((d) => d.revenue));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Reports & Analytics</h1>
        <p className="mt-1 text-sm text-neutral-500">
          All figures are computed server-side from real order, payment and refund records. Cancelled orders, pending
          and failed payments are excluded from revenue; refunds are deducted from net sales.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Gross Sales (paid)" value={formatINR(summary.sales.grossSales)} hint={`${summary.sales.paidOrders} orders`} />
        <StatCard label="Refunds Total" value={formatINR(summary.sales.refundsTotal)} hint="Processed refunds" />
        <StatCard label="Net Sales" value={formatINR(summary.sales.netSales)} hint="Gross minus refunds" />
        <StatCard label="Registered Customers" value={summary.customers.total} />
      </div>

      <Card>
        <CardHeader title="Sales by Day (last 30 days)" />
        {summary.salesByDay.length === 0 ? (
          <EmptyBlock title="No paid orders in the last 30 days" />
        ) : (
          <div className="flex items-end gap-1 overflow-x-auto px-5 pb-5 pt-8" style={{ height: 220 }}>
            {summary.salesByDay.map((d) => (
              <div key={d.date} className="group relative flex min-w-[28px] flex-1 flex-col items-center justify-end self-stretch">
                <div
                  className="w-full max-w-[32px] rounded-t bg-neutral-900 transition-colors group-hover:bg-neutral-700"
                  style={{ height: `${Math.max(4, (d.revenue / maxRevenue) * 150)}px` }}
                  title={`${d.date}: ${formatINR(d.revenue)} · ${d.orders} order(s)`}
                />
                <span className="mt-2 text-[10px] text-neutral-400">{d.date.slice(8)}</span>
              </div>
            ))}
          </div>
        )}
        <p className="px-5 pb-4 text-xs text-neutral-500">
          Bar chart of daily revenue from paid, non-cancelled orders. Hover a bar for the exact amount.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Orders by Status" />
          <Table>
            <thead>
              <tr><Th>Status</Th><Th className="text-right">Orders</Th></tr>
            </thead>
            <tbody>
              {Object.entries(summary.orders.byStatus).map(([status, count]) => (
                <tr key={status}>
                  <Td>{status.replaceAll('_', ' ')}</Td>
                  <Td className="text-right font-medium">{count}</Td>
                </tr>
              ))}
              <tr className="bg-neutral-50">
                <Td className="font-semibold">Total</Td>
                <Td className="text-right font-semibold">{summary.orders.total}</Td>
              </tr>
            </tbody>
          </Table>
        </Card>

        <Card>
          <CardHeader title="Best-Selling Products" />
          {summary.bestSellers.length === 0 ? (
            <EmptyBlock title="No sales yet" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>SKU</Th>
                  <Th className="text-right">Units</Th>
                  <Th className="text-right">Revenue</Th>
                </tr>
              </thead>
              <tbody>
                {summary.bestSellers.map((b) => (
                  <tr key={b.sku ?? b.productId ?? b.productName}>
                    <Td>
                      {b.productSlug ? (
                        <Link to={`/products/${b.productSlug}`} className="font-medium text-neutral-900 hover:underline">{b.productName}</Link>
                      ) : (
                        b.productName
                      )}
                    </Td>
                    <Td>{b.sku ?? '—'}</Td>
                    <Td className="text-right">{b.unitsSold}</Td>
                    <Td className="text-right font-medium">{formatINR(b.revenue)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader title="Inventory Levels & Alerts" />
        {summary.lowStockItems.length === 0 ? (
          <EmptyBlock title="No low-stock variants" hint="All variants are above their low-stock thresholds." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>SKU</Th>
                <Th className="text-right">Available</Th>
                <Th className="text-right">Threshold</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {summary.lowStockItems.map((i) => (
                <tr key={i.sku}>
                  <Td>{i.product}</Td>
                  <Td className="font-medium">{i.sku}</Td>
                  <Td className="text-right">{i.availableQty}</Td>
                  <Td className="text-right">{i.threshold}</Td>
                  <Td>
                    <Link to="/studio/inventory" className="text-xs font-medium text-neutral-600 hover:text-neutral-900">
                      Adjust stock →
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
