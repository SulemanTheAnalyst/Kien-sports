import { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import type {
  AdminInventoryMovement,
  AdminInventorySummary,
  AdminInventoryVariant,
  AdminPaged,
} from '../types';
import {
  Card,
  CardHeader,
  EmptyBlock,
  ErrorBlock,
  ErrorBoundary,
  LoadingBlock,
  Pagination,
  SearchInput,
  StatCard,
  StatusBadge,
  Table,
  Td,
  Th,
  cn,
  errorMessage,
  formatDateTime,
  useConfirm,
} from '../ui';

/**
 * Inventory management. Stock is adjusted through the audited backend
 * endpoint only (POST /admin/inventory/adjust): the server records the
 * InventoryMovement, prevents negative stock and audit-logs the change.
 *
 * Movement rows are rendered defensively (nested shape with flat fallbacks):
 * an unexpected API shape must degrade to placeholders, never a blank page.
 */

function ItemThumb({ src, alt }: { src: string | null; alt: string }) {
  if (!src) {
    return <div className="h-10 w-10 rounded border border-neutral-200 bg-neutral-100" />;
  }
  return <img src={src} alt={alt} loading="lazy" className="h-10 w-10 rounded border border-neutral-200 object-cover" />;
}

export function AdminInventoryPage() {
  const [result, setResult] = useState<AdminPaged<AdminInventoryVariant> | null>(null);
  const [summary, setSummary] = useState<AdminInventorySummary | null>(null);
  const [movements, setMovements] = useState<AdminPaged<AdminInventoryMovement> | null>(null);
  const [movementsError, setMovementsError] = useState<unknown>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'' | 'low' | 'out'>('');
  const [page, setPage] = useState(1);
  const [movementPage, setMovementPage] = useState(1);
  const [adjusting, setAdjusting] = useState<AdminInventoryVariant | null>(null);
  const [delta, setDelta] = useState('');
  const [adjustType, setAdjustType] = useState<'RESTOCK' | 'ADJUST'>('RESTOCK');
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { confirm, confirmDialog } = useConfirm();
  const limit = 25;

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    adminApi.inventory
      .list({ search: search || undefined, filter: filter || undefined, page, limit }, signal)
      .then(setResult)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
    // Overview metrics are independent: a summary failure never blanks the page.
    adminApi.inventory
      .summary(signal)
      .then(setSummary)
      .catch(() => undefined);
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filter, page]);

  useEffect(() => {
    const controller = new AbortController();
    setMovementsError(null);
    adminApi.inventory
      .movements({ page: movementPage, limit: 20 }, controller.signal)
      .then(setMovements)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setMovementsError(err);
      });
    return () => controller.abort();
  }, [movementPage, adjusting]);

  const openAdjust = (variant: AdminInventoryVariant) => {
    setAdjusting(variant);
    setDelta('');
    setAdjustType('RESTOCK');
    setReason('');
    setActionError(null);
  };

  const submitAdjust = async () => {
    if (!adjusting) return;
    const n = Number(delta);
    if (!Number.isInteger(n) || n === 0) {
      setActionError('Enter a non-zero whole number (negative to reduce).');
      return;
    }
    if (!reason.trim()) {
      // Always require a reason in the UI, even if the backend setting is off:
      // the movement history is only useful with an explanation.
      setActionError('A reason is required so the movement history explains this change.');
      return;
    }
    const ok = await confirm({
      title: `Adjust stock for ${adjusting.sku}?`,
      message: `${n > 0 ? 'Increase' : 'Decrease'} available stock by ${Math.abs(n)} unit(s) (from ${adjusting.inventory?.availableQty ?? 0}). The backend validates the result and records a movement.`,
      confirmLabel: 'Apply adjustment',
      danger: n < 0,
    });
    if (!ok) return;
    setBusy(true);
    setActionError(null);
    try {
      await adminApi.inventory.adjust({
        sku: adjusting.sku,
        deltaQty: n,
        type: adjustType,
        reason: reason.trim() || undefined,
      });
      setAdjusting(null);
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ErrorBoundary label="The Inventory page">
      <div className="space-y-6">
        {confirmDialog}
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Inventory</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Stock by variant and SKU. All adjustments are validated server-side and permanently recorded in the movement
            history and audit log.
          </p>
        </div>

        {/* Overview */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Inventory items" value={summary ? String(summary.totalItems) : '…'} />
          <StatCard label="Units in stock" value={summary ? String(summary.unitsInStock) : '…'} />
          <StatCard label="Low-stock items" value={summary ? String(summary.lowStockItems) : '…'} tone={summary && summary.lowStockItems > 0 ? 'warning' : 'neutral'} />
          <StatCard label="Out of stock" value={summary ? String(summary.outOfStockItems) : '…'} tone={summary && summary.outOfStockItems > 0 ? 'danger' : 'neutral'} />
        </div>
        <p className="-mt-3 text-xs text-neutral-400">
          Inventory value is not shown: the catalogue carries no cost prices, and a retail-price valuation would be
          misleading. {summary ? `${summary.unitsReserved} unit(s) currently reserved by orders.` : ''}
        </p>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4">
            <SearchInput placeholder="Search by SKU or product name…" onSearch={(v) => { setSearch(v); setPage(1); }} className="max-w-xs" />
            <select
              value={filter}
              onChange={(e) => { setFilter(e.target.value as '' | 'low' | 'out'); setPage(1); }}
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
              aria-label="Filter by stock state"
            >
              <option value="">All stock states</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </select>
          </div>
          {loading && !result ? (
            <LoadingBlock />
          ) : error ? (
            <ErrorBlock err={error} onRetry={() => load()} />
          ) : !result || result.data.length === 0 ? (
            <EmptyBlock
              title={filter === 'out' ? 'No out-of-stock variants' : filter === 'low' ? 'No low-stock variants' : 'No variants found'}
              hint="Variants are created together with their products."
            />
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <Th>Product</Th>
                    <Th>SKU</Th>
                    <Th>Variant</Th>
                    <Th className="text-right">Available</Th>
                    <Th className="text-right">Reserved</Th>
                    <Th className="text-right">Sold</Th>
                    <Th className="text-right">Threshold</Th>
                    <Th>State</Th>
                    <Th>Updated</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((v) => {
                    const inv = v.inventory;
                    const outOfStock = (inv?.availableQty ?? 0) === 0;
                    const low = !!inv && inv.availableQty > 0 && inv.availableQty <= inv.lowStockThreshold;
                    return (
                      <tr key={v.id} className="hover:bg-neutral-50">
                        <Td>
                          <span className="flex items-center gap-2.5">
                            <ItemThumb src={v.product.image} alt={v.product.name} />
                            <span>
                              {v.product.name}
                              <div className="text-xs text-neutral-500">{v.product.slug}</div>
                            </span>
                          </span>
                        </Td>
                        <Td className="font-medium">{v.sku}</Td>
                        <Td>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="inline-block h-3 w-3 rounded-full border border-neutral-300" style={{ background: v.colorHex }} />
                            {v.colorName}{v.size ? ` · ${v.size}` : ''}
                          </span>
                        </Td>
                        <Td className={cn('text-right font-medium', outOfStock ? 'text-red-600' : low ? 'text-amber-600' : '')}>
                          {inv?.availableQty ?? 0}
                        </Td>
                        <Td className="text-right">{inv?.reservedQty ?? 0}</Td>
                        <Td className="text-right">{inv?.soldQty ?? 0}</Td>
                        <Td className="text-right">{inv?.lowStockThreshold ?? '—'}</Td>
                        <Td>
                          {outOfStock ? <StatusBadge status="FAILED" /> : low ? <StatusBadge status="PENDING" /> : <StatusBadge status="DELIVERED" />}
                          <span className="sr-only">{outOfStock ? 'Out of stock' : low ? 'Low stock' : 'In stock'}</span>
                        </Td>
                        <Td>{formatDateTime(inv?.updatedAt)}</Td>
                        <Td>
                          <button type="button" onClick={() => openAdjust(v)} className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50">
                            Adjust
                          </button>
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

        <Card>
          <CardHeader title="Movement History" />
          {movementsError ? (
            <ErrorBlock err={movementsError} onRetry={() => setMovementPage(movementPage)} />
          ) : !movements || movements.data.length === 0 ? (
            <EmptyBlock title="No inventory movements yet" hint="Restocks, sales, reservations and admin adjustments appear here." />
          ) : (
            <>
              <Table>
                <thead>
                  <tr>
                    <Th>When</Th>
                    <Th>SKU</Th>
                    <Th>Product</Th>
                    <Th className="text-right">Change</Th>
                    <Th>Type</Th>
                    <Th>Reference / reason</Th>
                    <Th>Actor</Th>
                  </tr>
                </thead>
                <tbody>
                  {movements.data.map((m) => {
                    // Defensive: accept the nested contract OR the flat fields
                    // so an unexpected shape degrades to a placeholder row.
                    const sku = m.variant?.sku ?? m.sku ?? '—';
                    const productName = m.variant?.product?.name ?? m.product ?? '—';
                    return (
                      <tr key={m.id}>
                        <Td>{formatDateTime(m.createdAt)}</Td>
                        <Td className="font-medium">{sku}</Td>
                        <Td>{productName}</Td>
                        <Td className={cn('text-right font-medium', m.deltaQty < 0 ? 'text-red-600' : 'text-emerald-600')}>
                          {m.deltaQty > 0 ? '+' : ''}{m.deltaQty}
                        </Td>
                        <Td>{m.type}</Td>
                        <Td className="max-w-xs truncate">{m.reference ?? '—'}</Td>
                        <Td className="text-xs text-neutral-500">{m.actorEmail ?? m.actorId ?? 'system'}</Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
              <Pagination page={movements.page} limit={movements.limit} total={movements.total} onPage={setMovementPage} />
            </>
          )}
        </Card>

        {adjusting && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
              <h3 className="text-base font-semibold text-neutral-900">Adjust stock · {adjusting.sku}</h3>
              <p className="mt-1 text-xs text-neutral-500">
                {adjusting.product.name} · {adjusting.colorName} · current available: {adjusting.inventory?.availableQty ?? 0}
              </p>
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500">
                    Change (+/−)
                    <input type="number" step={1} value={delta} onChange={(e) => setDelta(e.target.value)} className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900" />
                  </label>
                  <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500">
                    Type
                    <select value={adjustType} onChange={(e) => setAdjustType(e.target.value as 'RESTOCK' | 'ADJUST')} className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900">
                      <option value="RESTOCK">Restock</option>
                      <option value="ADJUST">Adjustment</option>
                    </select>
                  </label>
                </div>
                <label className="block text-xs font-medium uppercase tracking-wider text-neutral-500">
                  Reason (required)
                  <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. received PO-1234 / damaged in transit" className="mt-1.5 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-900" />
                </label>
                {actionError && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>}
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={() => setAdjusting(null)} className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50">Cancel</button>
                  <button type="button" disabled={busy} onClick={() => void submitAdjust()} className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50">
                    {busy ? 'Applying…' : 'Apply'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
