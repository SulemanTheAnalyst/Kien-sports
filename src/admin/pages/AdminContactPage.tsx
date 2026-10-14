import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import type { AdminContactMessage } from '../types';
import { Card, EmptyBlock, ErrorBlock, LoadingBlock, StatusBadge, cn, errorMessage, formatDateTime } from '../ui';

const FILTERS = ['NEW', 'IN_PROGRESS', 'RESOLVED'] as const;

/** Customer enquiries from the Contact page. */
export function AdminContactPage() {
  const [items, setItems] = useState<AdminContactMessage[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('NEW');
  const [actionError, setActionError] = useState<string | null>(null);

  const load = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    adminApi.contact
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

  const setStatus = async (msg: AdminContactMessage, status: (typeof FILTERS)[number]) => {
    setActionError(null);
    try {
      await adminApi.contact.update(msg.id, { status });
      load();
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Contact Messages</h1>
        <p className="mt-1 text-sm text-neutral-500">Customer enquiries submitted through the website contact form.</p>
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
            {f.replaceAll('_', ' ')}
          </button>
        ))}
      </div>

      {actionError && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{actionError}</div>}

      {loading && !items ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock err={error} onRetry={() => load()} />
      ) : !items || items.length === 0 ? (
        <Card><EmptyBlock title={`No ${filter.toLowerCase().replaceAll('_', ' ')} messages`} /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((m) => (
            <Card key={m.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-neutral-900">{m.subject}</span>
                    <StatusBadge status={m.status} />
                  </div>
                  <p className="mt-2 text-sm text-neutral-700">{m.message}</p>
                  <div className="mt-2 text-xs text-neutral-500">
                    {m.name} · {m.email} · {formatDateTime(m.createdAt)}
                  </div>
                </div>
                <div className="flex gap-2">
                  {m.status === 'NEW' && (
                    <button type="button" onClick={() => void setStatus(m, 'IN_PROGRESS')} className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800">
                      Start handling
                    </button>
                  )}
                  {m.status !== 'RESOLVED' && (
                    <button type="button" onClick={() => void setStatus(m, 'RESOLVED')} className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50">
                      Mark resolved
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
