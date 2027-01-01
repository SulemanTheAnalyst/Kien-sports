import {useEffect, useState} from 'react';
import { adminApi } from '../../services/adminApi';
import type { AdminReviewRecord } from '../types';
import { Badge, Card, EmptyBlock, ErrorBlock, LoadingBlock, StatusBadge, cn, errorMessage, formatDate, useConfirm } from '../ui';

const FILTERS = ['PENDING', 'APPROVED', 'REJECTED'] as const;

/**
 * Review moderation. Only real customer reviews appear here; publishing is
 * controlled by the backend moderation endpoint.
 */
export function AdminReviewsPage() {
  const [items, setItems] = useState<AdminReviewRecord[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('PENDING');
  const [actionError, setActionError] = useState<string | null>(null);
  const { confirm, confirmDialog } = useConfirm();

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    adminApi.reviews
      .list({ status: filter }, signal)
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
  }, [filter]);

  const moderate = async (review: AdminReviewRecord, status: 'APPROVED' | 'REJECTED') => {
    const ok = await confirm({
      title: `${status === 'APPROVED' ? 'Publish' : 'Reject'} this review?`,
      message:
        status === 'APPROVED'
          ? 'Approved reviews become visible on the product page immediately.'
          : 'Rejected reviews stay hidden from customers. The decision is reversible by re-moderating.',
      confirmLabel: status === 'APPROVED' ? 'Publish' : 'Reject',
      danger: status === 'REJECTED',
    });
    if (!ok) return;
    setActionError(null);
    try {
      await adminApi.reviews.moderate(review.id, { status });
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {confirmDialog}
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Reviews</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Reviews from verified purchasers are held for moderation before publication.
        </p>
      </div>

      <div className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium',
              filter === f ? 'bg-neutral-900 text-white' : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-50',
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {actionError && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</div>}

      {loading && !items ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock err={error} onRetry={() => load()} />
      ) : !items || items.length === 0 ? (
        <Card><EmptyBlock title={`No ${filter.toLowerCase()} reviews`} hint="Reviews appear here as customers submit them." /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-neutral-900">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                    {r.title && <span className="text-sm font-medium text-neutral-800">{r.title}</span>}
                    {r.isVerifiedPurchase ? <Badge tone="success">Verified purchase</Badge> : <Badge>Unverified</Badge>}
                    <StatusBadge status={r.moderationStatus} />
                  </div>
                  <p className="mt-2 text-sm text-neutral-700">{r.body}</p>
                  <div className="mt-2 text-xs text-neutral-500">
                    {r.product.name} · {r.user.email ?? r.user.phone ?? r.user.firstName} · submitted {formatDate(r.createdAt)}
                  </div>
                </div>
                <div className="flex gap-2">
                  {r.moderationStatus !== 'APPROVED' && (
                    <button type="button" onClick={() => void moderate(r, 'APPROVED')} className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800">
                      Approve
                    </button>
                  )}
                  {r.moderationStatus !== 'REJECTED' && (
                    <button type="button" onClick={() => void moderate(r, 'REJECTED')} className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50">
                      Reject
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
