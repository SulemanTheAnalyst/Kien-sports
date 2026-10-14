import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';
import type { AdminAuditLog } from '../types';
import { Card, EmptyBlock, ErrorBlock, LoadingBlock, Table, Td, Th, cn, formatDateTime } from '../ui';

/**
 * Audit trail viewer. The backend records administrative mutations
 * (product changes, stock adjustments, order transitions) with actor,
 * action, entity and timestamp. Only safe metadata is exposed.
 */
export function AdminAuditLogsPage() {
  const [result, setResult] = useState<{ data: AdminAuditLog[]; page: number } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    adminApi.auditLogs
      .list(page, controller.signal)
      .then(setResult)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Audit Logs</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Administrative actions recorded by the backend. Each entry stores the actor, action, affected entity and
          safe metadata.
        </p>
      </div>

      <Card>
        {loading && !result ? (
          <LoadingBlock />
        ) : error ? (
          <ErrorBlock err={error} onRetry={() => setPage(page)} />
        ) : !result || result.data.length === 0 ? (
          <EmptyBlock title="No audit entries" hint="Administrative actions will be recorded here." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>When</Th>
                  <Th>Action</Th>
                  <Th>Entity</Th>
                  <Th>Details</Th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((log) => (
                  <tr key={log.id}>
                    <Td className="whitespace-nowrap text-xs text-neutral-500">{formatDateTime(log.createdAt)}</Td>
                    <Td><span className="font-medium text-neutral-900">{log.action}</span></Td>
                    <Td>
                      {log.entity}
                      {log.entityId && <div className="max-w-[160px] truncate text-xs text-neutral-400">{log.entityId}</div>}
                    </Td>
                    <Td className="max-w-md">
                      {log.diff ? (
                        <code className={cn('block max-h-24 overflow-y-auto rounded bg-neutral-50 p-2 text-[11px] text-neutral-600')}>
                          {JSON.stringify(log.diff)}
                        </code>
                      ) : (
                        <span className="text-xs text-neutral-400">—</span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="flex items-center justify-between px-4 py-3 text-xs text-neutral-600">
              <span>Page {result.page}</span>
              <div className="flex gap-2">
                <button type="button" disabled={result.page <= 1} onClick={() => setPage(result.page - 1)} className="rounded-md border border-neutral-300 px-3 py-1.5 font-medium disabled:opacity-40 hover:bg-neutral-50">
                  Previous
                </button>
                <button type="button" disabled={result.data.length < 50} onClick={() => setPage(result.page + 1)} className="rounded-md border border-neutral-300 px-3 py-1.5 font-medium disabled:opacity-40 hover:bg-neutral-50">
                  Next
                </button>
            </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
