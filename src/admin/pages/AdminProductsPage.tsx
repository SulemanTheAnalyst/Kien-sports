import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/adminApi';
import { ApiError } from '../../services/api';
import type { AdminPaged, AdminProduct, AdminProductStatus } from '../types';
import { Badge, Card, EmptyBlock, ErrorBlock, LoadingBlock, Pagination, SearchInput, StatusBadge, Table, Td, Th, cn, errorMessage, formatINR } from '../ui';

const STATUS_FILTERS: Array<AdminProductStatus | 'ALL'> = ['ALL', 'DRAFT', 'ACTIVE', 'ARCHIVED'];

interface DeleteFeedback {
  tone: 'success' | 'error';
  text: string;
  /** Shown when the backend refuses deletion because the product has orders. */
  archiveProduct?: AdminProduct;
}

export function AdminProductsPage() {
  const [result, setResult] = useState<AdminPaged<AdminProduct> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<AdminProductStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const limit = 25;
  const [refreshTick, setRefreshTick] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<DeleteFeedback | null>(null);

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
  }, [search, status, page, refreshTick]);

  const confirmDelete = async () => {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    try {
      await adminApi.products.remove(deleteTarget.id);
      setDeleteFeedback({ tone: 'success', text: `Deleted “${deleteTarget.name}”.` });
      setDeleteTarget(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'PRODUCT_HAS_ORDERS') {
        setDeleteFeedback({
          tone: 'error',
          text: `“${deleteTarget.name}” has order history, so it cannot be deleted - order records must be preserved. Archive it instead to hide it from the storefront.`,
          archiveProduct: deleteTarget,
        });
        setDeleteTarget(null);
      } else {
        setDeleteFeedback({ tone: 'error', text: errorMessage(err) });
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  const archive = async (product: AdminProduct) => {
    setDeleteBusy(true);
    try {
      await adminApi.products.archive(product.id);
      setDeleteFeedback({ tone: 'success', text: `Archived “${product.name}”. It is now hidden from the storefront.` });
      setRefreshTick((t) => t + 1);
    } catch (err) {
      setDeleteFeedback({ tone: 'error', text: errorMessage(err) });
    } finally {
      setDeleteBusy(false);
    }
  };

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

      {deleteFeedback && (
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 text-sm',
            deleteFeedback.tone === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800',
          )}
        >
          <span>{deleteFeedback.text}</span>
          <div className="flex gap-2">
            {deleteFeedback.archiveProduct && (
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => archive(deleteFeedback.archiveProduct!)}
                className="rounded-md border border-amber-300 px-3 py-1.5 text-xs font-medium hover:bg-amber-100 disabled:opacity-50"
              >
                {deleteBusy ? 'Working…' : 'Archive instead'}
              </button>
            )}
            <button type="button" onClick={() => setDeleteFeedback(null)} className="text-xs underline underline-offset-2">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {deleteTarget && (
        <Card className="border-red-200 p-5">
          <h2 className="text-sm font-semibold text-neutral-900">Delete “{deleteTarget.name}”?</h2>
          <p className="mt-2 text-sm text-neutral-600">
            This permanently removes the product, its images, variants and inventory records, and it disappears from
            the storefront immediately. Products that have ever appeared on a customer order are protected and will
            not be deleted. This action is audit-logged.
          </p>
          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleteBusy}
              onClick={confirmDelete}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleteBusy ? 'Deleting…' : 'Yes, delete product'}
            </button>
          </div>
        </Card>
      )}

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
                  <Th>Actions</Th>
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
                      <Td>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/studio/products/${encodeURIComponent(p.slug)}`}
                            className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium hover:bg-neutral-50"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => { setDeleteTarget(p); setDeleteFeedback(null); }}
                            className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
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
