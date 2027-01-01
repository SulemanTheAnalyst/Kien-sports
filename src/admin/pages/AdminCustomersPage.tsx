import {useEffect, useState} from 'react';
import { adminApi } from '../../services/adminApi';
import type { AdminCustomerDetail, AdminCustomerSummary, AdminPaged } from '../types';
import { Badge, Card, CardHeader, EmptyBlock, ErrorBlock, LoadingBlock, Pagination, SearchInput, Table, Td, Th, formatINR, formatDate, formatDateTime } from '../ui';

/**
 * Customer management (read-only by design). The backend deliberately exposes
 * no endpoint for editing customer credentials or roles; personal data shown
 * here excludes password hashes and tokens.
 */
export function AdminCustomersPage() {
  const [result, setResult] = useState<AdminPaged<AdminCustomerSummary> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminCustomerDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const limit = 25;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setSelected(null);
    adminApi.customers
      .list({ search: search || undefined, page, limit }, controller.signal)
      .then(setResult)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [search, page]);

  const openDetail = (id: string) => {
    setDetailError(null);
    adminApi.customers
      .detail(id)
      .then(setSelected)
      .catch(setDetailError);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Customers</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Purchase totals are derived from paid, non-cancelled orders only. KIEN never displays password hashes or
          session tokens.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="border-b border-neutral-200 p-4">
            <SearchInput placeholder="Search by email, phone or name…" onSearch={(v) => { setSearch(v); setPage(1); }} className="max-w-xs" />
          </div>
          {loading && !result ? (
            <LoadingBlock />
          ) : error ? (
            <ErrorBlock err={error} onRetry={() => setPage(page)} />
          ) : !result || result.data.length === 0 ? (
            <EmptyBlock title="No customers found" hint="Registered accounts appear here." />
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <Th>Customer</Th>
                    <Th>Roles</Th>
                    <Th className="text-right">Orders</Th>
                    <Th className="text-right">Paid</Th>
                    <Th className="text-right">Lifetime value</Th>
                    <Th>Joined</Th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((c) => (
                    <tr key={c.id} className="cursor-pointer hover:bg-neutral-50" onClick={() => openDetail(c.id)}>
                      <Td>
                        <span className="font-medium text-neutral-900">{c.firstName} {c.lastName}</span>
                        <div className="text-xs text-neutral-500">{c.email ?? c.phone ?? 'No email'}</div>
                      </Td>
                      <Td>
                        <div className="flex gap-1">
                          {c.roles.map((r) => (
                            <Badge key={r} tone={r === 'ADMIN' ? 'dark' : 'neutral'}>{r}</Badge>
                          ))}
                        </div>
                      </Td>
                      <Td className="text-right">{c.totalOrders}</Td>
                      <Td className="text-right">{c.paidOrders}</Td>
                      <Td className="text-right font-medium">{formatINR(c.lifetimeValue)}</Td>
                      <Td>{formatDate(c.createdAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination page={result.page} limit={result.limit} total={result.total} onPage={setPage} />
            </>
          )}
        </Card>

        <Card>
          <CardHeader title={selected ? selected.email ?? selected.phone ?? selected.firstName : 'Customer Details'} />
          {detailError ? (
            <ErrorBlock err={detailError} />
          ) : !selected ? (
            <EmptyBlock title="Select a customer" hint="Click a row to view addresses and order history." />
          ) : (
            <div className="space-y-5 px-5 py-4">
              <div className="text-sm">
                <div className="font-medium text-neutral-900">{selected.firstName} {selected.lastName}</div>
                <div className="text-neutral-600">{selected.phone ?? 'No phone on file'}</div>
                <div className="mt-1 text-xs text-neutral-500">
                  Joined {formatDate(selected.createdAt)} · {selected.email ? (selected.emailVerified ? 'Email verified' : 'Email not verified') : 'Mobile account'} ·{' '}
                  {selected.isActive ? 'Active' : 'Deactivated'}
                </div>
                <div className="mt-1 flex gap-1">
                  {selected.roles.map((r) => (
                    <Badge key={r} tone={r === 'ADMIN' ? 'dark' : 'neutral'}>{r}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Addresses</div>
                {selected.addresses.length === 0 ? (
                  <p className="mt-1 text-sm text-neutral-500">No saved addresses.</p>
                ) : (
                  <ul className="mt-1 space-y-2 text-sm text-neutral-700">
                    {selected.addresses.map((a) => (
                      <li key={a.id} className="rounded-md border border-neutral-200 px-3 py-2">
                        <span className="font-medium">{a.label}{a.isDefault ? ' (default)' : ''}</span>
                        <div>{a.firstName} {a.lastName}, {a.line1}{a.line2 ? ', ' + a.line2 : ''}</div>
                        <div className="text-xs text-neutral-500">{a.city}, {a.state} {a.pincode} · {a.phone}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Recent Orders</div>
                {selected.orders.length === 0 ? (
                  <p className="mt-1 text-sm text-neutral-500">No orders yet.</p>
                ) : (
                  <ul className="mt-1 space-y-1.5 text-sm">
                    {selected.orders.slice(0, 10).map((o) => (
                      <li key={o.orderNumber} className="flex items-center justify-between">
                        <span className="text-neutral-700">{o.orderNumber}</span>
                        <span className="font-medium">{formatINR(o.total)}</span>
                        <span className="text-xs text-neutral-400">{formatDateTime(o.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
