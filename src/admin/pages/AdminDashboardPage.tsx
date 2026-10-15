import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminDashboardSummary } from '../types';
import { Card, CardHeader, EmptyBlock, ErrorBlock, LoadingBlock, StatCard, StatusBadge, Table, Td, Th, formatINR, formatDateTime } from '../ui';

export function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    adminApi.dashboard
      .summary(signal)
      .then((s) => setSummary(s))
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
  }, []);

  if (loading && !summary) return <LoadingBlock label="Loading dashboard…" />;
  if (error) return <ErrorBlock err={error} onRetry={() => load()} />;
  if (!summary) return null;

  const s = summary;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Live operational data. Financial figures count only orders with verified PAID payments, excluding cancelled
          orders; refunds are deducted for net sales.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Orders" value={s.orders.total} hint={`${s.orders.pendingFulfilment} awaiting processing`} />
        <StatCard label="Gross Sales" value={formatINR(s.sales.grossSales)} hint={`${s.sales.paidOrders} paid orders`} />
        <StatCard label="Net Sales" value={formatINR(s.sales.netSales)} hint={`Refunds: ${formatINR(s.sales.refundsTotal)}`} />
        <StatCard label="Customers" value={s.customers.total} hint="Registered accounts" />
        <StatCard label="Products" value={s.products.total} hint={`${s.products.active} active`} />
        <StatCard label="Low Stock" value={s.products.lowStockCount} tone="warning" hint="At or below threshold" />
        <StatCard label="Pending Payment" value={s.orders.byStatus.PENDING_PAYMENT ?? 0} tone="warning" />
        <StatCard label="Cancelled Orders" value={s.orders.byStatus.CANCELLED ?? 0} tone="neutral" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Recent Orders"
            action={
              <Link to="/studio/orders" className="text-xs font-medium text-neutral-600 hover:text-neutral-900">
                View all →
              </Link>
            }
          />
          {s.recentOrders.length === 0 ? (
            <EmptyBlock title="No orders yet" hint="Orders appear here as customers place them." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Status</Th>
                  <Th>Payment</Th>
                  <Th className="text-right">Total</Th>
                  <Th>Placed</Th>
                </tr>
              </thead>
              <tbody>
                {s.recentOrders.map((o) => (
                  <tr key={o.orderNumber} className="hover:bg-neutral-50">
                    <Td>
                      <Link to={`/studio/orders/${encodeURIComponent(o.orderNumber)}`} className="font-medium text-neutral-900 hover:underline">
                        {o.orderNumber}
                      </Link>
                    </Td>
                    <Td>{o.email}</Td>
                    <Td><StatusBadge status={o.status} /></Td>
                    <Td><StatusBadge status={o.paymentStatus} /></Td>
                    <Td className="text-right font-medium">{formatINR(o.total)}</Td>
                    <Td>{formatDateTime(o.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Best Sellers" />
            {s.bestSellers.length === 0 ? (
              <EmptyBlock title="No sales yet" hint="Based on paid, non-cancelled orders." />
            ) : (
              <ul className="divide-y divide-neutral-100">
                {s.bestSellers.map((b) => (
                  <li key={b.sku ?? b.productId ?? b.productName} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-neutral-900">{b.productName}</div>
                      <div className="text-xs text-neutral-500">{b.unitsSold} sold · {b.sku ?? '—'}</div>
                    </div>
                    <span className="text-sm font-semibold">{formatINR(b.revenue)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Inventory Alerts" />
            {s.lowStockItems.length === 0 ? (
              <EmptyBlock title="Stock levels healthy" hint="No variant is at or below its low-stock threshold." />
            ) : (
              <ul className="divide-y divide-neutral-100">
                {s.lowStockItems.map((i) => (
                  <li key={i.sku} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-neutral-900">{i.product}</div>
                      <div className="text-xs text-neutral-500">{i.sku}</div>
                    </div>
                    <span className={`text-sm font-semibold ${i.availableQty === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                      {i.availableQty} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
