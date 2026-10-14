import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import { Badge, Card, CardHeader, EmptyBlock, ErrorBlock, LoadingBlock, SearchInput, Table, Td, Th, formatDate } from '../ui';

/** Confirmed newsletter subscribers (authoritative backend list). */
export function AdminNewsletterPage() {
  const [items, setItems] = useState<{ email: string; createdAt: string }[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    adminApi.newsletter
      .list(controller.signal)
      .then(setItems)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const filtered = (items ?? []).filter((s) => s.email.toLowerCase().includes(search.toLowerCase()));

  const exportCsv = () => {
    const rows = ['email,subscribed_at', ...filtered.map((s) => `${s.email},${s.createdAt}`)];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kien-newsletter-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Newsletter Subscribers</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Confirmed, opted-in subscribers only. Exports must respect privacy law and KIEN's privacy policy; use for
            KIEN communications only.
          </p>
        </div>
        {filtered.length > 0 && (
          <button type="button" onClick={exportCsv} className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-50">
            Export CSV ({filtered.length})
          </button>
        )}
      </div>

      <Card>
        <CardHeader
          title="Subscribers"
          action={<Badge tone="dark">{filtered.length} confirmed</Badge>}
        />
        <div className="border-b border-neutral-200 p-4">
          <SearchInput placeholder="Search by email…" onSearch={setSearch} className="max-w-xs" />
        </div>
        {loading && !items ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => setLoading(true)} />
        ) : filtered.length === 0 ? (
          <EmptyBlock title="No subscribers found" hint="Confirmed subscribers appear here." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Email</Th>
                <Th>Subscribed</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.email}>
                  <Td className="font-medium">{s.email}</Td>
                  <Td>{formatDate(s.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
