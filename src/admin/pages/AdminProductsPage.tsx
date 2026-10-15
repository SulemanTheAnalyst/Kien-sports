import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import type { AdminPaged, AdminProduct, AdminProductStatus } from '../types';
import { Badge, Card, EmptyBlock, ErrorBlock, LoadingBlock, Pagination, SearchInput, StatusBadge, Table, Td, Th, cn, formatINR } from '../ui';

const STATUS_FILTERS: Array<AdminProductStatus | 'ALL'> = ['ALL', 'DRAFT', 'ACTIVE', 'ARCHIVED'];

export function AdminProductsPage() {
  const [result, setResult] = useState<AdminPaged<AdminProduct> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<AdminProductStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const limit = 25;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    adminApi
      .products
      .list(
        { search: search || undefined, status: status === 'ALL' ? undefined : status, page, limit },
        controller.signal,
      )
      .then(setResult)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [search, status, page]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Products</h1>
          <p className="mt-1 text-sm text-neutral-500">Manage the KIEN catalog. Prices are in rupees.</p>
        </div>
        <Link to="/studio/products/new" className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800">
          + New Product
        </Link>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-4">
          <SearchInput placeholder="Search by name or slug…" onSearch={(v) => { setSearch(v); setPage(1); }} className="max-w-xs" />
          <div className="flex gap-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => { setStatus(f); setPage(1); }}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium',
                  status === f ? 'bg-neutral-900 text-white' : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-50',
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {loading && !result ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => setPage(page)} />
        ) : !result || result.data.length === 0 ? (
          <EmptyBlock title="No products found" hint="Adjust the search or filters, or create a new product." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Status</Th>
                  <Th>Category</Th>
                  <Th className="text-right">Price</Th>
                  <Th className="text-right">Stock</Th>
                  <Th>Variants</Th>
                  <Th>Flags</Th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((p) => {
                  const stock = p.variants.reduce((a, v) => a + (v.inventory?.availableQty ?? 0), 0);
                  return (
                    <tr key={p.id} className="hover:bg-neutral-50">
                      <Td>
                        <Link to={`/studio/products/${encodeURIComponent(p.slug)}`} className="font-medium text-neutral-900 hover:underline">
                          {p.name}
                        </Link>
                        <div className="text-xs text-neutral-500">{p.slug}</div>
                      </Td>
                      <Td><StatusBadge status={p.status} /></Td>
                      <Td>
                        {p.categoryName}
                        <span className="ml-1 text-xs uppercase text-neutral-400">{p.categoryWorld}</span>
                      </Td>
                      <Td className="text-right font-medium">{formatINR(p.price)}</Td>
                      <Td className={cn('text-right font-medium', stock === 0 ? 'text-red-600' : stock <= 10 ? 'text-amber-600' : '')}>
                        {stock}
                      </Td>
                      <Td>{p.variants.length}</Td>
                      <Td>
                        <div className="flex flex-wrap gap-1">
                          {p.isFeatured && <Badge tone="dark">Featured</Badge>}
                          {p.isNewArrival && <Badge tone="info">New</Badge>}
                          {p.isBestSeller && <Badge tone="success">Best Seller</Badge>}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <Pagination page={result.page} limit={result.limit} total={result.total} onPage={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
